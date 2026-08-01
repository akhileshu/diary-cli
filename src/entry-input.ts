import { METADATA_FORMAT_ERROR, normalizeValue, parseMetadata } from "./metadata";
import type { EntryLine, Metadata } from "./types";

function isMetadataLine(line: string, tags: string[], stages: string[]): boolean {
  const tokens = line.trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return false;
  return tokens.every((token) => /^#[^\s,]+$/.test(token) || /^\$[^\s,]+$/.test(token));
}

function looksLikeMetadata(line: string, tags: string[], stages: string[]): boolean {
  const known = new Set([...tags, ...stages].map(normalizeValue));
  const values = line.trim().split(/[\s,]+/).filter(Boolean).map(normalizeValue);
  return /[#@$]/.test(line) || (values.length > 0 && values.every((value) => known.has(value)));
}

function parseIndentedLine(line: string): EntryLine {
  const isDetail = /^(?:\t| {4})/.test(line);
  return { kind: isDetail ? "detail" : "content", text: isDetail ? line.replace(/^(?:\t| {4})+/, "") : line };
}

export function parseEntryInput(input: string, tags: string[], stages: string[]): { lines: EntryLine[]; metadata: Metadata } {
  const rawLines = input.split(/\r?\n/).filter((line) => line.trim());
  const lastLine = rawLines.at(-1);
  if (lastLine && !isMetadataLine(lastLine, tags, stages) && looksLikeMetadata(lastLine, tags, stages)) {
    throw new Error(METADATA_FORMAT_ERROR);
  }
  const metadataLine = lastLine && isMetadataLine(lastLine, tags, stages) ? rawLines.pop()! : "";
  return { lines: rawLines.map(parseIndentedLine), metadata: parseMetadata(metadataLine, tags, stages) };
}
