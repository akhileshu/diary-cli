export type ListMode = { all: boolean; filterable: boolean };

export function resolveListMode(args: string[]): ListMode {
  const shortFlags = args.filter((arg) => arg.startsWith("-") && !arg.startsWith("--"));
  const hasShortFlag = (flag: string) => shortFlags.some((arg) => arg.slice(1).includes(flag));
  return {
    all: args.includes("--all") || hasShortFlag("a"),
    filterable: args.includes("--filterable") || hasShortFlag("f"),
  };
}
