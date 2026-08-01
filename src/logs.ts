import { readFile } from "node:fs/promises";
import { normalizeValues } from "./metadata";
import type { EntryLine, Metadata, ParsedEntry } from "./types";

export function formatEntry(input: { timestamp: string; lines: EntryLine[]; tags: string[]; stage?: string }): string {
  const content: string[] = [];
  for (const line of input.lines) {
    const text = line.text.trim();
    if (!text) continue;
    if (line.kind === "detail") {
      if (content.length === 0) throw new Error("A detail line must follow a content line.");
      content.push(`  - ${text}`);
    } else content.push(`- ${text}`);
  }
  if (content.length === 0) throw new Error("Entry must contain at least one non-empty content line.");
  const lines = [`## ${input.timestamp}`, "", ...content, ""];
  if (input.tags.length > 0) lines.push(`**Tags:** ${input.tags.map((tag) => `\`#${tag}\``).join(" ")}  `);
  if (input.stage) lines.push(`**Stage:** \`$${input.stage}\``);
  return `${lines.join("\n")}\n`;
}

export function parseLogEntries(log: string): ParsedEntry[] {
  return log.split(/^## /m).slice(1).map((block) => {
    const lines = block.split("\n");
    const tagsLine = lines.find((line) => line.startsWith("**Tags:")) ?? "";
    const tags = normalizeValues([...tagsLine.matchAll(/`([^`]+)`/g)].map((match) => match[1].replace(/^#/, "")));
    const stage = lines.find((line) => line.startsWith("**Stage:"))?.match(/[$@][a-z0-9-]+/i)?.[0]?.slice(1).toLowerCase();
    return { text: block.trim(), tags, stage };
  });
}

export function matchesEntry(entry: ParsedEntry, filters: Metadata): boolean {
  return filters.tags.every((tag) => entry.tags.includes(tag)) && (!filters.stage || entry.stage === filters.stage);
}

export async function readProjectEntries(logPath: string, filters: Metadata): Promise<ParsedEntry[]> {
  return parseLogEntries(await readFile(logPath, "utf8")).filter((entry) => matchesEntry(entry, filters));
}
