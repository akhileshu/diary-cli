export function renderMarkdown(markdown: string): string {
  const ansiRenderer = Bun.markdown?.ansi;
  if (typeof ansiRenderer === "function") return ansiRenderer(markdown);

  if (!Bun.which("glow")) return markdown;

  try {
    const result = Bun.spawnSync({
      cmd: ["glow", "-s", "dark", "-"],
      stdin: new TextEncoder().encode(markdown),
      stdout: "pipe",
      stderr: "pipe",
    });
    if (result.success) return result.stdout.toString().trimEnd();
  } catch {
    // Fall through to plain Markdown when glow cannot run.
  }

  return markdown;
}
