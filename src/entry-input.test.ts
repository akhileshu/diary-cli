import { expect, test } from "bun:test";
import { DEFAULT_STAGES, DEFAULT_TAGS } from "./metadata";
import { parseEntryInput } from "./entry-input";

test("parses pasted lines and one indentation level as nested details", () => {
  expect(
    parseEntryInput(
      "this is line 1\n\tthis is child of line 1\nline 2\n    another child\nline 3\n#bug #learning $core-toy",
      DEFAULT_TAGS,
      DEFAULT_STAGES,
    ),
  ).toEqual({
    lines: [
      { kind: "content", text: "this is line 1" },
      { kind: "detail", text: "this is child of line 1" },
      { kind: "content", text: "line 2" },
      { kind: "detail", text: "another child" },
      { kind: "content", text: "line 3" },
    ],
    metadata: { tags: ["bug", "learning"], stage: "core-toy" },
  });
});

test("requires space-separated prefixed metadata", () => {
  expect(parseEntryInput("line\n#bug #learning $core-toy", DEFAULT_TAGS, DEFAULT_STAGES).metadata).toEqual({
    tags: ["bug", "learning"],
    stage: "core-toy",
  });

  expect(() => parseEntryInput("line\nbug learning core-toy", DEFAULT_TAGS, DEFAULT_STAGES)).toThrow(
    "Metadata must use # for tags and $ for stages, separated by spaces.",
  );
  expect(() => parseEntryInput("line\n#bug,#learning,$core-toy", DEFAULT_TAGS, DEFAULT_STAGES)).toThrow(
    "Metadata must use # for tags and $ for stages, separated by spaces.",
  );
  expect(() => parseEntryInput("line\n@core-toy", DEFAULT_TAGS, DEFAULT_STAGES)).toThrow(
    "Metadata must use # for tags and $ for stages, separated by spaces.",
  );
});
