import { defineCommand, option } from "@bunli/core";
import { z } from "zod";
import { listEntries, listInteractiveEntries, loadDiaryConfig } from "../src/app/diary";
import { resolveListMode } from "../src/list-mode";

export default defineCommand({
  name: "list",
  description: "List entries from the current or all projects",
  options: {
    all: option(z.coerce.boolean().default(false), { short: "a", description: "List entries across all initialized projects" }),
    filterable: option(z.coerce.boolean().default(false), { short: "f", description: "Interactively choose tags and stages" }),
  },
  handler: async ({ flags, positional, runtime }) => {
    const mode = resolveListMode(runtime.args);
    const all = Boolean(flags.all) || mode.all;
    const filterable = Boolean(flags.filterable) || mode.filterable;
    if (filterable) return listInteractiveEntries(await loadDiaryConfig(), all);
    return listEntries(await loadDiaryConfig(), all);
  },
});
