import type { ParsedEntry } from "./types";

export type FilterOption = { value: string; count: number };
export type FilterOptions = { tags: FilterOption[]; stages: FilterOption[] };

function countValues(values: string[][]): FilterOption[] {
  const counts = new Map<string, number>();
  for (const row of values) for (const value of new Set(row)) counts.set(value, (counts.get(value) ?? 0) + 1);
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((left, right) => right.count - left.count || left.value.localeCompare(right.value));
}

export function countFilterOptions(entries: ParsedEntry[]): FilterOptions {
  return {
    tags: countValues(entries.map((entry) => entry.tags)),
    stages: countValues(entries.map((entry) => entry.stage ? [entry.stage] : [])),
  };
}

export function filterEntriesByTags(entries: ParsedEntry[], tags: string[]): ParsedEntry[] {
  if (tags.length === 0) return entries;
  return entries.filter((entry) => tags.some((tag) => entry.tags.includes(tag)));
}

export function matchesSelectedFilters(entry: ParsedEntry, tags: string[], stages: string[]): boolean {
  return (tags.length === 0 || tags.some((tag) => entry.tags.includes(tag))) && (stages.length === 0 || (entry.stage !== undefined && stages.includes(entry.stage)));
}
