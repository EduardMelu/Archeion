# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

TypeScript on Node.js 24 for core and CLI; React, Vite, and Three.js through React Three Fiber for the viewer; ELK.js for layout. Package manifests and the lockfile record exact versions.

## Users

Architects, reviewers, developers, and technical product owners who need to understand how projects connect, which external resources they use, and how data moves through a system spread across repositories. The same map supports architecture decisions, implementation discovery, reuse, and review of changes made by people, coding agents, or both. Agent use is optional.

Working assumption, not yet tested with users: mostly aged 32-55, many with ADHD-like attention, and quick to dismiss anything that looks generated. The [study plan](knowledge/usability-test-plan.md) lists what would prove this wrong.

## Product Purpose

Archeion makes a software system's architecture explorable and reviewable as it evolves. The map combines reviewed knowledge and supported code evidence. Success means users correctly understanding responsibilities, following connections, and spotting architectural changes or missed reuse faster than with their existing code and documentation review.

## Positioning

One stable architecture map, maintained alongside the code and shared by people and agents. Different tasks expose different levels of detail from the same knowledge. Exploration makes no LLM calls, and what the tool cannot establish stays visible as unknown rather than being guessed.

## Operating Context

A local CLI reads each repository's committed knowledge folder and supported code, then writes `graph.json`; one command starts the static viewer on loopback. People or agents draft and maintain knowledge, and responsible reviewers inspect those edits alongside the code. Optional LLM assistance helps draft updates; deterministic checks and review establish what is accepted.

## Capabilities and Constraints

These describe the current preview. The accepted product direction below includes work not yet implemented.

- Atlas is the single architecture view, with quiet change cues and issue markers.
- Cutaway zoom from platform to applications/services to modules and capabilities; selection exposes purpose, dependencies, and source evidence.
- Collapsed parents summarise changes inside them and keep unknowns visible.
- Saved investigation trails with notes, snapshot identity, and later-change detection.
- A logical system may span repositories. Similar names never merge resources.
- Connected neighbours show architectural context. They do not establish runtime behaviour or impact.
- Out of scope: direct Azure-account discovery, live telemetry, history scrubbing, automatic semantic duplicate detection, line-level code quality (linters do that), verdicts on whether a change is over-engineered, hosted team features.

## Accepted Direction

Atlas opens on the full system map. Its purpose is to show what each part owns,
how parts connect, and which source evidence supports the map.

Maintain a clear distinction between reviewed intent, supported code observations, and review decisions. When they disagree, the reviewer may need to correct the code or revise the expectation. An agent must not silently rewrite intent to make every implementation change appear acceptable.

## Brand Commitments

Archeion is a working tool with an edgy science-fiction voice and a slightly corporate discipline. Atlas keeps the map stable. Animation explains navigation. Preserve readable familiar controls; do not invent telemetry, decorative metrics, imitate a fictional interface, or copy franchise artwork.

## Evidence on Hand

The tool's own knowledge folder is the starting map. Synthetic multi-repository inputs live under test/fixtures/ and exist only for automated checks. The [verification guide](reports/ACCEPTANCE.md) describes the local checks. No customer or research-effectiveness claims are established.

## Product Principles

1. Honest maps: every part and connection shows where it came from, and unknown stays unknown.
2. Visual first: the map, its shapes, and motion explain the question being asked, and words appear on demand. Decoration never stands in for system facts, and brevity never hides an unknown.
3. Stable space: the layout is learned once, and navigation preserves context.
4. Reviewed knowledge records intent: preserve code evidence and disagreements; generated output never replaces owner judgement.
5. Keep maintenance small: update affected knowledge with architectural changes, reuse derived facts, and keep model assistance optional and scoped.

## Accessibility & Inclusion

Map navigation and evidence must work from a keyboard with visible focus. Every colour meaning is doubled by a shape or text. Text contrast is at least 4.5:1, with no glow on text, flashing, or motion at rest; reduced-motion preferences are honoured. No conformance level is claimed until it is verified.
