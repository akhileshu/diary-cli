import { defineCommand } from "@bunli/core";
import { initializeProject, loadDiaryConfig } from "../src/app/diary";

export default defineCommand({
  name: "init",
  description: "Initialize the current directory as a diary project",
  handler: async () => initializeProject(await loadDiaryConfig()),
});
