import { homedir } from "node:os";
import { basename, join } from "node:path";
import { DEFAULT_STAGES, DEFAULT_TAGS, effectiveValues, normalizeValues, parseMetadata, validateMetadata } from "../metadata";
import { parseEntryInput } from "../entry-input";
import { countFilterOptions, filterEntriesByTags, matchesSelectedFilters } from "../filter-options";
import { isCancel, multiselect } from "@clack/prompts";
import { appendEntry, projectId } from "../locking";
import { formatEntry, readProjectEntries } from "../logs";
import { loadConfig, pathsForHome, saveConfig } from "../config";
import { canonicalDirectory, ensureProjectLog, findProjectRoot, syncNotesLink } from "../projects";
import type { DiaryConfig, EntryLine, ProjectConfig } from "../types";
import { createPrompt } from "./prompt";
import { renderMarkdown } from "../markdown";

const paths = pathsForHome();
const fallbackNotesDir = process.env.DIARY_NOTES_DIR ?? join(homedir(), ".diary", "notes");

function projectName(projectRoot: string): string { return basename(projectRoot) || projectRoot; }

function timestamp(): string {
  const parts = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", second: "2-digit", hour12: true }).formatToParts(new Date());
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${value.weekday}, ${value.month} ${value.day}, ${value.year}, ${value.hour}:${value.minute}:${value.second} ${value.dayPeriod}`;
}

export async function loadDiaryConfig(): Promise<DiaryConfig> {
  const config = await loadConfig(paths, fallbackNotesDir);
  if (!config.defaultConfig.notesDir) { config.defaultConfig.notesDir = fallbackNotesDir; await saveConfig(paths, config); }
  return config;
}

export async function initializeProject(config: DiaryConfig): Promise<void> {
  const projectRoot = await canonicalDirectory(process.cwd());
  const existing = config.projects[projectRoot];
  const name = existing?.name ?? projectName(projectRoot);
  const prompt = await createPrompt();
  try {
    if (!existing) {
      console.log(`Available tags: ${effectiveValues(DEFAULT_TAGS, []).join(", ")}`);
      console.log(`Available stages: ${effectiveValues(DEFAULT_STAGES, []).join(", ")}`);
    }
    const tags = existing ? existing.tags : normalizeValues((await prompt.ask("Additional tags (comma-separated, optional): ")).split(","));
    const stages = existing ? existing.stages : normalizeValues((await prompt.ask("Additional stages (comma-separated, optional): ")).split(","));
    const project: ProjectConfig = { name, tags, stages };
    const logPath = await ensureProjectLog(projectRoot);
    const linkPath = await syncNotesLink(config.defaultConfig.notesDir, name, logPath);
    config.projects[projectRoot] = project;
    await saveConfig(paths, config);
    console.log(existing ? "Project already initialized." : `Initialized ${name}`);
    console.log(`Created ${logPath}`);
    console.log(`Linked ${linkPath}`);
  } finally { prompt.close(); }
}

export async function addEntry(config: DiaryConfig): Promise<void> {
  const projectRoot = await findProjectRoot(process.cwd(), config);
  if (!projectRoot) {
    console.log("This directory is not an initialized diary project.");
    console.log("Run: diary init");
    return;
  }
  const project = config.projects[projectRoot];
  const prompt = await createPrompt();
  try {
    const tags = effectiveValues(DEFAULT_TAGS, project.tags);
    const stages = effectiveValues(DEFAULT_STAGES, project.stages);
    console.log("Enter lines until Ctrl-D. Use Tab or 4 spaces for one nested level.");
    console.log("Metadata (");
    console.log("  optional");
    console.log("  ex input format: #bug #learning $core-toy");
    console.log(`  #tags [${tags.join(", ")}]`);
    console.log(`  $stage [${stages.join(", ")}]`);
    console.log(")");
    const parsed = parseEntryInput((await prompt.readLines()).join("\n"), tags, stages);
    validateMetadata(parsed.metadata, tags, stages);
    const entry = formatEntry({ timestamp: timestamp(), lines: parsed.lines, tags: parsed.metadata.tags, stage: parsed.metadata.stage });
    await appendEntry(join(projectRoot, "LOG.md"), join(paths.locks, `${projectId(projectRoot)}.lock`), entry);
    console.log("Entry added.");
  } finally { prompt.close(); }
}

function printEntries(name: string, entries: { text: string }[], grouped: boolean): void {
  if (entries.length === 0) return;
  if (grouped) { console.log(name); console.log("─".repeat(name.length)); }
  for (const entry of entries) {
    const markdown = `## ${entry.text}`;
    console.log(renderMarkdown(markdown));
  }
}

type ProjectEntries = { name: string; entries: Awaited<ReturnType<typeof readProjectEntries>> };

async function loadScopedEntries(config: DiaryConfig, all: boolean): Promise<ProjectEntries[]> {
  if (all) {
    return Promise.all(Object.entries(config.projects).map(async ([root, project]) => ({
      name: project.name,
      entries: await readProjectEntries(join(root, "LOG.md"), { tags: [] }),
    })));
  }
  const projectRoot = await findProjectRoot(process.cwd(), config);
  if (!projectRoot) throw new Error("This directory is not an initialized diary project.\nRun: diary init");
  const project = config.projects[projectRoot];
  return [{ name: project.name, entries: await readProjectEntries(join(projectRoot, "LOG.md"), { tags: [] }) }];
}

export async function listInteractiveEntries(config: DiaryConfig, all: boolean): Promise<void> {
  const projects = await loadScopedEntries(config, all);
  const allEntries = projects.flatMap((project) => project.entries);
  const tagOptions = countFilterOptions(allEntries).tags;
  if (tagOptions.length === 0) {
    console.log("No tags or stages are available in the selected entries.");
    return;
  }

  const selectedTags = await multiselect({
    message: "Select tags to include (any selected tag may match)",
    options: tagOptions.map((option) => ({ value: option.value, label: option.value, hint: `${option.count} entr${option.count === 1 ? "y" : "ies"}` })),
    required: false,
  });
  if (isCancel(selectedTags)) return;
  const taggedEntries = filterEntriesByTags(allEntries, selectedTags);
  if (taggedEntries.length === 0) {
    console.log("No entries match the selected tags.");
    return;
  }
  const stageOptions = countFilterOptions(taggedEntries).stages;
  if (stageOptions.length === 0) {
    for (const project of projects) {
      const entries = project.entries.filter((entry) => matchesSelectedFilters(entry, selectedTags, []));
      printEntries(project.name, entries, all);
    }
    return;
  }
  const selectedStages = await multiselect({
    message: "Select stages to include (any selected stage may match)",
    options: stageOptions.map((option) => ({ value: option.value, label: option.value, hint: `${option.count} entr${option.count === 1 ? "y" : "ies"}` })),
    required: false,
  });
  if (isCancel(selectedStages)) return;

  for (const project of projects) {
    const entries = project.entries.filter((entry) => matchesSelectedFilters(entry, selectedTags, selectedStages));
    printEntries(project.name, entries, all);
  }
}

export async function listEntries(config: DiaryConfig, all: boolean): Promise<void> {
  const projects = await loadScopedEntries(config, all);
  for (const project of projects) printEntries(project.name, project.entries, all);
}
