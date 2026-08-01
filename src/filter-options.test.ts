import { expect, test } from "bun:test";
import { countFilterOptions, filterEntriesByTags, matchesSelectedFilters } from "./filter-options";

const entries = [
  { text: "one", tags: ["bug", "learning"], stage: "core-toy" },
  { text: "two", tags: ["bug", "todo"], stage: "polish" },
  { text: "three", tags: ["todo"], stage: "polish" },
];

test("counts tags and stages by matching entries", () => {
  expect(countFilterOptions(entries)).toEqual({
    tags: [
      { value: "bug", count: 2 },
      { value: "todo", count: 2 },
      { value: "learning", count: 1 },
    ],
    stages: [
      { value: "polish", count: 2 },
      { value: "core-toy", count: 1 },
    ],
  });
});

test("combines selected tags with OR and stages with OR semantics", () => {
  expect(matchesSelectedFilters(entries[1], ["bug"], ["polish"])).toBe(true);
  expect(matchesSelectedFilters(entries[0], ["bug", "todo"], [])).toBe(true);
  expect(matchesSelectedFilters(entries[0], [], ["polish", "core-toy"])).toBe(true);
});

test("filters entries by any selected tag before counting stages", () => {
  const tagged = filterEntriesByTags(entries, ["learning", "todo"]);

  expect(tagged.map((entry) => entry.text)).toEqual(["one", "two", "three"]);
  expect(countFilterOptions(tagged).stages).toEqual([
    { value: "polish", count: 2 },
    { value: "core-toy", count: 1 },
  ]);
});
