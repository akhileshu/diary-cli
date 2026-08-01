#!/usr/bin/env bun
import { createCLI } from "@bunli/core";
import { config } from "./bunli.config";
import addCommand from "./commands/add";
import initCommand from "./commands/init";
import listCommand from "./commands/list";

const { plugins: _plugins, ...configWithoutPlugins } = config;
const cli = await createCLI(configWithoutPlugins);
for (const command of [initCommand, addCommand, listCommand]) {
  cli.command(command);
}
if (Bun.argv.length === 2) await cli.execute("add");
else await cli.run(Bun.argv.slice(2));
