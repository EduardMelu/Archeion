---
name: archeion-onboard
description: Initialize or update reviewed module knowledge in a repository for Archeion Atlas. Use when asked to map a new project or maintain its .archeion notes from source.
---

From the target repository, read `../Archeion/docs/AGENT-ONBOARDING.md` (or use
the supplied Archeion checkout). Use its `init` command for missing knowledge.

Read the relevant source and tests. Map cohesive responsibilities using stable
IDs and narrow code globs. Write one purpose line, short public interface notes,
and only the rules a maintainer needs. Keep uncertainties explicit. For updates,
edit only affected parts.

Run `check`, review warnings, and sample a changed module with `context <part-id>`.
Review the diff. Track reviewed `.archeion/` notes and ignore rules. Keep the
viewer and generated artifacts local.
