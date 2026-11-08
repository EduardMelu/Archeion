<h1 align="center">Archeion</h1>

<p align="center"><strong>A map of your system's architecture, and of what each change does to it.</strong></p>

<p align="center">
  <a href="https://github.com/EduardMelu/Archeion/actions/workflows/ci.yml"><img src="https://github.com/EduardMelu/Archeion/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Node.js-24-43853d?logo=node.js&amp;logoColor=white" alt="Node.js 24">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-9ac1f0" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/status-early_preview-ffcb47" alt="Early preview">
</p>

<p align="center">
  <img src="docs/assets/demo.gif" alt="Archeion on a synthetic three-repository platform. Hovering a part locks onto it and lights its connections. Radar shows the change ledger. Tracer pairs client calls with serving endpoints, then plays a prepared order flow into the Orders service." width="100%">
</p>

<p align="center">
  <a href="#quick-start">Try it</a> ·
  <a href="docs/AGENT-ONBOARDING.md">Map your repositories</a> ·
  <a href="CONTRIBUTING.md">Contribute</a>
</p>

Code now changes faster than anyone can review its architecture, and agents write much of it.
Archeion keeps a reviewed architecture map next to the code and shows each change against it:
which parts grew and by how much, which dependencies arrived, which new code repeats a request
the system already makes, and which files no part describes. It gives a reviewer facts to judge,
not verdicts.

The map comes from short Markdown notes your team commits with the code, plus evidence extracted
from supported languages. Unknown and ambiguous relationships stay visible. Building and exploring
the map make no model calls and never build your project.

## Four eyes, one map

| Eye | The question it answers |
| --- | --- |
| **Atlas** | How does the system fit together, across repositories? |
| **Tracer** | Which endpoint does this call reach, and how does a request travel? |
| **Radar** | What changed in the architecture, and how much did each part grow? |
| **Sonar** | What already exists that this code could reuse? |

Switching eyes never moves the map, so what you learned in one stays true in the next.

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

**Keys:** `1`–`4` switch eyes · `/` opens Sonar's keyword filter · `Esc` goes back or pauses · `Space`
plays or pauses a flow · `←` `→` step through it · `+` `-` `0` zoom and fit.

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
repository's `AGENTS.md`.

To install the tool separately, build a tarball with `npm pack --workspace archeion` and follow the
[onboarding guide](docs/AGENT-ONBOARDING.md). Version 0.2.0 is a local preview and is not on the
npm registry. Existing installations can follow the [upgrade and rollback guide](docs/UPGRADING.md).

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
- Evidence from syntax is not proof of runtime behaviour. Tracer's matched calls and prepared flows
  explain an intended path; they are not observed traffic.
- Radar compares Git baselines. Growth, repeated requests, and agent commit trailers are facts to
  review, not judgements of quality or proof of authorship. Line-level code quality is out of scope.
- Sonar suggests providers through explicit connections and shared topics. A suggestion does not
  prove two pieces of code do the same thing.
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
