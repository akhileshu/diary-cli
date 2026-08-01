import { defineConfig, type BunliConfigInput } from "@bunli/core";

export const config: BunliConfigInput = {
  name: "diary",
  version: "1.0.0",
  description: "A local Markdown project learning log CLI",
  plugins: [],
  commands: {
    entry: "./cli.ts",
    directory: "./commands",
  },
  build: {
    entry: "./cli.ts",
    outdir: "./dist",
    targets: [],
    compress: false,
    minify: true,
    sourcemap: false,
  },
};

export default defineConfig(config);
