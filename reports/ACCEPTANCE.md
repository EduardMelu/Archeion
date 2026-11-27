# Verifying Atlas

Use Node.js 24. Run the build before browser, performance, and package checks.

| Command | Coverage |
| --- | --- |
| `npm run lint`, `npm run typecheck`, `npm test` | Style, types, graph building, extraction, and viewer logic |
| `npm run build` | Generated schemas and bundled local viewer |
| `npm run e2e` | Atlas navigation, module evidence, keyboard and reduced motion behavior, saved views, visual snapshots, and CLI behavior |
| `npm run check:package` | Independent tool installation, bundled assets, and local serving |
| `npm run archeion -- check` | Archeion's own reviewed module notes |
| `npm run perf` | Interactive map performance on the machine's real GPU |

The browser fixture has a synthetic set of repositories with supported and
unsupported relationships. It also tests that a target project's module notes
can be tracked while generated output and viewer assets stay out of Git.
Performance results describe the machine and workload on which they were recorded.
