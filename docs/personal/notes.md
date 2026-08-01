# Diary CLI — Project Learning Log

`diary` is a small CLI tool for recording chronological project learnings, bugs, features, decisions, ideas, and progress directly from the terminal.

Each initialized project owns a `LOG.md` file. The tool can also create a central symlink inside the configured Obsidian notes directory.

---

## 1. Core Idea

Inside a project such as:

```text
~/projects/vscode-clone
```

Run:

```bash
diary init
```

This initializes the project and creates:

```text
vscode-clone/
└── LOG.md
```

It also creates a symlink:

```text
<notesDir>/vscode-clone.LOG.md
    → <project-root>/LOG.md
```

Running:

```bash
diary
```

opens an interactive flow for writing a new diary entry.

---

## 2. Global Directory

The tool stores its global configuration inside:

```text
~/.diary/
```

Suggested structure:

```text
~/.diary/
├── config.json
└── locks/
```

---

## 3. Configuration

File:

```text
~/.diary/config.json
```

Example:

```json
{
  "defaultConfig": {
    "tags": [
      "bug",
      "feature",
      "learning",
      "reference",
      "idea",
      "todo",
      "in-progress",
      "done"
    ],
    "stages": [
      "core-toy",
      "protocol",
      "hard-constraint",
      "polish"
    ],
    "notesDir": "/home/akhilesh/software-engineering/obisidan vault/better-docs-coz-bad-docs-are-worse-then-no-docs-13-apr-2026/00-vault/software-engineering-or-programming/notes"
  },
  "projects": {
    "/home/akhilesh/projects/vscode-clone": {
      "name": "vscode-clone",
      "tags": [],
      "stages": []
    },
    "/home/akhilesh/projects/notion-clone": {
      "name": "notion-clone",
      "tags": [],
      "stages": []
    }
  }
}
```

### Configuration rules

* Project paths must be absolute canonical paths.
* Project-level tags extend the default tags.
* Project-level stages extend the default stages.
* Duplicate tags and stages must be removed.
* Tag and stage comparisons should be case-insensitive.
* Stored values should use lowercase kebab-case.
* `LOG.md` remains the source of truth.
* Files inside `notesDir` are symlinks to project logs.

Example effective configuration:

```text
effectiveTags =
    defaultConfig.tags
    + project.tags
    - duplicates

effectiveStages =
    defaultConfig.stages
    + project.stages
    - duplicates
```

---

## 4. Metadata Syntax

Diary entries support two metadata types.

### Tags

Tags describe the type or state of an entry.

Input syntax:

```text
#tag
```

Examples:

```text
#bug
#feature
#learning
#todo
#done
```

Multiple tags may be attached to one entry.

### Project Stage

A project stage describes the current development stage associated with the entry.

Syntax:

```text
$stage
```

Use the `$` prefix for a stage when entering metadata. The rendered Markdown also uses `$stage`.

Examples:

```text
$core-toy
$protocol
$hard-constraint
$polish
```

An entry may reference only one project stage.

### Entry metadata specifiers

The entry format explicitly labels both metadata groups:

```text
Tags: #learning #feature #done
Stage: $core-toy
```

This makes the Markdown easier for humans and parsers to understand.

---

## 5. Entry Format

Each entry is appended to the project's `LOG.md`.

Example:

```md
## Friday, July 31, 2026, 11:28:00 AM

- Learned editor architecture, file/workspace state, tabs, and command handling.
- Built real-time editing features using Monaco Editor, persistence, and keyboard shortcuts.
- Practiced modular frontend design, performance optimization, and complex UI state management.

**Tags:** `#learning` `#feature` `#done`  
**Stage:** `$core-toy`
```

### Entry rules

* Every non-empty input line becomes one Markdown list item.
* An entry must contain at least one content line.
* Tags are optional.
* Project stage is optional.
* An entry may contain multiple tags.
* An entry may contain at most one stage.
* Every referenced tag must exist in the project's effective tag list.
* Every referenced stage must exist in the project's effective stage list.
* Unknown tags or stages must produce an error.
* The entry must not be partially written when validation fails.
* Entries are appended in chronological order.

---

## 6. Timestamp Format

Use the local system timezone.

Required format:

```text
Friday, July 31, 2026, 11:28:00 AM
```

Equivalent formatting pattern:

```text
EEEE, MMMM d, yyyy, hh:mm:ss a
```

The timestamp is generated when the entry is successfully committed.

---

# Commands

## 7. `diary init`

Initialize the current directory as a diary project.

```bash
diary init
```

### Behaviour

1. Resolve the current directory to its canonical absolute path.
2. Read `~/.diary/config.json`.
3. Check whether the project is already initialized.
4. Create `<project-root>/LOG.md` when it does not exist.
5. Show the effective default tags.
6. Ask whether additional project tags should be added.
7. Accept additional tags as comma-separated values.
8. Normalize and remove duplicates.
9. Show the effective default project stages.
10. Ask whether additional project stages should be added.
11. Accept additional stages as comma-separated values.
12. Normalize and remove duplicates.
13. Save the project configuration.
14. Synchronize the `notesDir` symlink.
15. Print the final project configuration.

Example interaction:

```text
Project: vscode-clone

Available tags:
bug, feature, learning, reference, idea, todo, in-progress, done

Additional tags, comma-separated (optional):
architecture, performance

Available stages:
core-toy, protocol, hard-constraint, polish

Additional stages, comma-separated (optional):
editor-core

Initialized vscode-clone
Created LOG.md
Linked notes/vscode-clone.LOG.md
```

### Idempotency

Running `diary init` repeatedly must be safe.

It must not:

* duplicate the project configuration
* duplicate tags or stages
* overwrite an existing `LOG.md`
* create multiple symlinks
* silently replace a conflicting file

When already initialized:

```text
Project already initialized.
Configuration and notes symlink are synchronized.
```

### Symlink conflict

If the destination exists but is not the expected symlink:

```text
Cannot create symlink:
<notesDir>/vscode-clone.LOG.md already exists and points elsewhere.
```

The tool must not overwrite it automatically.

---

## 8. `diary`

Add an entry to the current project.

```bash
diary
```

Plain `diary` is equivalent to:

```bash
diary add
```

If the project has not been initialized:

1. Run the initialization flow.
2. Continue directly into the entry-writing flow.

### Interactive input

The user enters or pastes one or more lines until Ctrl-D. A line beginning with Tab or four spaces is treated as one-level nested detail.

Example:

```text
Learned editor architecture, file/workspace state, tabs, and command handling.
    Traced the command flow from keyboard input to persisted workspace state.
Built real-time editing features using Monaco Editor, persistence, and keyboard shortcuts.
#learning #feature #done $core-toy
```

The final metadata line may contain:

* zero or more `#tags`
* zero or one `$stage`
* space-separated values only

Commas, bare values, and `@stage` input are rejected. The CLI displays the available tags and stages before collecting input.

Equivalent metadata inputs:

```text
#learning #feature #done $core-toy
```

```text
learning feature done core-toy
```

### Nested detail line

A line beginning with Tab or four spaces is rendered as one-level nested Markdown:

```md
- Built the file explorer.
  - Added recursive folder rendering and active-file highlighting.
```

### Validation

Example invalid metadata:

```text
#unknown-tag @unknown-stage
```

Output:

```text
Unknown tag: #unknown-tag
Unknown stage: $unknown-stage
```

Nothing should be appended to `LOG.md`.

Example multiple stages:

```text
#learning @core-toy @protocol
```

Output:

```text
An entry may reference only one project stage.
```

---

## 9. `diary list`

List entries for the current project.

```bash
diary list
```

This prints all entries from the current project's `LOG.md`.

Example:

```bash
diary list
```

Interactive filtering:

```bash
diary list -f
```

Filtering across all initialized projects:

```bash
diary list -af
```

The tag selector matches any selected tag. Stage options are recalculated from those tag-matching entries, and selected stages also use OR semantics. Tags and stages are combined with AND semantics.

---

## 10. `diary list -a`

List matching entries from all initialized projects.

```bash
diary list -a
```

The naming is inspired by:

```bash
ls -la
```

Examples:

```bash
diary list -a
```

```bash
diary list -a #bug
```

```bash
diary list -a #bug #feature @core-toy
```

Output should group entries by project:

```text
vscode-clone
────────────────────────────────────────
Friday, July 31, 2026, 11:28:00 AM

- Fixed stale tab state after renaming a file.

Tags: #bug #done
Stage: $core-toy


notion-clone
────────────────────────────────────────
Friday, July 31, 2026, 11:45:00 AM

- Added keyboard navigation for database rows.

Tags: #feature
Stage: $polish
```

### Cross-project validation

A filter is valid when it exists in at least one initialized project's effective configuration.

Projects that do not support the requested tag or stage are skipped.

Example:

```bash
diary list -a #editor
```

Only projects containing the `editor` tag are searched.

---

## 11. Optional Explicit Command

The explicit command may also be supported:

```bash
diary add
```

This behaves exactly like:

```bash
diary
```

The short commands remain the primary interface:

```bash
diary
diary init
diary list
diary list -a
```

---

# Internal Design

## 12. Project Resolution

For every project-local command:

```bash
diary
diary init
diary list
```

resolve the current project using this flow:

```text
current working directory
    ↓
canonical absolute path
    ↓
find nearest initialized parent project
    ↓
load project configuration
```

This allows commands to work from nested directories:

```text
vscode-clone/
├── LOG.md
└── src/
    └── editor/
```

Running this inside `src/editor`:

```bash
diary list
```

should resolve `vscode-clone` as the project root.

---

## 13. Write Safety

Appending an entry must follow this sequence:

```text
read configuration
    ↓
resolve project
    ↓
collect input
    ↓
parse metadata
    ↓
validate tags and stage
    ↓
acquire project lock
    ↓
append complete entry
    ↓
flush file
    ↓
release lock
```

### Invariants

* Invalid entries never modify `LOG.md`.
* A complete entry is appended once or not at all.
* Two concurrent `diary` processes must not interleave entry contents.
* Existing log contents must never be truncated.
* Initialization must never replace an existing project log.
* Symlink synchronization must never overwrite unrelated files.

Suggested lock location:

```text
~/.diary/locks/<project-id>.lock
```

---

## 14. Parsing Rules

### Tags

Accepted input:

```text
#bug
#feature
```

Stored normalized form:

```text
bug
feature
```

Rendered form:

```text
#bug
#feature
```

### Stages

Accepted input:

```text
@core-toy
```

Stored normalized form:

```text
core-toy
```

Rendered form:

```text
@core-toy
```

### Normalization

Input:

```text
Bug, FEATURE, in progress
```

Normalized:

```text
bug
feature
in-progress
```

Rules:

1. Trim surrounding whitespace.
2. Remove leading `#` or `@`.
3. Convert to lowercase.
4. Replace internal whitespace with `-`.
5. Remove duplicate separators.
6. Remove duplicates while preserving first-seen order.

---

## 15. Error Cases

### Project not initialized

```text
This directory is not an initialized diary project.
Run: diary init
```

Plain `diary` may automatically start initialization.

### Unknown tag

```text
Unknown tag: #blocked
Available tags:
#bug #feature #learning #reference #idea #todo #in-progress #done
```

### Unknown stage

```text
Unknown stage: $prototype
Available stages:
@core-toy @protocol @hard-constraint @polish
```

### Multiple stages

```text
Only one project stage may be attached to an entry.
```

### Empty entry

```text
Entry must contain at least one non-empty content line.
```

### Missing config

```text
Diary configuration not found.
Creating ~/.diary/config.json
```

### Invalid config

```text
Invalid diary configuration:
defaultConfig.tags must be an array of strings.
```

---

# Example Workflow

## 16. Initialize a Project

```bash
cd ~/projects/vscode-clone
diary init
```

Result:

```text
~/projects/vscode-clone/LOG.md
```

Symlink:

```text
/home/akhilesh/software-engineering/obisidan vault/better-docs-coz-bad-docs-are-worse-then-no-docs-13-apr-2026/00-vault/software-engineering-or-programming/notes/vscode-clone.LOG.md
```

---

## 17. Add an Entry

```bash
diary
```

Input:

```text
Learned editor architecture, file/workspace state, tabs, and command handling.
Built real-time editing features using Monaco Editor, persistence, and keyboard shortcuts.
Practiced modular frontend design, performance optimization, and complex UI state management.
#learning #feature #done $core-toy
```

Generated Markdown:

```md
## Friday, July 31, 2026, 11:28:00 AM

- Learned editor architecture, file/workspace state, tabs, and command handling.
- Built real-time editing features using Monaco Editor, persistence, and keyboard shortcuts.
- Practiced modular frontend design, performance optimization, and complex UI state management.

**Tags:** `#learning` `#feature` `#done`  
**Stage:** `$core-toy`
```

---

## 18. Read Current Project Entries

```bash
diary list
```

Filter entries:

```bash
diary list -f
```

---

## 19. Read Entries Across All Projects

```bash
diary list -a
```

Filter all projects:

```bash
diary list -af
```

---

# Initial Scope

## 20. Version 1

Version 1 should implement only:

```text
diary init
diary
diary list
diary list -a
```

Required behaviour:

* global JSON configuration
* project initialization
* default and project-level tags
* default and project-level stages
* duplicate removal
* tag and stage validation
* one stage per entry
* Markdown log appending
* project-local filtering
* cross-project filtering
* Obsidian notes-directory symlink
* idempotent initialization
* safe concurrent writes

Do not add databases, plugins, cloud sync, full-text search, or complex query syntax until the basic Markdown workflow is stable.
