---
name: Archeion viewer
description: A working architecture map. One colour per mode, a calm resting state, and words on demand.
colors:
  ground: "#08090b"
  panel: "#121418"
  raised: "#1d2026"
  line: "#2c3037"
  line-main: "#565d68"
  text: "#efece6"
  text-dim: "#a9acb0"
  accent-ink: "#08090b"
  eye-atlas: "#9ac1f0"
  eye-tracer: "#f5a742"
  eye-radar: "#c5a3ff"
  eye-sonar: "#54d6a6"
  warn: "#ffcb47"
  fail: "#ff4438"
  agent: "#efece6"
  light-ground: "#eef0f2"
  light-panel: "#ffffff"
  light-raised: "#e4e7ea"
  light-line: "#c2c8cf"
  light-line-main: "#7d8792"
  light-text: "#14171c"
  light-text-dim: "#4d5763"
  light-accent-ink: "#ffffff"
  light-eye-atlas: "#1c5fa8"
  light-eye-tracer: "#8a5200"
  light-eye-radar: "#6b3fc4"
  light-eye-sonar: "#0a6b4f"
  light-warn: "#8a5a00"
  light-fail: "#c2202c"
  light-agent: "#14171c"
typography:
  headline:
    fontFamily: '"Antonio", "Arial Narrow", "Segoe UI", system-ui, sans-serif'
    fontSize: "1.875rem"
    fontWeight: 500
    lineHeight: 1.1
  navigation:
    fontFamily: '"Antonio", "Arial Narrow", "Segoe UI", system-ui, sans-serif'
    fontSize: "1.0625rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.07em"
  section:
    fontFamily: '"Antonio", "Arial Narrow", "Segoe UI", system-ui, sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: "0.07em"
  body:
    fontFamily: '"IBM Plex Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: '"IBM Plex Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "0.8125rem"
    fontWeight: 500
  small:
    fontFamily: '"IBM Plex Sans", "Segoe UI", system-ui, sans-serif'
    fontSize: "0.75rem"
    fontWeight: 400
  mono:
    fontFamily: '"IBM Plex Mono", ui-monospace, Consolas, monospace'
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  control: "2px"
  tab: "8px"
  sweep: "30px"
spacing:
  "1": "0.25rem"
  "2": "0.5rem"
  "3": "0.75rem"
  "4": "1rem"
  "5": "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.eye-atlas}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "6px 14px"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "4px 11px"
  eye-tab-active:
    backgroundColor: "{colors.eye-atlas}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.navigation}"
    rounded: "{rounded.tab}"
    padding: "0 14px 0 10px"
  input:
    backgroundColor: "{colors.ground}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "6px 8px"
  frame:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.control}"
    padding: "12px"
---

# Design System: Archeion viewer

## Overview

**Creative North Star: "Nothing that hasn't earned its place"**

A working tool first. Someone who uses similar tools should know where everything is
before they notice the style. The owner's brief asks for edgy, Star Wars and Star Trek
science fiction, a little corporate, crafted, and free of anything that reads as
AI-generated. The world therefore lends only type, palette, density, and one signature
move, and never a fake control panel: controls stay ordinary controls.

**The Ponytail Rule.** Before adding anything, ask whether it needs to exist. Prefer
removing a control, a label, or a colour to styling it. If a shape, position, or hover
can carry a sentence, delete the sentence.

**Key Characteristics:**

- The map fills the window in every eye, and switching eyes never moves it.
- Colour means mode, change, or problem, and nothing else.
- Parts are told apart by drawn glyphs. Lines keep their own lanes and show direction.
- Words appear on request, beside what they describe.

**Audience (assumed, not yet tested; see [the study plan](knowledge/usability-test-plan.md)).**
Architects and senior engineers aged 32-55, many with ADHD-like attention. So nothing is
under 12px, the resting screen stays calm, feedback is immediate, shortcuts are visible,
and location is always shown.

## The two moves

**The sweep.** One band of the active eye's colour runs under the header, turns at a
single curve, and follows the map's left edge. The active tab grows out of it. It is
the only large area of colour on screen and it does one job: stating the mode. Keep it
thin. A thicker band or pill-shaped tabs would turn the reference into cosplay.

**Target lock.** Hovering or selecting a part snaps corner brackets onto it, lights its
connections, keeps its neighbours as context, and recedes everything else. A card beside
it gives its purpose, repository, technology, owner, change state, and issues. Brackets
appear nowhere at rest. Hover never moves anything, is ignored for touch, yields to a
running flow, and is additive: everything it reveals remains reachable by keyboard
through Parts and the inspector. A part inside a collapsed parent lights that parent.

**Instrument details.** Four small things carry the science fiction in a professional register,
and each reuses the lock's language or carries real information. Corner brackets frame the
map, the same shape that locks onto a part. A short run of the mode colour opens every panel,
card, and section rule. One scan line sweeps the map on load and on each mode change, then
everything is still. A monospace zoom readout sits beside the zoom buttons, where 100% means
the whole map fits. Nothing else is decorated: no grids, glows on surfaces, or invented readouts.

## Colors

The frontmatter records the DOM palette from [tokens.css](packages/viewer/src/tokens.css);
light-prefixed entries are its theme overrides. Scene colours in
[theme.ts](packages/viewer/src/scene/theme.ts) are tuned separately.

- **Eye colours** mark the mode, and within a mode whatever that mode is about: selected
  structure in Atlas, the route in Tracer, changed parts in Radar, matches in Sonar.
  Inactive tabs stay neutral until hovered, so only one mode colour shows at a time.
- **Warn and fail** are for real problems, and are the only colours allowed to compete
  with the mode. Red never marks a mode or a routine change. Radar is lavender so an
  ordinary diff does not read as an outage.
- **Neutrals** do everything else. Parts, lines, glyphs, and diff signs are neutral at rest.

**The One Meaning Rule.** A colour on screen must have exactly one meaning, and that
meaning is doubled by a word, a shape, or a sign.

## Typography

Antonio, a tall condensed grotesque, sets the voice in a few places: the wordmark, eye
tabs, section headings, and names in the inspector. Keep it to single words or short
names. IBM Plex Sans carries controls and reading, because condensed caps are slow to
read in multi-word labels. IBM Plex Mono is for paths, routes, counts, and technology. All
three are bundled locally, and numerals are tabular.

Map labels have a screen-space floor, so they stay legible when the camera is far out. What
no longer fits is cut with an ellipsis, and nodes are sized so that is rare.

## Layout

A one-row header, the map, and a thin status bar. There is no heading over the map: the
breadcrumb names the location, and a visually hidden heading keeps the document outline.

**The Stable Space Rule.** Switching eyes never changes the camera. An open panel floats
over the map's left side (300px), and the camera glides once to frame the map beside it, so
a panel never hides what it lists. That move happens only because the person asked for it.
Selecting a part adds a details rail (340px, then 320px under 1600px and 280px under
1180px). Tracer's lanes fill the map frame without resizing the canvas.

At 900px the page scrolls in one column: map, details, then the panel. The sweep thins to
5px. The hover card and minimap hide. At 440px eye icons hide. A very narrow window pans
rather than shrinking the map past reading size.

## Shapes and depth

One small corner everywhere: a 2px radius on controls and a 4px cut on parts. The sweep and
the top of the tabs are the only curves. Depth is tonal, with a soft shadow only on
floating panels and the hover card. Light is for the lock, the flow pulse, and a scope being
drawn as it opens, with a slight bloom in the dark theme, and text never glows.

## Components

**Map.** A part is a glyph, its name, and one line of technology. Resources use a dimmer
outline than services, so infrastructure does not outrank what architects came to see.
A chevron means it opens; a plus would read as "added" beside Radar's diff counts. Change
counts sit in a notch on the top border, a dot marks changed work (in Radar, hollow when
local), and a diamond or square marks a problem. Lines keep separate lanes
and end in arrowheads; cross-repository lines are wider and brighter. The ground is plain,
with no grid or chart marks, since nothing there would carry information.

**Controls.** Parts (or Changes, Catalog), Back when there is somewhere to go back
to, and zoom float on the map. The breadcrumb is also the way home. The minimap appears
only when part of the map is out of view. Repository names at the bottom right light that
repository's parts on hover or focus, and a click keeps them lit. Theme, saved views, and map
information live in the `⋯` menu.

**Radar.** The toggle carries a diff count, such as `+2 -2 ~5 ?3`, so the size of a change
reads with the panel closed. The panel is a diff of the architecture: Parts, Dependencies,
Repeated requests, Unmapped files, and Unresolved, one line each, marked `+`, `-`, `~`, `?`,
or a failure square. Parts state how much they grew (`+6 files`), on the row and on the map,
sorted so the largest reads first. That is a fact for a person to judge, never a verdict. A chevron expands the explanation, basis, and source evidence in place. No numeric
risk score implies certainty. A new mapped responsibility keeps one `reuse <provider>` line
at rest. "New mapped" does not claim the code was just created, and a candidate does not
establish duplication.

**Sonar.** One line per part: glyph, name, reuse cue. Rings mark matches only when a filter
narrows the set. Selecting a part adds related reuse guidance and the explicit relationship
behind it. Keyword matching is local and deterministic, with no ranking score.

**Tracer.** Requests and Prepared flows hold one position in the toolbar. In Requests, client
calls sit on the left and serving routes on the right, joined by curves: solid and bright when
matched, dashed when unverified. Known routes with no mapped call stay visible, marked uncalled.
Each card is two lines. A short strip below holds the selected request, with sources on request.
Prepared flows list in the panel. Choosing one closes the panel, so the map and its player
take over; pressing Prepared flows again brings the steps back.

**Inspector.** Glyph, kind, repositories, technology, and owner on one line, then purpose, rules,
and connections, with evidence and metadata expanding on demand. Rules stay in plain view because
they are what a change gets judged against. A frame whose eye or content
already names it hides its title and keeps its accessible name.

## Motion

Quick and rare. Controls respond in about 120ms with a 1px press. The panel wipes open in
140ms. Nothing moves at rest, and the canvas renders on demand.

**Opening a part is a projection.** The camera leaves at once and settles onto the part over
720ms. Inside that flight the frame grows out of the part, its outline traces out from the title
corner, each line draws from its source led by a point of light, and parts appear from the top
down, catching the light briefly as they form. The drawing finishes before the camera lands, so
nothing waits for it.

**A flow hop is a pulse.** A bright head crosses its line at a steady pace, taking 0.5 to 1.15s
by distance, and charges the line behind it. The stretch ahead stays unlit even when the
connection is selected. On arrival the receiving part rings once, the trail cools over 0.5s,
and the hop dwells for 850ms.

Reduced motion places the camera immediately, shows an opened scope whole, skips the travel,
trail, and ring, and keeps a longer dwell.

## Do's and Don'ts

### Do

- **Do** preserve the camera when switching eyes, and name a change of framing in the code.
- **Do** keep unknowns visible, as a sign, a dashed shape, or a count, however short the copy gets.
- **Do** keep Back, pause, and step reachable beside the map.
- **Do** pair every colour with a word, a shape, or a sign.

### Don't

- **Don't** invent telemetry, decorative metrics, ranking scores, or research claims.
- **Don't** present prepared flows as observed traffic or connected neighbours as proven impact.
- **Don't** glow text, flash signals, or add motion at rest.
- **Don't** imitate a fictional interface's controls, bezels, or artwork, or use franchise names,
  fonts, or marks.
- **Don't** bring back chamfered octagons, mesh grids, neon on navy, or colour-coded repositories
  at rest. They read as generated, and each was tried and removed. Corner brackets belong to the
  lock and the map frame only; scattered on panels or buttons they become costume.
- **Don't** add a second scan, a looping sweep, or a readout that is not real data.
