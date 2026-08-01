import { expect, test } from "bun:test";
import { mkdtemp, readFile, readlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const cliPath = join(import.meta.dir, "..", "cli.ts");

async function runCli(args: string[], cwd: string, home: string, notesDir: string, inputText = "") {
  const child = Bun.spawn(["bun", cliPath, ...args], {
    cwd,
    env: { ...process.env, HOME: home, DIARY_NOTES_DIR: notesDir },
    stdin: "pipe",
    stdout: "pipe",
    stderr: "pipe",
  });
  child.stdin.write(inputText);
  child.stdin.end();
  const [exitCode, stdout, stderr] = await Promise.all([
    child.exited,
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
  ]);
  return { exitCode, stdout, stderr };
}

test("explains how to initialize when adding from an uninitialized directory", async () => {
  const root = await mkdtemp(join(tmpdir(), "diary-uninitialized-"));
  const result = await runCli([], root, join(root, "home"), join(root, "notes"));

  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain("This directory is not an initialized diary project.");
  expect(result.stdout).toContain("Run: diary init");
});

test("initializes, appends, resolves nested projects, and lists entries", async () => {
  const root = await mkdtemp(join(tmpdir(), "diary-cli-"));
  const project = join(root, "project");
  const nested = join(project, "src", "editor");
  const home = join(root, "home");
  const notesDir = join(root, "notes");
  await Bun.$`mkdir -p ${nested}`;

  const initialized = await runCli(["init"], project, home, notesDir, "\n\n");
  expect(initialized.exitCode).toBe(0);

  const added = await runCli(
    ["add"],
    project,
    home,
    notesDir,
    "Learned the storage boundary.\n\tMapped the append path.\n#learning #done $core-toy\n",
  );
  expect(added.exitCode).toBe(0);
  expect(added.stdout).toContain("Metadata (\n  optional\n  ex input format: #bug #learning $core-toy");
  expect(await readlink(join(notesDir, "project.LOG.md"))).toBe(join(project, "LOG.md"));

  const listed = await runCli(["list"], nested, home, notesDir);
  expect(listed.exitCode).toBe(0);
  expect(listed.stdout).toContain("Learned the storage boundary.");
  const log = await readFile(join(project, "LOG.md"), "utf8");
  expect(log).toContain("  - Mapped the append path.");
  expect(log).toContain("$core-toy");
});

test("lists matching entries across initialized projects", async () => {
  const root = await mkdtemp(join(tmpdir(), "diary-all-"));
  const first = join(root, "first-project");
  const second = join(root, "second-project");
  const home = join(root, "home");
  const notesDir = join(root, "notes");
  await Bun.$`mkdir -p ${first} ${second}`;

  const firstConfig = await runCli(["init"], first, home, notesDir, "\n\n");
  expect(firstConfig.exitCode).toBe(0);
  const secondConfig = await runCli(["init"], second, home, notesDir, "\n\n");
  expect(secondConfig.exitCode).toBe(0);
  await writeFile(join(first, "LOG.md"), "## First\n\n- One\n\n**Tags:** `#bug`\n");
  await writeFile(join(second, "LOG.md"), "## Second\n\n- Two\n\n**Tags:** `#feature`\n");

  const listed = await runCli(["list", "-a"], first, home, notesDir);
  expect(listed.exitCode).toBe(0);
  expect(listed.stdout).toContain("First");
  expect(listed.stdout).toContain("Second");
});

test("lists all projects from an unrelated uninitialized directory", async () => {
  const root = await mkdtemp(join(tmpdir(), "diary-list-all-unrelated-"));
  const project = join(root, "project");
  const unrelated = join(root, "unrelated");
  const home = join(root, "home");
  const notesDir = join(root, "notes");
  await Bun.$`mkdir -p ${project} ${unrelated}`;

  expect((await runCli(["init"], project, home, notesDir, "\n\n")).exitCode).toBe(0);
  await writeFile(join(project, "LOG.md"), "## Project entry\n\n- One\n\n**Tags:** `todo`\n");

  const listed = await runCli(["list", "-a"], unrelated, home, notesDir);
  expect(listed.exitCode).toBe(0);
  expect(listed.stdout.replace(/\u001b\[[0-9;]*m/g, "")).toContain("Project entry");
  expect(listed.stdout).not.toContain("not an initialized diary project");
});
