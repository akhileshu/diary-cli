import type { Metadata } from "./types";

export const DEFAULT_TAGS = ["bug", "feature", "learning", "reference", "idea", "todo", "in-progress", "done"];
export const DEFAULT_STAGES = ["core-toy", "protocol", "hard-constraint", "polish"];
export const METADATA_FORMAT_ERROR = "Metadata must use # for tags and $ for stages, separated by spaces.";

export function normalizeValue(value: string): string {
  return value.trim().replace(/^[@#$]+/, "").toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
}

export function normalizeValues(values: string[]): string[] {
  return [...new Set(values.map(normalizeValue).filter(Boolean))];
}

export function effectiveValues(defaults: string[], projectValues: string[]): string[] {
  return normalizeValues([...defaults, ...projectValues]);
}

export function parseMetadata(input: string, availableTags: string[] = [], availableStages: string[] = []): Metadata {
  void availableTags;
  void availableStages;
  if (input.includes(",")) throw new Error(METADATA_FORMAT_ERROR);
  const tokens = input.trim().split(/\s+/).filter(Boolean);
  const tags: string[] = [];
  let stage: string | undefined;
  for (const token of tokens) {
    if (!token.startsWith("#") && !token.startsWith("$")) throw new Error(METADATA_FORMAT_ERROR);
    const value = normalizeValue(token);
    if (!value) continue;
    if (token.startsWith("$")) {
      if (stage && stage !== value) throw new Error("Only one project stage may be attached to an entry.");
      stage = value;
    } else if (!tags.includes(value)) tags.push(value);
  }
  return stage ? { tags, stage } : { tags };
}

export function validateMetadata(metadata: Metadata, tags: string[], stages: string[]): void {
  const allowedTags = new Set(normalizeValues(tags));
  const allowedStages = new Set(normalizeValues(stages));
  for (const tag of metadata.tags) if (!allowedTags.has(tag)) throw new Error(`Unknown tag: #${tag}`);
  if (metadata.stage && !allowedStages.has(metadata.stage)) throw new Error(`Unknown stage: $${metadata.stage}`);
}
