import { effectiveValues, normalizeValues, parseMetadata, validateMetadata } from "./metadata";
import type { Metadata, ProjectConfig } from "./types";

export function parseFilters(values: string[]): Metadata { return parseMetadata(values.join(" ")); }

export function projectMatchesFilter(project: ProjectConfig, filters: Metadata, defaults: { tags: string[]; stages: string[] }): boolean {
  return filters.tags.every((tag) => effectiveValues(defaults.tags, project.tags).includes(tag)) && (!filters.stage || effectiveValues(defaults.stages, project.stages).includes(filters.stage));
}

export function validateAcrossProjects(filters: Metadata, projects: ProjectConfig[], defaults: { tags: string[]; stages: string[] }): void {
  validateMetadata(filters, normalizeValues(projects.flatMap((project) => effectiveValues(defaults.tags, project.tags))), normalizeValues(projects.flatMap((project) => effectiveValues(defaults.stages, project.stages))));
}
