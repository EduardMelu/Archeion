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

- Eyes: Atlas (structure with change cues), Tracer (individual HTTP requests and prepared flows), Radar (architecture findings against displayed Git baselines and current evidence gaps), Sonar (contextual reusable providers and capability browsing).
- Cutaway zoom from platform to applications/services to modules and capabilities; selection exposes purpose, dependencies, and source evidence.
- Collapsed parents summarise hidden matches and changes; grouping never discards results, changes, or unknowns.
- Saved investigation trails with notes, snapshot identity, and later-change detection.
- A logical system may span repositories. Similar names never merge resources.
- Prepared flows explain architecture; they do not claim traffic was observed. Connected neighbours are context, not proven impact.
- Out of scope: direct Azure-account discovery, live telemetry, history scrubbing, automatic semantic duplicate detection, line-level code quality (linters do that), verdicts on whether a change is over-engineered, hosted team features.

## Accepted Direction

The full system map remains the opening view, with quiet change cues and issue markers. The current implementation pass adds precise supported request exploration, comparison-backed review findings, and related reuse guidance within the four existing eyes. Saved architecture review snapshots remain future work; Radar still uses displayed Git baselines. Sonar retains catalog browsing and optional keyword filtering alongside contextual guidance.

Maintain a clear distinction between reviewed intent, supported code observations, and review decisions. When they disagree, the reviewer may need to correct the code or revise the expectation. An agent must not silently rewrite intent to make every implementation change appear acceptable.

The [direction review](knowledge/product-direction-review.md) records the accepted focus, competitor patterns to adapt, and validation tasks. The [implementation plan](knowledge/implementation-plan.md) tracks this pass and its verification. Broader extraction and saved architecture baselines are separate increments.

The next foundation is an explicitly reviewed workspace checkpoint, preserving
every repository's revision and local state. Compare architectural changes with
that reference, then add a small set of explicit dependency and boundary checks.
Existing rules are prose guidance. Reuse suggestions in Radar and Sonar identify
providers to inspect; they do not establish duplicate behavior. A tool upgrade
must distinguish newly detected evidence from newly introduced architecture.

## Brand Commitments

Archeion is a working tool with an edgy science-fiction voice and a slightly corporate discipline. Each eye changes one mode colour while preserving the learned map. Animation explains navigation and prepared data flows. Preserve readable familiar controls; do not invent telemetry, decorative metrics, imitate a fictional interface, or copy franchise artwork.

## Evidence on Hand

The tool's own knowledge folder is the starting map. Synthetic multi-repository inputs live under test/fixtures/ and exist only for automated checks. Local verification and measured hardware results are recorded in reports/ACCEPTANCE.md and reports/perf.json; they are not a performance guarantee for other devices. No customer or research-effectiveness claims are established.

## Product Principles

1. Honest maps: every part and connection shows where it came from, and unknown stays unknown.
2. Visual first: the map, its shapes, and motion explain the question being asked, and words appear on demand. Decoration never stands in for system facts, and brevity never hides an unknown.
3. Stable space: the layout is learned once, and eye changes never rearrange it.
4. Reviewed knowledge records intent: preserve code evidence and disagreements; generated output never replaces owner judgement.
5. Keep maintenance small: update affected knowledge with architectural changes, reuse derived facts, and keep model assistance optional and scoped.

## Accessibility & Inclusion

Map navigation, eye switching, search, evidence, and playback must work from a keyboard with visible focus. Every colour meaning is doubled by a shape or text. Text contrast is at least 4.5:1, with no glow on text, flashing, or motion at rest; reduced-motion preference and pause are honoured. No conformance level is claimed until it is verified.
