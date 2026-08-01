import { createHash } from "node:crypto";
import { appendFile, mkdir, rmdir } from "node:fs/promises";

export function projectId(projectRoot: string): string { return createHash("sha256").update(projectRoot).digest("hex").slice(0, 24); }

export async function acquireLock(lockPath: string, timeoutMs = 10_000): Promise<() => Promise<void>> {
  const started = Date.now();
  await mkdir(lockPath.substring(0, lockPath.lastIndexOf("/")), { recursive: true });
  while (true) {
    try { await mkdir(lockPath); return async () => { await rmdir(lockPath).catch(() => undefined); }; }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
      if (Date.now() - started >= timeoutMs) throw new Error(`Could not acquire project lock: ${lockPath}`);
      await Bun.sleep(25);
    }
  }
}

export async function appendEntry(logPath: string, lockPath: string, entry: string): Promise<void> {
  const release = await acquireLock(lockPath);
  try { await appendFile(logPath, `${entry}\n`, "utf8"); } finally { await release(); }
}
