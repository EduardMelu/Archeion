# Changelog

## Unreleased

- Focus the viewer on Atlas and remove dormant presentation and playback code.
- Show each module's purpose, reviewed interface, important logic, and evidence.
- Ignore generated output and local viewer copies in projects initialized for Atlas.
- Add skills to onboard and explore a repo using a sibling Archeion checkout.
- Add `context [part-id]` to read module guidance and direct relationships from
  the terminal. Write compact graph JSON with the same schema and evidence.
- Rebuild previously generated graphs with the updated tool. Existing saved
  investigations still restore their map positions.
- Keep the map in view while opening parts and loading their labels. Hover a part
  to see its purpose and connections. Use the repository legend to highlight
  the parts a repository owns.
- Preserve supported endpoint evidence, including unmapped or ambiguous ownership.
  Report malformed knowledge with file and line diagnostics.

## 0.2.0 — 6 November 2026

Local preview.

- Added paired caller and endpoint evidence with explicit matched, target-only,
  ambiguous, and unresolved states.
- Added quiet change cues to Atlas and guidance for small, source-backed
  architecture notes.

## 0.1.0

- Introduced repository-owned knowledge, multi-repository builds, the local
  architecture map, Git comparisons, and saved investigations.
