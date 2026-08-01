import { describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  appendEntry,
  DEFAULT_TAGS,
  DEFAULT_STAGES,
  defaultConfig,
  ensureProjectLog,
  formatEntry,
  loadConfig,
  normalizeValue,
  parseMetadata,
  parseLogEntries,
  pathsForHome,
  syncNotesLink,
  validateMetadata,
} from "./core";

describe("metadata", () => {
  test("normalizes values to lowercase kebab-case", () => {
    expect(normalizeValue("  In Progress  ")).toBe("in-progress");
    expect(normalizeValue("#FEATURE")).toBe("feature");
  });

  test("parses space-separated prefixed tags and stage", () => {
    expect(parseMetadata("#learning #FEATURE $core-toy")).toEqual({
      tags: ["learning", "feature"],
      stage: "core-toy",
    });
  });

  test("rejects unknown metadata and multiple stages", () => {
    expect(() =>
      validateMetadata(
        { tags: ["unknown"], stage: "core-toy" },
        DEFAULT_TAGS,
        DEFAULT_STAGES,
      ),
    ).toThrow("Unknown tag: #unknown");

    expect(() =>
      validateMetadata({ tags: [], stage: "unknown" }, DEFAULT_TAGS, DEFAULT_STAGES),
    ).toThrow("Unknown stage: $unknown");

    expect(() => parseMetadata("$core-toy $protocol")).toThrow(
      "Only one project stage may be attached to an entry.",
    );
  });
});

test("formats an entry with content, nested detail, tags, and stage", () => {
  expect(
    formatEntry({
      timestamp: "Friday, July 31, 2026, 11:28:00 AM",
      lines: [
        { kind: "content", text: "Built the file explorer." },
        { kind: "detail", text: "Added recursive folder rendering." },
      ],
      tags: ["learning", "done"],
      stage: "core-toy",
    }),
  ).toBe(`## Friday, July 31, 2026, 11:28:00 AM

- Built the file explorer.
  - Added recursive folder rendering.

**Tags:** \`#learning\` \`#done\`  
**Stage:** \`$core-toy\`
`);
});

test("parses both prefixed and legacy bare Markdown tags", () => {
  const entries = parseLogEntries("## First\n\n- One\n\n**Tags:** `#bug` `todo`\n**Stage:** `$core-toy`\n");

  expect(entries[0]?.tags).toEqual(["bug", "todo"]);
  expect(entries[0]?.stage).toBe("core-toy");

  const legacyEntries = parseLogEntries("## Legacy\n\n- One\n\n**Stage:** `@protocol`\n");
  expect(legacyEntries[0]?.stage).toBe("protocol");
});

test("creates an empty project log without truncating an existing log", async () => {
  const projectRoot = await mkdtemp(join(tmpdir(), "diary-project-"));
  const logPath = await ensureProjectLog(projectRoot);
  await Bun.write(logPath, "existing entry\n");
  await ensureProjectLog(projectRoot);

  expect(await readFile(logPath, "utf8")).toBe("existing entry\n");
});

test("creates a notes symlink and refuses a conflicting destination", async () => {
  const root = await mkdtemp(join(tmpdir(), "diary-links-"));
  const notesDir = join(root, "notes");
  const logPath = join(root, "LOG.md");
  await Bun.write(logPath, "");

  const linkPath = await syncNotesLink(notesDir, "demo", logPath);
  expect(await Bun.file(linkPath).exists()).toBe(true);

  const conflictingPath = join(notesDir, "conflict.LOG.md");
  await Bun.write(conflictingPath, "not a link");
  await expect(syncNotesLink(notesDir, "conflict", logPath)).rejects.toThrow(
    "already exists and is not a symlink",
  );
});

test("creates and reloads the global configuration", async () => {
  const home = await mkdtemp(join(tmpdir(), "diary-home-"));
  const paths = pathsForHome(home);
  const config = await loadConfig(paths, "/tmp/notes");

  expect(config.defaultConfig.tags).toEqual(DEFAULT_TAGS);
  expect(config.defaultConfig.stages).toEqual(DEFAULT_STAGES);
  expect((await Bun.file(paths.config).exists())).toBe(true);
  expect(defaultConfig().projects).toEqual({});
});

test("releases the project lock after appending", async () => {
  const projectRoot = await mkdtemp(join(tmpdir(), "diary-lock-"));
  const logPath = await ensureProjectLog(projectRoot);
  const lockPath = join(projectRoot, "lock");

  await appendEntry(logPath, lockPath, "first\n");
  await appendEntry(logPath, lockPath, "second\n");

  expect(await readFile(logPath, "utf8")).toBe("first\n\nsecond\n\n");
});

test("reports malformed configuration clearly", async () => {
  const home = await mkdtemp(join(tmpdir(), "diary-invalid-config-"));
  const paths = pathsForHome(home);
  await mkdir(join(home, ".diary"), { recursive: true });
  await writeFile(paths.config, "not json");

  await expect(loadConfig(paths)).rejects.toThrow(
    "Invalid diary configuration: expected valid JSON.",
  );
});
