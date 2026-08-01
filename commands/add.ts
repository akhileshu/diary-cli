import { defineCommand } from "@bunli/core";
import { addEntry, loadDiaryConfig } from "../src/app/diary";

export default defineCommand({
  name: "add",
  description: "Add an entry to the current project log",
  handler: async () => addEntry(await loadDiaryConfig()),
});
