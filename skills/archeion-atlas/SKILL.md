---
name: archeion-atlas
description: Explore a repository's modules, interfaces, important logic, and source evidence in Archeion Atlas. Use to locate the module that should own a change or open its architecture map.
---

From the target repository, use the built sibling Archeion checkout or the
supplied path. List parts, then read the module by stable ID:

```sh
node ../Archeion/packages/cli/dist/cli.js context -C .
node ../Archeion/packages/cli/dist/cli.js context <part-id> -C .
```

Follow the cited source for the task. An omitted interface is undocumented.
For visual exploration or full evidence, use `view -C . --no-open` and open
its loopback URL. For missing setup or knowledge, see
`../Archeion/docs/AGENT-ONBOARDING.md`.
