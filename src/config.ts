import { mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { DEFAULT_STAGES, DEFAULT_TAGS, normalizeValues } from "./metadata";
import type { DiaryConfig, DiaryPaths } from "./types";

export function pathsForHome(home = homedir()): DiaryPaths {
  return { home, config: join(home, ".diary", "config.json"), locks: join(home, ".diary", "locks"), notes: "" };
}

export function defaultConfig(notesDir = ""): DiaryConfig {
  return { defaultConfig: { tags: DEFAULT_TAGS, stages: DEFAULT_STAGES, notesDir }, projects: {} };
}

function cleanConfig(config: DiaryConfig): DiaryConfig {
  if (!config || typeof config !== "object" || !config.defaultConfig || typeof config.defaultConfig !== "object") throw new Error("Invalid diary configuration: defaultConfig must be an object.");
  const defaults = config.defaultConfig;
  if (!Array.isArray(defaults.tags) || !defaults.tags.every((value) => typeof value === "string")) throw new Error("Invalid diary configuration: defaultConfig.tags must be an array of strings.");
  if (!Array.isArray(defaults.stages) || !defaults.stages.every((value) => typeof value === "string")) throw new Error("Invalid diary configuration: defaultConfig.stages must be an array of strings.");
  if (typeof defaults.notesDir !== "string") throw new Error("Invalid diary configuration: defaultConfig.notesDir must be a string.");
  return {
    defaultConfig: { tags: normalizeValues(defaults.tags), stages: normalizeValues(defaults.stages), notesDir: defaults.notesDir },
    projects: Object.fromEntries(Object.entries(config.projects ?? {}).map(([path, project]) => [path, { name: project.name, tags: normalizeValues(project.tags ?? []), stages: normalizeValues(project.stages ?? []) }])),
  };
}

export async function loadConfig(paths: DiaryPaths, notesDir = ""): Promise<DiaryConfig> {
  let raw: string;
  try { raw = await readFile(paths.config, "utf8"); } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    const config = defaultConfig(notesDir);
    await saveConfig(paths, config);
    return config;
  }
  let parsed: DiaryConfig;
  try { parsed = JSON.parse(raw) as DiaryConfig; } catch { throw new Error("Invalid diary configuration: expected valid JSON."); }
  const config = cleanConfig(parsed);
  if (!config.defaultConfig.notesDir && notesDir) config.defaultConfig.notesDir = notesDir;
  return config;
}

export async function saveConfig(paths: DiaryPaths, config: DiaryConfig): Promise<void> {
  await mkdir(dirname(paths.config), { recursive: true });
  await writeFile(paths.config, `${JSON.stringify(cleanConfig(config), null, 2)}\n`, "utf8");
}
