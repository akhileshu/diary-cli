export type EntryLine = { kind: "content" | "detail"; text: string };
export type Metadata = { tags: string[]; stage?: string };
export type ParsedEntry = { text: string; tags: string[]; stage?: string };
export type ProjectConfig = { name: string; tags: string[]; stages: string[] };
export type DiaryConfig = {
  defaultConfig: { tags: string[]; stages: string[]; notesDir: string };
  projects: Record<string, ProjectConfig>;
};
export type DiaryPaths = { home: string; config: string; locks: string; notes: string };
