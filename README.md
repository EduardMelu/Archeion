<h1 align="center">Archeion</h1>

<p align="center"><strong>A map of your system's architecture, and of what each change does to it.</strong></p>

<p align="center">
  <a href="https://github.com/EduardMelu/Archeion/actions/workflows/ci.yml"><img src="https://github.com/EduardMelu/Archeion/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Node.js-24-43853d?logo=node.js&amp;logoColor=white" alt="Node.js 24">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-9ac1f0" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/status-early_preview-ffcb47" alt="Early preview">
</p>

<p align="center">
  <a href="#quick-start">Try it</a> ·
  <a href="docs/AGENT-ONBOARDING.md">Map your repositories</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

Archeion keeps a reviewed architecture map next to the code. Explore which parts
own a responsibility, what they depend on, and which sources support the connections.

The map comes from short Markdown notes your team commits with the code, plus evidence extracted
from supported languages. Unknown and ambiguous relationships stay visible. Building and exploring
the map make no model calls and never build your project.

## Explore with Atlas

Atlas opens on the whole system. Open a part to see the modules it contains, or
select a connection to inspect its evidence. The Parts outline offers the same
navigation by keyboard. Saved views can capture places on the map for later.

## Quick start

Requires **Node.js 24**, **npm**, **Git**, and a browser with **WebGL2**. Analysed C# projects do
not need a .NET runtime.

```sh
git clone https://github.com/EduardMelu/Archeion.git
cd Archeion
npm ci
npm run build
npm run archeion -- view
```

This opens Archeion's own architecture. In PowerShell, use `npm.cmd` if execution policy blocks
the `npm` launcher.

**Keys:** `Esc` goes back ? `+` `-` `0` zoom and fit.

## Map your own system

```mermaid
flowchart LR
  R["Repositories<br/>code + .archeion notes"] --> C["Local CLI<br/>extract · validate · combine"]
  C --> G["graph.json"]
  G --> V["Viewer<br/>explore · trace · review"]
```

Each repository owns a `.archeion/` folder of small notes: what each part does, its rules, what it
connects to, and what to reuse. Review and commit them with the code. A parent workspace joins
repositories into one map, and stable part IDs connect responsibilities across them:

```yaml
# my-system/.archeion/workspace.yaml
archeion: 1
id: my-system
name: My system
repos:
  - id: frontend
    path: frontend
  - id: backend
    path: backend
```

**Using a coding agent?** Give it the [onboarding guide](docs/AGENT-ONBOARDING.md). It covers
installation, reading the source, drafting notes, validation, and a short maintenance rule for your
repository's `AGENTS.md`. The guide uses an Archeion checkout next to your project
and links skills for onboarding and exploring modules.

For a packed installation, follow the [installation and upgrade guide](docs/UPGRADING.md).
Version 0.2.0 is a local preview and is not on the npm registry.

| Command | Purpose |
| --- | --- |
| `archeion init -C <repo>` | Create a starter knowledge folder, keeping existing files. |
| `archeion check -C <root>` | Validate knowledge and evidence, with positioned diagnostics. |
| `archeion build -C <root>` | Generate the graph and build metadata. |
| `archeion view -C <root>` | Build and open the viewer; `--watch` rebuilds on changes. |
| `archeion import-trail <file> -C <root>` | Import an exported investigation for review. |

## What the map can and cannot establish

Archeion is an **early preview**, and its coverage is explicit.

- Extraction covers selected **C#**, **TypeScript/TSX**, **OpenAPI**, **ARM JSON**, Azure
  configuration, and dependency-manifest patterns. See the [coverage table](docs/EXTRACTION-COVERAGE.md).
  Other languages, including Java, are described through notes.
- Evidence from syntax describes supported relationships; it cannot establish runtime behaviour.
- Atlas marks parts changed against the selected Git baseline. These cues are facts
  available for review. Line-level code quality is out of scope.
- Notes can go stale. Propose note changes alongside the code they describe, and review both.

## Contributing

Issues, focused fixes, extraction fixtures, and UX feedback are welcome. Start with
[CONTRIBUTING.md](CONTRIBUTING.md); coding agents should also read [AGENTS.md](AGENTS.md).

```sh
npm run lint
npm run typecheck
npm test
npm run build
npm run e2e
```

| Directory | Responsibility |
| --- | --- |
| `packages/core` | Contracts, knowledge parsing, extraction, comparison, graph assembly |
| `packages/cli` | Commands, filesystem and Git I/O, local hosting, distribution |
| `packages/viewer` | React and Three.js explorer, layout worker |
| `test/fixtures/platform` | Isolated multi-repository test inputs |
| `e2e` | Browser behaviour, visual regression, measured performance |
| `.archeion` | Archeion's own architecture notes |

[Knowledge format](docs/KNOWLEDGE-FORMAT.md) · [Extraction coverage](docs/EXTRACTION-COVERAGE.md) ·
[Build design](docs/BUILD-DESIGN.md) · [Specification](docs/SPEC.md) · [Design system](DESIGN.md) ·
[Verification](reports/ACCEPTANCE.md)

## License

[MIT](LICENSE). Bundled dependencies, fonts, and parser grammars keep their own licenses; see the
[third-party notices](THIRD_PARTY_NOTICES.md).
