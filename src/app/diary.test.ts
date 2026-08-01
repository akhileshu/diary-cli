import { expect, mock, test } from "bun:test";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { DiaryConfig } from "../types";

mock.module("@clack/prompts", () => ({
  isCancel: () => false,
  multiselect: mock(async ({ message }: { message: string }) => message.includes("tags") ? ["bug"] : ["core-toy"]),
}));

const { listInteractiveEntries } = await import("./diary");

test("lists entries matching selected interactive tag and stage filters", async () => {
  const root = await mkdtemp(join(tmpdir(), "diary-interactive-filter-"));
  const logPath = join(root, "LOG.md");
  await writeFile(logPath, [
    "## Bug entry",
    "",
    "- Fix the bug",
    "",
    "**Tags:** `#bug`",
    "**Stage:** `$core-toy`",
    "",
    "## Feature entry",
    "",
    "- Build the feature",
    "",
    "**Tags:** `#feature`",
    "**Stage:** `$polish`",
    "",
  ].join("\n"));

  const config: DiaryConfig = {
    defaultConfig: { notesDir: root, tags: [], stages: [] },
    projects: { [root]: { name: "project", tags: [], stages: [] } },
  };
  const output: string[] = [];
  const originalLog = console.log;
  console.log = (...args: unknown[]) => output.push(args.join(" "));

  try {
    await listInteractiveEntries(config, true);
  } finally {
    console.log = originalLog;
  }

  const rendered = output.join("\n").replace(/\u001b\[[0-9;]*m/g, "");
  expect(rendered).toContain("Bug entry");
  expect(rendered).not.toContain("Feature entry");
});
