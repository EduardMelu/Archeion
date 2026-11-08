# Introduce Archeion to a repository

For a developer or coding agent preparing architecture knowledge for an existing
project. The project keeps reviewed `.archeion/` Markdown; Archeion stays in a
separate tool installation. Read this page first. Load the
[knowledge format](KNOWLEDGE-FORMAT.md) for fields beyond the example below, and
[extraction coverage](EXTRACTION-COVERAGE.md) before relying on discovery.

## Install the tool

Archeion 0.2.0 is not on the npm registry. Node.js 24 and Git are required; the
consumer project needs nothing installed. From an Archeion source checkout:

```sh
npm ci
npm run build
npm pack --workspace archeion
npm install --prefix path/to/tool archeion-0.2.0.tgz --no-audit --no-fund
node path/to/tool/node_modules/archeion/dist/cli.js --version
```

Below, `<cli>` means `node path/to/tool/node_modules/archeion/dist/cli.js`. Use
absolute paths and quote spaces. On PowerShell, use `npm.cmd` if execution policy
blocks `npm`. Keep the tool and tarball out of the consumer repository and its
lockfile. Already using Archeion? Follow [Upgrading and rollback](UPGRADING.md).

## 1. Draft a small map from actual source

Read the project's `AGENTS.md`, README, and architecture notes, then its source
layout, entry points, contracts, manifests, and deployment configuration.

```sh
<cli> init -C path/to/project
```

`init` creates a placeholder `.archeion/system.md` (it keeps an existing one) and
ignores `.archeion/.generated/`. It does not analyze anything. Replace the
placeholder with a few parts that answer useful questions. Only if these
directories and this call exist, it could read:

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
links:
  - records-web calls records-api via /api/records
```
````

- **Each part needs:** a stable explicit ID, `kind`, `does` (100 characters at
  most), and real repository-relative `code` globs. Declare an ID once.
- **Add only what helps:** `reuse`, `rules`, `.archeion/parts/<name>.md` for detail,
  and flows when a source-backed path is worth explaining. Do not fill every field
  or turn every file or class into a part.
- **Limits:** 150 lines per file, 12 parts per map block, 12 steps per flow.
- **Authored links** are for relationships extraction cannot establish. Confirm
  each in the source. Leave an uncertain reference unresolved so the map shows the
  gap. Prepared flows describe architecture, not observed traffic.
- **Not extracted:** Java, Maven, custom client wrappers, dynamic URLs and topics,
  reflection, Bicep, and Terraform. Describe those relationships by hand.
- **Never** copy secrets or connection strings into knowledge, edit generated
  artifacts, or invent an endpoint to silence a warning.

For later updates, read only the changed files, the affected knowledge, and nearby
IDs. Patch those notes rather than regenerating the map.

## 2. Validate and look at it

```sh
<cli> check -C path/to/project
<cli> view -C path/to/project --no-open
```

`check` writes nothing and exits 1 on errors. Review every warning: unmapped facts,
unresolved references, flow gaps, unsupported patterns. It validates the rules, not
whether the description is semantically correct.

Open the printed loopback URL and check Atlas for ownership and nesting (hover a
part to trace it), Tracer for requests and flows, Radar for changes, and Sonar for
reuse. `--watch` rebuilds while you edit. Neither command calls an LLM or builds
the project.

Radar compares with the default branch, and on that branch shows local edits. Pick
another baseline with `view --base <ref>`. Missing Git history means unavailable,
not unchanged. There is no automatic "last reviewed" baseline.

## 3. Hand off

Review `git diff`. Commit the knowledge and the ignore line, not generated output
or local tool files. Tell the reviewer which files you inspected, what you assumed,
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

- Before changing a responsibility, dependency, API, resource connection, or flow,
  read its entry in `.archeion/`. Update only the affected notes in the same change.
- Then run `node <cli-path> check -C <project-path>` and review every warning.
- Keep IDs stable. Never invent behavior, edit `.archeion/.generated/`, put secrets in
  knowledge, or rewrite intent to approve code. Name inspected files and gaps in the handoff.
- Adding parts? Read `<tool>/dist/docs/KNOWLEDGE-FORMAT.md` first.
```
