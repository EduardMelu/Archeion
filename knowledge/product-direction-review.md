# Product direction review

Research checked 5 November 2026. The user accepted the product direction and
clarified that it serves architects, reviewers, developers, and technical product
owners working with people, agents, or both. Detailed interactions and contracts
remain proposals for design and implementation. Existing feature documentation
still describes the current preview.

Implementation update, 6 November 2026: the current pass adds per-call request
records and Tracer browsing, quiet Atlas change cues, comparison-backed Radar
findings, and contextual reuse in Sonar. The four eyes remain available. Saved
architecture review baselines and broader extraction remain proposed increments.
See the [implementation plan](implementation-plan.md) and
[verification report](../reports/ACCEPTANCE.md) for status and measured limits.

## Visual-first review, 7 November 2026

The owner asked how to beat Backstage and said the viewer had too much text.
Recommendation, to validate with real users: do not rebuild a portal; win where
Backstage is weakest. Practitioner write-ups, mostly opinion or vendor content
([1](https://dev.to/danielwe/is-backstage-worth-it-the-real-question-is-whether-anyone-will-use-it-cni),
[2](https://riftmap-website.pages.dev/blog/the-catalog-maintenance-trap/)), blame
hand-maintained `catalog-info.yaml` for stale catalogs and weak adoption. Their
adoption figures are unverified. Archeion's differences are facts derived from code,
no server, and a map as the primary surface.

Archeion shares Backstage's cold-start weakness: `init` creates only a placeholder,
so a first map needs hand or agent authoring. Candidate next steps, in order:

1. **First map with no authoring.** Draft parts from existing extraction, manifests,
   and repository layout, clearly marked unreviewed. This also cuts agent tokens most.
2. **Java endpoints.** The owner's private workspace has a Java backend, so Tracer
   cannot show its endpoint inventory. An OpenAPI contract or Spring extractor closes it.
3. **Reviewed workspace checkpoint**, as recommended below.
4. **`context <part>`:** a deterministic, bounded export for agents, proposed below.

Open question: whether Sonar stays a primary eye. Hover, search, and reuse in the
inspector may cover its job, as this review recommended earlier.

## Confirmed purpose

Archeion helps people understand and review a system spread across repositories,
including work produced by human contributors and coding agents. Agent use is
optional. The user confirmed that the
opening view should remain the full system map, with changes and issues
highlighted. Repository location is context; it must not dictate the logical
architecture hierarchy.

The key questions are: what is here, how does it connect, what changed, and should
this new responsibility reuse something already present? Architects need system
structure and intent; reviewers need changes and evidence; developers need
implementation and reuse context; technical product owners need capability and
dependency context. They share one map rather than maintaining separate models.

## What comparable tools establish

These are documented product capabilities, not independent effectiveness tests.

| Tool | Established overlap | Implication |
| --- | --- | --- |
| [EventCatalog](https://www.eventcatalog.dev/docs/development/getting-started/introduction) | Self-hosted architecture graph, repository-owned documentation, flows, specification imports, and optional agent maintenance | Closest overlap. Keeping architecture documentation current is valuable but is not unique positioning. |
| [IcePanel flows](https://developer.icepanel.io/core-concepts/flows) and [October 2026 code-import plugin](https://icepanel.io/blog/how-to-generate-diagrams-using-the-icepanel-plugin) | Ordered journeys through an architecture model; model import using coding agents | Zoom, flow playback, and agent-created diagrams already have competition. |
| [Structurizr local](https://docs.structurizr.com/local) | Free local viewing of DSL/JSON architecture models | Local architecture-as-code and model-free viewing are established approaches. |
| [Sonargraph](https://www.hello2morrow.com/products/sonargraph) | Dependency analysis, architecture constraints, quality gates, and agent guidance | Generic dependency checks are mature territory. Integrate useful established analyses rather than rebuilding every analyzer. |
| [Backstage catalog](https://backstage.io/docs/features/software-catalog/) | Software discovery and ownership from committed metadata | Committed knowledge is a sound workflow, not a unique feature. Avoid expanding into a full developer portal. |

The [2026 Stack Overflow survey](https://survey.stackoverflow.co/2026/ai)
reports that 48% indicate they trust AI when answers are easy to validate. This
supports testing evidence-led review; it does not establish demand for Archeion.
[DORA's documentation research](https://dora.dev/capabilities/documentation-quality/)
associates documentation quality with organizational performance and emphasizes
active maintenance. Neither source proves this particular product will succeed.

## Competitor qualities to adapt

These are recommendations based on documented workflows, not a ranking of product
quality or permission to expand scope. Preserve Archeion's stable map and local
workflow while adapting the useful interaction patterns.

| Source pattern | Adaptation for Archeion | Scope limit |
| --- | --- | --- |
| [IcePanel: reusable objects and detail levels](https://docs.icepanel.io/core-features/diagramming), with [ordered flows](https://developer.icepanel.io/core-concepts/flows) | Keep the same responsibility identity across overview, tracing, and review. Reveal the selected request progressively, with location and return navigation visible. | Avoid separate manually maintained diagrams for each audience or a new diagram editor. |
| [Structurizr: multiple views from one model](https://docs.structurizr.com/features) and [lightweight decisions](https://docs.structurizr.com/server/decisions) | Change detail for the task while sharing the underlying knowledge. Link existing rationale or ADRs when a reviewer needs to understand why a responsibility or dependency exists. | Reuse existing documents; no new ADR format or mandatory decision record for ordinary edits. |
| [EventCatalog: code-to-documentation review](https://www.eventcatalog.dev/docs/development/agents/set-up-code-to-docs) | Propose only affected knowledge edits and let normal code review accept them. Initially use the contributor's existing coding session and same-repository change. | Separate CI authoring agents and catalog pull requests are later options; do not require another model run on every push. |
| [Backstage: repository-owned metadata](https://backstage.io/docs/features/software-catalog/) | Make responsibility ownership and review expectations discoverable, maintained through the normal Git workflow. | No hosted catalog, identity platform, or separate portal required for the initial product. |
| [Sonargraph: investigate a violation](https://eclipse.hello2morrow.com/doc/standalone/content/architecture_best_practices.html) | Connect each finding to the observed change, reviewed expectation, source evidence, and map context. The reviewer decides whether code or expectation should change. | Begin with explainable supported findings; avoid opaque scores and automatic architectural fixes. |

The combined design separates reviewed intent, supported observations, and review
decisions. An agent may propose a knowledge update, but must not silently rewrite
the expectation merely to make changed code appear compliant. These distinctions
are conceptual requirements, not new implemented storage shapes.

## Three possible directions

| Direction | Benefit | Cost or risk |
| --- | --- | --- |
| Explorable map with architecture review — accepted direction | Directly serves the need to inspect human and agent changes; preserves the visual explorer | Requires precise evidence and useful comparisons rather than cosmetic change markers |
| Broad architecture catalog and governance portal | Serves ownership, documentation, and organizational reporting | Substantial overlap with established tools; much larger maintenance and adoption burden |
| Conversational AI architecture assistant | Flexible questions over unfamiliar code | Recurring model cost, variable answers, and repeated code ingestion conflict with the user's constraints |

The accepted focus is: after humans or agents change several repositories, show
changes to responsibilities and connections, explain the evidence, and help the
owner decide what to keep, reuse, or correct. This is a differentiation hypothesis
to validate with real users, not a novelty claim.

## Make the eyes answer useful questions

| Experience | Proposed job |
| --- | --- |
| Atlas / explore | Navigate responsibilities, repository provenance, dependencies, and external resources; keep the full system visible initially |
| Tracer / requests | Select a frontend module, inspect individual HTTP requests, and reveal the backend endpoint and source evidence across repositories |
| Radar / architecture review | Compare with an explicit reviewed snapshot: new responsibilities, changed connections, dependency swaps, unresolved evidence, and affected knowledge |
| Reuse inspection | On a selected or newly added module, show relevant existing providers and concrete reuse guidance |

Recommendation: evolve Tracer instead of adding a fifth eye. Retire standalone
Sonar as a primary mode unless it earns a distinct job. Keep ordinary search
available throughout the viewer, and place reuse guidance where a design or
review decision occurs. The current pass retains Sonar while adding contextual
reuse; a wider search redesign remains an option after real usage feedback.

Useful findings should explain a concrete change: a different styling dependency,
a new module with the same declared capability as an existing provider, a new
cross-repository connection, or changed code with no mapped responsibility.
Capability overlap is a question for review, not proof of duplicated behavior.
Matching words alone cannot establish a shadow module. Explicit capability
identity and reviewed reuse guidance can provide deterministic candidates later.

## Endpoint tracing: original gaps and implemented slice

The inspection below records the pre-implementation gaps. As of 6 November,
per-call records, explicit ambiguity, and Requests browsing are implemented;
resource-execution and language/client coverage limits remain. See the current
[extraction coverage](../docs/EXTRACTION-COVERAGE.md) for supported patterns.

The current core extracts selected literal TypeScript/TSX `fetch` and `axios`
calls and selected C#/OpenAPI routes. Reviewed `httpTargets` provides serving
context across repositories. Matched connections retain caller and route source
locations. See [extraction coverage](../docs/EXTRACTION-COVERAGE.md).

Inspection of [graph assembly](../packages/core/src/build.ts) and
[fact shapes](../packages/core/src/extract/facts.ts) found:

- Connections aggregate by source, verb, and destination. Several endpoints
  become combined text and evidence, losing the exact request-to-route pairing.
- Multiple matching routes currently choose the first destination. A target with
  no discovered routes can also appear resolved at module level. Neither state
  establishes a unique backend handler.
- Facts do not provide a function call graph or establish request-specific data
  access. A backend module's resource dependency is context, not proof that this
  endpoint touches that resource.
- Tracer currently browses authored flows, not individual discovered endpoints.
- Java handlers, dynamic URLs, many client wrappers, and deploy-time routing are
  outside current extraction coverage. Reviewed knowledge can describe them.

The first proposed vertical slice is frontend module → request method/path →
backend endpoint/module, with both source locations and explicit matched,
target-only, ambiguous, or unresolved states. Show downstream resource context
separately unless a reviewed flow establishes the continuation. Animate supported
or authored steps without implying observed runtime execution.

Use a real frontend/backend pair to validate this. For an unsupported backend
language, reviewed knowledge or an available OpenAPI contract must carry the
route information; do not imply automatic handler discovery.

## Keep architecture current without repeated model work

The proposed working loop is:

1. Before coding, inspect the relevant mapped responsibility and reuse guidance.
2. Change code and update only knowledge affected by a changed architectural fact.
3. Run deterministic extraction and checks; surface unsupported and unmapped work.
4. Review the map changes and their evidence together with the code.
5. Explicitly accept a review snapshot for later comparisons.

An accepted snapshot must identify the exact revisions or local state of each
connected repository. Comparing a Git branch alone does not mean “since my last
architecture review.” Acceptance records a review; it does not certify correctness.

Building, browsing, filtering, playback, matching supported endpoints, and
comparison should require zero LLM calls. Optional agent authoring reads the
affected code and nearby knowledge rather than repeatedly summarizing the whole
platform. Cache/incremental extraction is a future performance choice, not a
current implementation claim. No chat backend or vector database is required for
this first slice.

LLMs make drafting and maintaining this knowledge more practical, but generating
more prose is not the success criterion. Keep explanations small and reusable;
derive supported facts automatically; retain the rationale and unresolved gaps
that people need to judge a change. A team can follow the same workflow manually.

## Validate value before broadening scope

Compare task time and correctness with the user's existing code/document review:
find a frontend caller's backend endpoint, notice a dependency replacement,
identify a declared responsibility overlap, and explain an unresolved connection.
Measure false-positive findings and the work needed to keep knowledge current.
Start with architects, reviewers, and developers reviewing mixed human and agent
changes; test the same map's capability-level readability with technical product
owners. Validate a human-only contribution as well as an agent-assisted one.

Recommended sequence: precise endpoint tracing, then review snapshots and useful
architecture changes, then evidence-backed reuse candidates. Avoid adding more
eye names, arbitrary architecture scores, or automatic duplication claims before
these tasks work reliably.

## Architectural sanity: follow-up research, 6 November 2026

The owner's research describes a concrete review problem: individually plausible
changes can collectively introduce extra responsibilities, incompatible patterns,
unnecessary dependencies, and misleading documentation. Keep the explorable map
as the main interface, and make architectural review the task it supports.
A picture can reveal structure; deciding whether that structure is appropriate
also needs expectations, rationale, evidence, and a comparison point.

The supplied [over-engineering discussion](https://www.reddit.com/r/ExperiencedDevs/comments/1u1tgjq/the_biggest_problem_with_ai_is_not_correctness_it/),
[architect role discussion](https://www.reddit.com/r/softwarearchitecture/comments/1vw314b/is_ai_making_architecture_skills_more_important/),
and [under-documented architectures discussion](https://www.reddit.com/r/softwarearchitecture/comments/1ukiqea/will_ai_keep_us_stuck_in_2020era_architectures/)
were accessible. These are qualitative examples, not evidence of prevalence or
proof that Archeion solves the problem. Two supplied exact comment quotations
could not be independently verified; they are not used as established evidence.

### Behaviors that address the problem

| User concern | Useful behavior | Status and limit |
| --- | --- | --- |
| Extra modules and missed reuse | Put existing providers and their reuse guidance next to a newly mapped responsibility in Radar, with the exact topic or relationship behind each suggestion. | Implemented in 0.2.0 using existing deterministic reuse logic. Similar names or prose do not establish duplicate behavior. A newly mapped part may be old application code. |
| Inconsistent boundaries or dependencies | Compare observed connections and dependency choices with a few explicit approved/forbidden expectations. Link each finding to its rule, source, and map context. | Proposed structured constraints. Existing prose `rules` are guidance, not executable policies. Unsupported extraction cannot pass a boundary check by omission. |
| Plausible but unreliable documentation | Keep authored intent, extracted observations, and explicit human review distinguishable. Surface broken references, unmatched globs, and affected knowledge needing review. | Diagnostics and coverage exist; changed code is a review trigger, not proof that prose is stale. Authored provenance alone does not prove a person accepted it. |
| Reviewing several agents or developers | Compare the whole connected workspace with an explicitly reviewed snapshot, preserving per-repo heads and dirty-state digests. | Highest-value next foundation. Existing Git comparisons are not an accepted architecture checkpoint. Never mark a migrated map accepted automatically. |
| Too much context and token cost | Give contributors bounded purpose, boundaries, reuse options, nearby relationships, evidence, and linked decisions for the selected responsibility. | Proposed deterministic context export, assembled from the same knowledge; optional agent use outside the viewer. No repeated whole-platform prompt or new model backend. |

### Adapt established mechanisms

[EventCatalog fitness functions](https://www.eventcatalog.dev/docs/fitness-functions)
already run explicit architecture checks locally or in CI. [ArchUnit's frozen
rules](https://www.archunit.org/userguide/html/000_Index.html#_freezing_arch_rules)
record existing violations so adoption can focus on new ones. Adapt that gradual
adoption principle: preserve known debt visibly and ask reviewers about newly
introduced departures. Do not copy a Java bytecode analyzer into Archeion or
require a target build for graph generation.

[Sonargraph's investigation workflow](https://eclipse.hello2morrow.com/doc/standalone/content/architecture_best_practices.html)
joins a violation with source and architecture context; either code or the
expectation may need correction. [Structurizr decisions](https://docs.structurizr.com/server/decisions)
provide a useful precedent for attaching rationale. Link the project's existing
ADRs instead of introducing another mandatory document system.

[EventCatalog ADR compliance](https://www.eventcatalog.dev/docs/development/agents/set-up-adr-compliance)
uses a model with citations to changed code and accepted decisions, keeping the
catalog separate. Adopt that separation of evidence and expectation while keeping
Archeion's own builds and browsing deterministic. Reading prose does not turn it
into a reliable automatic check.

### Next implementation foundation

After validating the tool upgrade, add an explicitly accepted **workspace review
checkpoint**. Its envelope should identify graph format, tool/extraction version,
graph digest, and every repository's revision and working-state ID. Compare a
supplied checkpoint with current observations through a pure core function; the
CLI owns saving and loading. Keep this distinct from investigation trails and
per-repo Git baselines.

Start with responsibilities, parent/purpose/rule changes, dependency choices,
and architectural connections. Show changes to expectations separately from code
observations. An extractor upgrade can reveal an old relationship: label that as
newly detected evidence, not automatically newly introduced architecture.
The reviewer explicitly accepts a new reference after inspecting it; acceptance
records a review, not correctness, and is never an automatic agent side effect.

Then add a small set of structured dependency/boundary checks and explicit
capability identities for possible reuse overlap. Avoid generic complexity scores,
automatic "over-engineering" verdicts, and semantic duplicate claims. Evaluate
the product by whether a reviewer can find a dependency replacement, inspect a
boundary departure, locate an existing provider, and explain an evidence gap with
less work and an acceptable false-positive rate.
