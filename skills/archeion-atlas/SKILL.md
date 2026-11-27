---
name: archeion-atlas
description: Explore a repository's modules, interfaces, important logic, and source evidence in Archeion Atlas. Use to locate the module that should own a change or open its architecture map.
---

Use the target repository as the working directory. Find its sibling checkout
`../Archeion` or use the explicitly supplied Archeion path. A built checkout
contains `packages/cli/dist/cli.js`. For setup, read
`../Archeion/docs/AGENT-ONBOARDING.md`.

Open Atlas from the target repository:

```sh
node ../Archeion/packages/cli/dist/cli.js view -C . --no-open
```

Use the printed loopback URL. If the repository lacks reviewed `.archeion/`
knowledge, it needs onboarding before its modules can be mapped. Keep
exploration separate from edits to source or reviewed notes.
Serve the viewer from the Archeion checkout. The target's
`.archeion/.generated/` is local output.

Open the enclosing part, then use **Parts** or the map to select the module.
Read its purpose, **Interface**, **Logic & rules**, connections, and **Sources &
evidence**. Follow those sources to answer the task. An omitted interface is
undocumented in Atlas. Distinguish reviewed notes from extracted evidence and
keep uncertain links visible.
