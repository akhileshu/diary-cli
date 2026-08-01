import { expect, test } from "bun:test";
import { resolveListMode } from "./list-mode";

test.each([
  [["-af"], true, true],
  [["-fa"], true, true],
  [["-a", "-f"], true, true],
  [["-a"], true, false],
  [["-f"], false, true],
])("recognizes combined list flags %j", (args, all, filterable) => {
  expect(resolveListMode(args)).toEqual({ all, filterable });
});
