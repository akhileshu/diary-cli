const markdown = `
# Diary Entry

- Learned editor architecture
- Built file persistence
- Fixed a **state synchronization bug**

> Stage: core-toy
`;

process.stdout.write(Bun.markdown.ansi(markdown));
