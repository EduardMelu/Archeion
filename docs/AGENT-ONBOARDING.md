# Introduce Archeion to a repository

For a developer or coding agent preparing architecture knowledge for an existing
project. The project keeps reviewed `.archeion/` Markdown. Archeion runs from a
sibling checkout. Read this page first. Load the
[knowledge format](KNOWLEDGE-FORMAT.md) for fields beyond the example below, and
[extraction coverage](EXTRACTION-COVERAGE.md) before relying on discovery.

## Use a sibling checkout

Keep both repositories under the same parent directory:

```text
work/
  Archeion/
  my-project/
```

Node.js 24 and Git are required. Build the tool once in `Archeion/`:

```sh
npm ci
npm run build
```

Run the commands below **from `my-project/`**. No Archeion package or build
step is required in that repository. If the tool checkout has another name,
adjust the path. Use `npm.cmd` if PowerShell blocks `npm`.

For assistants, use the [onboarding skill](../skills/archeion-onboard/SKILL.md)
to author the map and the [Atlas skill](../skills/archeion-atlas/SKILL.md) to
explore it. A [packed installation](UPGRADING.md) is also available when the
checkouts cannot sit side by side.

## 1. Draft a small map from actual source

Read the project's `AGENTS.md`, README, and architecture notes, then its source
layout, entry points, contracts, manifests, and deployment configuration.

```sh
node ../Archeion/packages/cli/dist/cli.js init -C .
```

`init` creates a draft `.archeion/system.md` from existing source folders and
adds Git ignore rules for `.archeion/.generated/` and `.archeion/viewer/`. It
preserves an existing `system.md` or `workspace.yaml`.
The viewer runs from the tool checkout. Commit reviewed notes and the ignore rules
in the target repo. Keep generated files and any local viewer copy out of Git.

The starter map groups source filenames up to four directories deep. It shows
up to six children per folder and sixteen parts overall, with child slots spread
across visible folders. Git ignore rules apply when Git file discovery is
available. Flat projects stay flat. In Atlas, only parts with declared children
open to another level. Code globs attach source evidence and do not create children.

Replace folder groups with reviewed responsibilities where needed. Match the
example's globs, calls and rules to the source, and remove `draft: true` once a
part is reviewed. Add deeper reviewed modules with `parent` or part files.

````markdown
---
archeion: 1
id: example-app
name: Example app
---
# Example app

```archeion
parts:
  records-web:
    kind: app
    does: Lets users search and edit records
    code: ["frontend/src/**"]
    httpTargets: { "/api": records-api }
  records-api:
    kind: api
    does: Validates record changes and provides record queries
    code: ["backend/src/**"]
  records-policy:
    kind: module
    parent: records-api
    does: Validates changes to a record before it is saved
    code: ["backend/src/records/policy/**"]
    interface: ["validateChange(record, update) returns the allowed change or validation errors."]
    rules: ["A closed record cannot be edited."]
links:
  - records-web calls records-api via /api/records
  - records-api uses records-policy
```
````

- **Each part needs:** a stable explicit ID, `kind`, `does` (100 characters at
  most), and real repository-relative `code` globs. Declare an ID once.
- **For modules:** include the logic worth knowing in `rules`. Add
  `interface` only for the small set of public entry points and obligations
  verified in source. Modules own behavior and can span several files.
- **Add only what helps:** use `reuse` and `.archeion/parts/<name>.md` for detail
  a maintainer needs. A file or class does not automatically need its own part.
- **Limits:** 150 lines per file, 12 parts per map block.
- **Authored links** are for relationships extraction cannot establish. Confirm
  each in the source. Leave an uncertain reference unresolved so the map shows the
  gap.
- **Not extracted:** Java, Maven, custom client wrappers, dynamic URLs and topics,
  reflection, Bicep, and Terraform. Describe those relationships by hand.
- **Never** copy secrets or connection strings into knowledge, edit generated
  artifacts, or invent an endpoint to silence a warning.

For later updates, read only the changed files, the affected knowledge, and nearby
IDs. Patch those notes rather than regenerating the map.

## 2. Validate and explore

```sh
node ../Archeion/packages/cli/dist/cli.js check -C .
node ../Archeion/packages/cli/dist/cli.js context records-policy -C .
node ../Archeion/packages/cli/dist/cli.js view -C . --no-open
```

`check` writes nothing and exits 1 on errors. Review every warning: unmapped facts,
unresolved references, unsupported patterns. It validates the rules, not
whether the description is semantically correct.

Open the printed loopback URL and use Atlas to inspect ownership, nesting, and
connections. Hover a part to highlight its connections, or open Parts to navigate
by keyboard. Open a module to see its purpose, reviewed interface and logic, and
source evidence. `--watch` rebuilds while you edit.

For a coding task, run `context` without an ID to discover the top-level parts.
Then run it with an ID to see that part's reviewed guidance, source locations,
children, and direct connections. Output comes from the current files and writes
no artifacts. Long lists of extracted evidence and links show omission counts.
Open Atlas for the full evidence. All three commands run locally without a model
or a target-project build.

Atlas marks changes against the default branch, or shows local edits on that
branch. Pick another baseline with `view --base <ref>`. Missing Git history leaves
comparison unavailable.

## 3. Hand off

Review `git diff` and check that Git sees only the reviewed notes and ignore rules.
Use the default output path or an ignored path if you pass `--out`. Tell the reviewer which files you inspected, what you assumed,
which gaps remain, and which checks you ran. Commit, push, or publish only when
authorized.

## Combine several repositories

Keep knowledge beside the code it describes. A local parent directory combines
them without changing any repository:

```text
workspace/
  .archeion/workspace.yaml
  frontend/.git/
  frontend/.archeion/system.md
  backend/.git/
  backend/.archeion/system.md
```

```yaml
archeion: 1
id: example-platform
name: Example platform
repos:
  - id: frontend
    path: frontend
    defaultBranch: main
  - id: backend
    path: backend
```

Paths are relative to `workspace/`. Omit `defaultBranch` to infer it. Run `check`
and `view` on the parent; compare per repository with
`view --base frontend=main backend=release -C path/to/workspace`.

Do not use `path: "."` while keeping knowledge beside the manifest: it loads twice
and causes duplicate declarations. Part IDs are unique across repositories. Declare
a shared part once; others refer to its ID or use `contributes`. Use exact resource
identities rather than merging similar names.

## Add to the consumer's AGENTS.md

Agents load this block in every session, so it stays short and points elsewhere.
Adapt the path and the project's review rules:

```markdown
## Architecture knowledge

- Read the affected `.archeion/` entry or use the `archeion-atlas` skill before
  changing a module's responsibility, interface, or dependencies.
- Update only affected notes. Keep IDs stable and generated output local.
- Run `node ../Archeion/packages/cli/dist/cli.js check -C .` and review warnings.
```
