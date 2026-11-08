# Changelog

## Unreleased

- Make the map the product: every eye opens full window at one camera position, the
  header is one row, and panels float over the map on request, framing it beside them.
  On-screen words at rest fall by 57 to 91 percent per eye on the synthetic fixture.
- New look: near-black ground, one colour per mode, Antonio for navigation and headings, a
  band that states the mode, and target-lock brackets that appear only on hover or selection.
- Calm at rest: neutral parts, lines, and glyphs, with colour kept for mode, change, and
  problems. Remove the mesh grid, chamfered octagons, and repository colours.
- Lines keep their own lanes and end in arrowheads. Text is at least 12px, and map labels
  have a higher legibility floor.
- Hovering a part traces its connections and shows its purpose beside it. Hovering a
  repository name lights that repository's parts.
- Turn Radar into a one-line diff ledger with a count on its toggle, and remove duplicate
  lists from Radar, Sonar, and Tracer.
- Remove the Overview button, the disabled Back button, and duplicate playback controls. The
  minimap appears only when part of the map is out of view, and theme moves to the `⋯` menu.
- Radar states how much each part grew (`+6 files`), on the row and on the map, and sorts the
  largest first. It flags a new file repeating a request the code already makes, and offers
  related reuse beside code that grew. These are facts for review, not verdicts.
- Surface `owner` beside a part's identity in the inspector, and keep rules in plain view.
- Instrument details for a professional science-fiction feel: corner brackets framing the map,
  a short mode-colour segment opening each panel and section, one scan on load and on each mode
  change, and a zoom readout where 100% fits the view.
- Opening a part draws it in during the camera's flight: the frame's outline traces out, lines
  draw from their sources, and parts appear from the top down. A prepared flow's hop is a pulse
  of light that crosses its line at a steady speed, charges it, and rings the part it reaches.
- Fix: opening a part for the first time no longer blanks the whole map while its labels load.
- Fix: an investigation view added just before a reload or close is no longer lost.
- Halve the agent onboarding guide and cut the block for a consumer's `AGENTS.md`,
  which agents load every session, from about 490 tokens to about 130.
- Replace the single-request overlay with a two-lane visual Tracer: selectable
  curved paths, progressive evidence, explicit architecture return, and controlled playback.
- Preserve a complete supported endpoint catalog independently of extracted calls,
  including unmapped/ambiguous ownership and routes with no mapped caller.
- Report malformed knowledge block shapes and unsupported format markers with
  diagnostics instead of silently discarding input or throwing during parsing.
- Make the agent-facing authoring guide start with a small version-one profile,
  scoped updates, and a source-backed handoff rather than the full graph schema.

## 0.2.0 — 6 November 2026

Local preview; not published to the npm registry.

- Tracer browses individual supported HTTP calls, with paired caller/endpoint
  evidence and explicit matched, target-only, ambiguous, and unresolved states.
- A centered request journey collapses for map playback. Evidence is progressive,
  with keyboard and narrow-screen navigation.
- Atlas shows quiet change cues, Radar explains supported architecture findings,
  and Sonar offers related reusable providers.
- New mapped responsibility findings surface existing reuse guidance directly in
  Radar, with the declared topic or relationship behind each candidate.
- Existing version-one knowledge, workspaces, graphs, and trails remain supported.
  Follow [the upgrade guide](docs/UPGRADING.md) for validation and rollback.

## 0.1.0

Initial local preview: repository-owned knowledge, multi-repository graph builds,
four architecture views, prepared flows, Git comparisons, and investigation trails.
