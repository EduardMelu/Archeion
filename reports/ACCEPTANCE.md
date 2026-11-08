# Archeion verification

Verified locally on **7 November 2026** for the **working preview after 0.2.0**,
including the visual-first viewer, visual Tracer workspace, independent endpoint
catalog, and stricter knowledge-input validation. These additions are unreleased. Results
describe this checkout and measured machine, not every proposed capability.

## Behavior and build

| Check | Observed result |
| --- | --- |
| `npm.cmd run lint` | Passed, 96 files checked |
| `npm.cmd run typecheck` | Passed across core, CLI, viewer, and browser tests |
| `npm.cmd test` | Passed, 189 tests in 12 files |
| `npm.cmd run build` | Passed; contracts unchanged by the visual-first pass |
| `npm.cmd run e2e` | Passed, all 64 browser/CLI checks on the final build |
| `npm.cmd run check:package` | Passed; packed CLI installed outside the checkout using a temporary offline npm cache |
| `npm.cmd run perf` | Passed on the recorded real GPU |
| `npm.cmd run archeion -- check` | Passed with no diagnostics |
| `git diff --check` | Passed |

The Windows host required a command-scoped Git `safe.directory` setting for the
knowledge check. Global Git configuration was unchanged. Packaging checks verified
the viewer, fonts, worker, parser assets, third-party notices, and consumer guides;
the installed CLI scanned 25 parts and 26 connections and served its assets.
Nothing was published.

The 0.2.0 package includes the upgrade guide and reports the same version from
its installed manifest and bundled CLI. Runtime dependency versions did not
change. `npm.cmd ls --workspaces --depth=0` confirmed the three local workspaces
and their core references resolve at 0.2.0.

Browser coverage includes camera flights, keyboard navigation, four eye palettes
without position changes, prepared playback and gaps, reduced motion, cross-repo
evidence, Git comparison states, saved investigations, rebuild continuity, and
narrow layouts. The two screenshot baselines were regenerated for the intentional
visual-first layout after the new captures were inspected.

New acceptance covers paired caller/endpoint evidence, unresolved and target-only
requests, ambiguous candidates without fabricated playback, replay after eye
switching, Atlas change summaries, a styling dependency replacement, and related
reusable providers without typing.

Tracer layout checks verify opposite call/endpoint lanes, selectable curved paths,
an independent uncalled-route inventory, and return to architecture with focus
restored. Narrow screens retain both lanes without horizontal overflow and keep
the selected caller inside its scroll viewport. New checks cover unclipped labels
and controls, SVG keyboard selection without accidental playback, and Space to
pause. Underlying map controls are inert while the instrument is active.
New browser coverage verifies proactive reuse guidance and provider navigation
inside Radar, with original evidence still accessible. A legacy graph without
request records opens successfully and retains prepared-flow browsing. The first
legacy browser test used the Requests region after it had changed to Flow routes;
correcting the selector produced the final passing full run without a product fix.

## Endpoint precision

Graph-level regressions verify separate requests on one aggregate connection,
distinct calls on the same line, C#/OpenAPI corroboration, ambiguous ownership,
missing target context, and method mismatch. Known grouped routes and nonliteral
controller arguments are excluded rather than presented as verified endpoints.
Argument-free HTTP attributes still work.

Older version-one input without `requests` or `endpoints` loads with empty lists.
Catalog regressions preserve uncalled routes, corroboration, ambiguous/unmapped
ownership, repository qualification, and stable identities across source-line moves.
The generated JSON Schema describes both collections.
Saved request viewpoints preserve source context and related fingerprints; the
UI explicitly explains that request selection is not restored.

## Visual-first pass

Words visible at rest at 1440×900, counted from page text on the synthetic fixture.
This measures on-screen copy, not comprehension.

| Eye | Before | After |
| --- | ---: | ---: |
| Atlas | 160 | 43 |
| Tracer | 238 | 103 |
| Radar | 341 | 49 |
| Sonar | 475 | 45 |

Browser coverage asserts the same camera and part position across all four eyes.
Opening a panel glides the camera once to frame the map beside it, and coverage
asserts that no root part sits under the panel. A first version let panels push the
map, which rescaled it between eyes; the pose check failed. Evidence, reasons, and
unknowns moved behind hover or disclosure rather than being removed.

## Problem fit

A simulated agent change on a throwaway copy of the fixture added 8 files and 2 dependencies and
removed nothing. Radar previously showed the module that gained 6 files exactly as it would a
one-line fix. It now shows `+6 files` on the row and the map, and flags the repeated request.
Results and limits are in [the problem-fit review](../knowledge/problem-fit.md). Line-level code
quality is out of scope, and the tool gives facts for review rather than verdicts.

## Look and feel review

Independent screenshot review, by a reviewer with no knowledge of how the work was
built. The first pass returned `fix` with eight material findings. A verdict pass on
recaptures scored five resolved, three partial, none unresolved, and three new
problems, and also returned `fix`. Its answer on whether a sceptical senior engineer
would call the result AI slop was no. A further batch then addressed what follows;
**that batch was checked by this project's tests and by inspection, not re-reviewed.**

| Finding from the verdict pass | Outcome |
| --- | --- |
| Plus mark read as "added" in Radar | Changed to a neutral chevron |
| Repositories not visible as controls, no touch path | Labelled, styled as controls, click pins |
| Truncated names | Layout version bumped; the review saw a cached layout |
| Hollow change dots unexplained at rest | Atlas now shows one solid dot; Radar keeps the distinction |
| Duplicate pressed Flows and Prepared flows controls | Flows control removed |
| Flow labels measured at about 7.5px | Captured mid-flight. Settled scale measured 0.64, about 12.8px |
| Hover card can cover a neighbouring part | **Open.** Accepted for now |
| Phones show 3 of 11 parts without panning | **Open by decision.** The readable-size floor wins |
| Some subtitles still truncate with a panel open | **Open.** The hover card shows them in full |

A later pass added four instrument details at the owner's request for more science
fiction in a professional register: corner brackets framing the map, a short mode-colour
segment opening each panel and section, one scan when the map first draws and on each mode
change, and a zoom readout where 100% fits the view. Radar's per-part sweep was removed so only
one scan ever runs. The scan waits for the map's first drawn frame; measured before that
change, it finished 300 to 460 ms before the map appeared. This pass was checked by tests and
by inspection at 1440×900 on the synthetic fixture and a private workspace, **not by the
independent reviewer.** The two screenshot baselines were refreshed after inspection; they had
still passed within the 1% pixel tolerance.

No usability testing has been done. The audience described in `PRODUCT.md` is an
assumption; [the study plan](../knowledge/usability-test-plan.md) has not been run.

## Motion

Opening a part and a prepared flow's hops were reviewed from screencast frames sampled at fixed
times after each action, at 1280×800 on the measured GPU, in both themes. Opening a part used to
blank the whole map for four frames (about 66 ms) on first use, while one label font loaded
behind a single loading boundary. Each map level now waits for its own fonts, every map font
loads with the map, and the opened level draws from the first frame after the click.

The first full browser run after these changes failed the saved-investigation check. A replay of
its steps showed the view written to IndexedDB was lost in four of four runs when the page
reloaded at once: the write only committed after the busy page next handled its result.
Read-write transactions now commit explicitly, the same replay kept the view in four of four
runs, and the full browser suite passed afterwards.

## Visual review

The visual Tracer was inspected at 1920×1080 and 390×844, using synthetic endpoint
evidence and a private workspace snapshot. Curved paths, labels, the detail strip,
and narrow-screen selection were reviewed together. Initial clipped labels and
controls were corrected, then recaptured. Playback produced one native SVG token;
reduced motion retained a static position. Final captures reported no browser
errors. Preview servers were restarted after asset rebuilds to avoid stale asset
indexes during visual review.

Captures remain local under ignored `reports/captures/`. The synthetic platform
is test material; default onboarding opens Archeion's own architecture. The
capture run reported no browser errors. Impeccable's scoped source scan found no
primary issues. Its topology-grid advisory is intentional on the diagram canvas,
as recorded in DESIGN.md; ordinary controls retain plain surfaces.
This regex scan does not check rendered contrast or certify accessibility.

## Existing-workspace upgrade — 6 November

A private two-repository TypeScript frontend / Java backend workspace was upgraded
from an installed 0.1.0 package to a separate installed 0.2.0 package. Its old
version-one graph loaded in the new viewer before cutover. The candidate rebuild
preserved all 27 part IDs, 44 connection IDs, and 3 prepared flows; the existing
unverified-flow warning remained. One supported HTTP call is now represented as
target-known with no verified endpoint, without fabricated playback.

After changing the parent launcher and regenerating local artifacts, the installed
package passed desktop/mobile browser checks with no browser errors or external
HTTP requests. The expected reusable-provider actions were navigable. File hashes,
file lists, Git heads, and Git status confirmed all 1,360 application and knowledge
files across both repositories were unchanged; the workspace manifest also stayed
unchanged. Only the separate tool, local launcher/notes, rollback launcher, and
generated output changed.

The old launcher and paired artifacts remain backed up locally, and 0.1.0 remains
installed. The old CLI rebuilt a separate rollback graph with the original IDs;
its own viewer loaded that graph and a prepared flow without browser errors.
This validates rollback without replacing the active upgraded artifacts. Consumer
knowledge remains an owner-review draft. Private reports and captures are ignored,
not project fixtures or public assets. See [the upgrade guide](../docs/UPGRADING.md).

## Performance

Measured on Intel Core i7-13800H / Iris Xe graphics, Windows, Chromium 156,
1920×1080, bloom enabled and highest quality locked. The synthetic graph contains
483 parts; the measured view contains 32 nodes and 64 edges.

| Measurement | Observed | Budget |
| --- | ---: | ---: |
| Median frame | 16.7 ms | 17 ms |
| 95th percentile frame | 16.7 ms | 20 ms |
| 95th percentile input response | 26.3 ms | 100 ms |

953 frame samples and 24 input samples were collected. Maximum frame time was
16.8 ms. A previous run recorded a single 83.4 ms outlier, not reproduced here. These measurements are not a performance guarantee for other hardware
or graph shapes. Full current measurement: [perf.json](perf.json).

## Limits

Endpoint extraction covers documented static patterns, not arbitrary control
flow, generated clients, or all languages. Prepared flows and matched calls are
architectural explanations, not observed traffic. Related resources do not prove
request-specific execution. Reuse suggestions follow explicit connections/topics
and authored guidance; they do not prove semantic duplication. Radar still uses
displayed Git baselines; saved architecture-review baselines remain future work.
Builds and exploration make no LLM calls.
