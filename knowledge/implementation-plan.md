# Architecture exploration implementation plan

Started 5 November 2026; completed and verified 6 November 2026 from the accepted [product direction](product-direction-review.md).
The user authorized implementation. Work proceeds in the current checkout so the
existing fixture cleanup and documentation edits are preserved. No publication is
part of this pass.

**Goal:** Make the existing map useful for tracing individual HTTP requests,
reviewing architectural changes, and finding relevant reuse guidance.

**Architecture:** Extend the shared graph with per-call request evidence while
retaining aggregate map connections. The viewer consumes that artifact and derives
small review/reuse summaries from existing evidence. Atlas remains the starting
map; all four eyes and prepared-flow playback remain available.

**Stack:** Existing TypeScript, Zod, React/Zustand, Three.js/Fiber, and Vitest/
Playwright. No new dependencies, model backend, or target-project build steps.

## 1. Preserve endpoint identity and uncertainty

Files: `packages/core/src/contracts.ts`, `packages/core/src/build.ts`, meaningful
core/CLI tests, `docs/EXTRACTION-COVERAGE.md`.

- [x] Add a regression through graph generation showing two requests between the
  same modules remain individually inspectable; run it red before implementation.
- [x] Add `graph.requests` with an empty default for older version-1 input. A
  request carries caller evidence, method/path, mapped caller, reviewed target,
  candidate routes, aggregate connection identity, resolution, and explanation.
- [x] Preserve corroborating C#/OpenAPI evidence for the same endpoint. Distinct
  route candidates remain ambiguous; unmapped or ambiguous caller ownership never
  selects an arbitrary module. A known target alone is not a verified endpoint.
- [x] Verify deterministic output, legacy input, ambiguity, target-only evidence,
  and unsupported/unmapped cases through public graph-building interfaces.

Resolution values are `matched`, `target-known`, `ambiguous`, and `unresolved`.
`from`/`target` can be null; each candidate route retains its own part, method,
path, and evidence. Preserve aggregate connections for existing map consumers.

## 2. Browse and follow requests in Tracer

Files: `packages/viewer/src/ui/Requests.tsx`, nearby styles,
`ui/EyePanels.tsx`, store and scene emphasis where needed.

- [x] Make Requests the Tracer starting tab and retain Prepared flows beside it.
- [x] Browse request method/path and caller/target without requiring a query.
- [x] Select a request to reveal resolution and source evidence and focus its
  known endpoints on the same map. Reuse existing navigation and flow animation.
- [x] Keep ambiguous candidates selectable without implying a confirmed route.
  Resource dependencies are module context, not request-specific execution proof.
- [x] Verify keyboard use, reduced motion, stable positions, prepared playback,
  and loopback-only requests through the browser.

## 3. Make Radar and Sonar actionable

Files: new `packages/viewer/src/logic/insights.ts` and tests, new
`ui/EyeInsights.tsx` and styles, integration in `ui/EyePanels.tsx`.

- [x] Test meaningful review findings from supplied dependency/module changes,
  unmapped changed files, and unresolved evidence before implementation.
- [x] Show a small prioritized review list with source/map context. Existing Git
  baselines remain explicit; do not claim a saved architecture baseline exists.
- [x] Show reusable providers relevant to the selected responsibility using
  existing graph connections and explicit metadata. Explain the relationship;
  never infer duplication from similar prose.
- [x] Keep existing browse controls and evidence reachable, with concise empty
  states for missing coverage, selection, or comparison.

## 4. Integrate and verify

Files: graph literals in `packages/viewer/src/logic/testGraph.ts` and
`e2e/synthetic.ts`, `e2e/acceptance.spec.ts`, current public documentation.

- [x] Update graph constructors and add browser acceptance for request selection,
  precise evidence, unresolved states, and review/reuse navigation.
- [x] Run `npm.cmd run lint`, `npm.cmd run typecheck`, and `npm.cmd test`.
- [x] Run `npm.cmd run build`; inspect generated schema changes.
- [x] Run `npm.cmd run e2e` and `npm.cmd run check:package`; inspect the relevant
  browser views and keep existing visual baselines unless an intentional change
  requires a reviewed update.
- [x] Run `npm.cmd run perf` if scene behavior changes, using the real GPU.
- [x] Update coverage, product status, and verification notes with observed results
  and remaining limits. Keep generated captures and private consumer data local.

## 5. Refine the Tracer request experience

Follow-up requested 6 November 2026. Preserve the existing HUD and stable map;
make one selected call readable in the center instead of splitting attention
between a request list and the right inspector.

- [x] Keep a compact, caller-sorted request picker and center the caller/endpoint
  journey within the architecture map, with repository identity and honest status.
- [x] Collapse evidence and resource context; offer Show on map and a compact
  Details dock. Starting playback gives space back to the existing animation.
- [x] Verify playback focus, reopening, narrow-screen access, and unchanged
  prepared-flow behavior; inspect desktop and mobile captures.
- [x] Record current lint, types, tests, build, packaging, and performance results
  in [the verification report](../reports/ACCEPTANCE.md).

## 6. Validate the next tool version on an existing workspace

Requested 6 November 2026. Prepare a distinct 0.2.0 local package and validate
the upgrade from the installed 0.1.0 against the existing frontend/backend pair.
Keep consumer source, authored knowledge, stable IDs, and old installation intact.

- [x] Audit the installed tool, launcher, existing graph, knowledge, and Git state.
- [x] Keep knowledge/workspace/graph/trail formats at version 1; document the
  side-by-side upgrade and paired-artifact rollback in [UPGRADING](../docs/UPGRADING.md).
- [x] Surface existing reuse providers directly on new mapped responsibility
  findings, without implying newly written code or proven duplication.
- [x] Test the old graph in the new viewer and rebuild to a private candidate
  directory; compare authored IDs, flows, diagnostics, and unchanged knowledge.
- [x] Install the packed tool separately, update the local launcher, and verify
  the combined workspace and rollback path. Keep private captures and artifacts ignored.
- [x] Record exact checks and a researched next increment: explicit multi-repo
  review checkpoints, followed by small evidence-backed architecture constraints.

## 7. Make Tracer a visual connection workspace

Follow-up continued 7 November 2026. The owner rejected the single-request text
overlay and requested calls/endpoints on opposite sides with curved relationships.

- [x] Retain all supported endpoint signatures, including uncalled routes and
  ambiguous ownership, in a backward-compatible generated catalog.
- [x] Build two visual lanes, selectable curved paths, progressive bottom evidence,
  user-controlled replay, and an explicit return to the architecture.
- [x] Keep the existing scene mounted but inert; preserve keyboard access,
  reduced motion, and narrow-screen layout. Correct clipped labels and controls.
- [x] Validate the authoring hardening and endpoint catalog with focused red/green
  cases and the full unit suite; update relevant browser acceptance.
- [x] Finish rendered desktop/mobile review and record exact final checks.

The real backend remains offline at the owner's direction. Source annotation
counts do not become fabricated catalog entries or request matches. The private
workspace preview retains its existing coverage gap; a separate synthetic test
preview demonstrates multiple supported endpoints.

## 8. Visual-first pass

Requested 7 November 2026: too much text, visuals matter most, and agent token use
should fall. Same HUD identity and four eyes; a refinement, not a redesign.

- [x] Measure words per eye before and after on the synthetic fixture at 1440×900.
- [x] Give the map the window: one-row header, floating controls, overlay panels on
  request. A first attempt pushed the map aside, which rescaled it between eyes; the
  pose check caught that, so panels float and the canvas never resizes for them.
- [x] Carry meaning in shapes: kind glyphs, diff signs, a single repository legend.
- [x] Move words behind hover and disclosure without dropping any evidence or unknown.
- [x] Cut the recurring agent cost: consumer `AGENTS.md` block and onboarding guide.

Follow-up the same day, for an audience assumed to be architects and senior
engineers aged 32-55, many with ADHD-like attention, who dislike anything generated:

- [x] Replace the look: near-black ground, one colour per mode, condensed headings, the
  mode band, and target lock.
- [x] Independent screenshot review; act on its colour, line, lock, panel, and mark findings.
- [x] Apply "does this need to exist?" to the interface and remove what failed.
- [x] Write the [usability study plan](usability-test-plan.md). It has not been run.

Open product decisions and the Backstage comparison are recorded in
[the product review](product-direction-review.md#visual-first-review-7-november-2026).

## Deferred work

Saved architecture review snapshots, broader language extraction, automatic
semantic duplicate detection, and hosted collaboration are separate increments.
This pass must not imply that those capabilities are implemented.
