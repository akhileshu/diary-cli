import { stdin as input, stdout as output } from "node:process";
import { createInterface as createLineReader } from "node:readline";
import { createInterface } from "node:readline/promises";

export type Prompt = { ask(question: string): Promise<string>; readLines(): Promise<string[]>; close(): void };

export async function createPrompt(): Promise<Prompt> {
  let promptReader: ReturnType<typeof createInterface> | undefined;
  let batchAnswers: string[] | undefined;
  const readBatch = async () => {
    batchAnswers ??= (await new Response(Bun.stdin.stream()).text()).split(/\r?\n/);
    return batchAnswers;
  };

  return {
    async ask(question) {
      if (input.isTTY) {
        promptReader ??= createInterface({ input, output });
        return promptReader.question(question);
      }
      process.stdout.write(question);
      return (await readBatch()).shift() ?? "";
    },
    async readLines() {
      if (!input.isTTY) return readBatch();
      const reader = createLineReader({ input, crlfDelay: Infinity });
      const lines: string[] = [];
      for await (const line of reader) lines.push(line);
      reader.close();
      return lines;
    },
    close() { promptReader?.close(); },
  };
}
