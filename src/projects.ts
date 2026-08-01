import { mkdir, lstat, readlink, realpath, symlink, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";
import type { DiaryConfig } from "./types";

export async function canonicalDirectory(directory: string): Promise<string> { return realpath(resolve(directory)); }

export async function findProjectRoot(directory: string, config: DiaryConfig): Promise<string | undefined> {
  let candidate = await canonicalDirectory(directory);
  while (true) {
    if (config.projects[candidate]) return candidate;
    const parent = dirname(candidate);
    if (parent === candidate) return undefined;
    candidate = parent;
  }
}

export async function ensureProjectLog(projectRoot: string): Promise<string> {
  const logPath = join(projectRoot, "LOG.md");
  await writeFile(logPath, "", { encoding: "utf8", flag: "a" });
  return logPath;
}

export async function syncNotesLink(notesDir: string, projectName: string, logPath: string): Promise<string> {
  if (!isAbsolute(notesDir)) throw new Error("notesDir must be an absolute path.");
  await mkdir(notesDir, { recursive: true });
  const linkPath = join(notesDir, `${projectName}.LOG.md`);
  try {
    const info = await lstat(linkPath);
    if (!info.isSymbolicLink()) throw new Error(`Cannot create symlink:\n${linkPath} already exists and is not a symlink.`);
    if (resolve(dirname(linkPath), await readlink(linkPath)) !== resolve(logPath)) throw new Error(`Cannot create symlink:\n${linkPath} already exists and points elsewhere.`);
    return linkPath;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    await symlink(logPath, linkPath);
    return linkPath;
  }
}
