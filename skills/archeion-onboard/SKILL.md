---
name: archeion-onboard
description: Initialize or update reviewed module knowledge in a repository for Archeion Atlas. Use when asked to map a new project or maintain its .archeion notes from source.
---

From the target repository, find the sibling Archeion checkout at `../Archeion`
or use the explicitly supplied path. Read that checkout's
`docs/AGENT-ONBOARDING.md` for commands and `docs/KNOWLEDGE-FORMAT.md` for the
authoring fields. The target project requires no Archeion package or build step.
Keep the viewer in the tool checkout. The target repository can track reviewed
`.archeion/` notes and its ignore rules. Keep `.archeion/.generated/` and any
local `.archeion/viewer/` copy out of Git.

1. Read the target's instructions, entry points, and relevant tests. Run
   `node ../Archeion/packages/cli/dist/cli.js init -C .` to prepare the starter
   knowledge and local-output ignore rules. Existing notes are preserved.
2. Choose a few modules around responsibilities they own. Use stable IDs and
   narrow, repository-relative `code` globs. For each, write one `does` line,
   an optional `interface` list for entry points and caller obligations you
   verified, and `rules` for the logic or invariants someone changing the
   module should understand. Keep open questions visible.
3. Run the sibling CLI's `check -C .`, review warnings, then open
   `view -C . --no-open`. Inspect a module in Atlas and review the target
   repository's diff. Keep unrelated code and notes intact. Report evidence
   and gaps.
