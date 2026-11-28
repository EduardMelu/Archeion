<h1 align="center">Archeion</h1>

<p align="center"><strong>A local architecture map for people and coding agents.</strong></p>

<p align="center">
  <a href="https://github.com/EduardMelu/Archeion/actions/workflows/ci.yml"><img src="https://github.com/EduardMelu/Archeion/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/Node.js-24-43853d?logo=node.js&amp;logoColor=white" alt="Node.js 24">
  <a href="https://github.com/EduardMelu/Archeion/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-9ac1f0" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/status-preview-ffcb47" alt="Preview">
</p>

<p align="center">
  <a href="#try-atlas">Try Atlas</a> ·
  <a href="#map-your-repository">Map your repository</a> ·
  <a href="#contribute">Contribute</a>
</p>

<p align="center">
  <img src="docs/assets/atlas.png" alt="Archeion Atlas showing the Payments client in the Orders service, with its interface, rules, dependencies, and source evidence">
</p>

Archeion reads short, reviewed Markdown notes alongside your code and adds
evidence it can extract from supported languages. Open **Atlas** to explore who
owns a responsibility, what it connects to, and which parts changed against a
Git baseline. Use **`context`** to give a coding agent just the module it needs.

Builds and exploration run locally without model calls or a build of the mapped
project. Unknown connections stay visible with the evidence available.

## Try Atlas

Requires **Node.js 24**, **npm**, and **Git**. Atlas uses a browser with **WebGL2**.

```sh
git clone https://github.com/EduardMelu/Archeion.git
cd Archeion
npm ci
npm run build
npm run archeion -- view
```

This opens Archeion's own map. Select **Core → Assembler** in the Parts outline
to see a module's interface, rules, and sources. The screenshot shows the
[synthetic shop example](test/fixtures/platform/README.md).

From a terminal, list parts and then read one by its stable ID.

```sh
npm run archeion -- context
npm run archeion -- context assembler
```

`context` reads the current files and prints the selected module, direct
relationships, and source pointers. An agent can follow those pointers into
the relevant code. Atlas keeps the full evidence available for exploration.

In PowerShell, use `npm.cmd` if the execution policy blocks `npm`.

## Map your repository

Place `Archeion/` and your project under the same parent directory. With Archeion
built, run these commands from the project directory.

```sh
node ../Archeion/packages/cli/dist/cli.js init -C .
# Review the starter map in .archeion/system.md.
node ../Archeion/packages/cli/dist/cli.js check -C .
node ../Archeion/packages/cli/dist/cli.js view -C .
```

`init` creates a bounded draft hierarchy from visible source folders. Open a
part with children in **Parts** to go inside it. Review the draft and group the
code into cohesive modules. For each, record its purpose, public interface and
the rules someone needs to change it safely. Commit reviewed `.archeion/` notes
and keep generated graphs and viewer files local.

The [onboarding guide](docs/AGENT-ONBOARDING.md) includes an example module,
skills for authoring and exploring, and setup for a multi-repository workspace.
You can also [install a local package](docs/UPGRADING.md) if you prefer a standalone CLI.

| Command | What it gives you |
| --- | --- |
| `context [part-id]` | A top-level index or a focused module summary |
| `view --watch` | An Atlas map that updates as files change |
| `view --base <ref>` | A map highlighting differences against a Git ref |
| `check` | File and line diagnostics for knowledge and extraction |
| `build` | A compact, deterministic `graph.json` for the viewer and integrations |

## Coverage

Archeion extracts selected C#, TypeScript/TSX, OpenAPI, ARM JSON, Azure
configuration, and dependency-manifest patterns. Reviewed notes can describe
other languages and relationships. Source evidence describes what the code says.
Confirm what actually runs with runtime evidence. See the [coverage table](docs/EXTRACTION-COVERAGE.md)
and [knowledge format](docs/KNOWLEDGE-FORMAT.md).

## Contribute

Focused fixes, extraction fixtures, and feedback from real architecture maps
are welcome. The [contributor guide](CONTRIBUTING.md) covers setup, checks,
and how to propose changes. See [AGENTS.md](AGENTS.md) for repository boundaries
and [build design](docs/BUILD-DESIGN.md) for how the core, CLI, and viewer fit together.

Archeion is licensed under [MIT](LICENSE). Bundled assets and dependencies have
their own [third-party notices](THIRD_PARTY_NOTICES.md).
