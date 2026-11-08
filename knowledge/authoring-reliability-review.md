# Reliable, small architecture authoring

Reviewed 6 November 2026 in response to the owner's concern about relying on an
LLM to create correct architecture knowledge. This review concerns authoring;
builds and exploration still use no model calls. No model API, new authoring
language, or graph-format migration is introduced.

## Decision

Keep the full generated graph and reduce what a contributor must author. A normal
code-owned responsibility starts with stable ID, kind, purpose, and real file
ownership. Optional metadata, routing hints, authored links, and prepared flows
are added only when useful. Keep the existing Markdown/YAML format and stable IDs.
The [small profile](../docs/KNOWLEDGE-FORMAT.md#start-with-a-small-authoring-profile)
and [onboarding instructions](../docs/AGENT-ONBOARDING.md) now document this workflow.

The model still helps interpret responsibilities, rationale, boundaries, and reuse
guidance. Supported code facts, manifests, endpoint candidates, source locations,
fingerprints, comparison data, and graph assembly belong to deterministic code.
Current extraction does not derive all imports or arbitrary calls; inspected
architecture-level links and unsupported-language knowledge remain necessary.
An authored assertion is not automatically a supported code observation or an
explicit human acceptance.

## Relevant primary guidance

- [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
  distinguishes schema adherence from mistakes in values. Its guidance recommends
  examples, simpler subtasks, an honest empty/incompatible outcome, and keeping
  schema/type definitions in sync. Applied here: validate the shape locally, then
  check references and evidence separately. No provider API is needed for that.
- [Anthropic context engineering](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)
  recommends sufficient high-signal context, clear instructions, representative
  examples, and just-in-time retrieval. Applied here: existing IDs, affected notes,
  changed files, nearby reuse guidance, and coverage limits form the starting
  context; deeper source is read as needed. Neither a full repository dump nor an
  underspecified tiny prompt is the goal.
- [Structurizr's DSL/JSON separation](https://docs.structurizr.com/workspaces/file-types)
  distinguishes editable architecture source from compiled JSON. Archeion's small
  knowledge input and rich generated graph follow the same useful separation.

These sources support the engineering approach. They do not prove a particular
token saving or factual-accuracy improvement for Archeion. Markdown versus JSON
alone is not established here as the determining factor.

## Local audit

Per-part fields already use a strict Zod schema, and the format already limits
file length, part counts, descriptions, and flow steps. Duplicate declarations,
unknown references, missing contracts, and unsupported syntax have diagnostics.
However, top-level map/flow shapes were cast before use: misspelled sections could
disappear, malformed lists could crash, and an array could become numeric part
IDs. These are avoidable input failures, independent of the model's quality.
The implementation task strengthens those checks while preserving valid v1 data,
positioned entry diagnostics, and extensible ordinary Markdown metadata.

Further factual checks remain separate: a syntactically valid glob may match no
files; a reference to a real part does not prove an authored relationship; and a
purpose or reuse note still needs inspected code and review. Existing `topics`
are broker routing context, not a general capability taxonomy. Do not overload
them to improve a similarity score.

## Next increments

1. Strengthen deterministic semantic feedback: unmatched ownership globs, bad
   target references, and unsupported claims should be explainable without
   requesting another whole-platform summary. Preserve unknown states.
2. Export an authoring schema from its canonical Zod definitions if a structured
   authoring integration needs it. Do not duplicate the generated wire schema or
   maintain a second manually synchronized schema.
3. Add bounded context output for a selected responsibility or change. Include
   purpose, IDs, ownership, relevant rules/reuse, direct relationships, evidence,
   and gaps. Ask the existing coding agent for a small knowledge patch.
4. Benchmark the simpler workflow before claiming an efficiency gain. Optional
   model-assisted runs stay separate from deterministic tests and normal viewing.

## Evaluation cases

| Case | What to assess |
| --- | --- |
| Supported frontend call | Correct owner and target context; derive request records rather than authoring them. |
| Unsupported Java/client wrapper | Source-backed knowledge and explicit limitations, with no invented handler match. |
| Ambiguous endpoints | Preserve candidates and ambiguity rather than choosing one to complete the map. |
| Moved file | Update ownership while preserving responsibility identity and unrelated notes. |
| New responsibility | Reuse existing IDs/providers where appropriate; avoid mapping every implementation file. |
| Shared cross-repo part | One declaration and repository-relative contributions, without duplicate identities. |
| Typo, wrong shape, stale glob | Helpful diagnostics and a focused repair; do not rewrite expectations to silence them. |

Compare the current instructions with the small profile using the same source
cases and authoring model/settings. Record correct ownership, important missing
relationships, unsupported assertions, stable IDs, unrelated rewrites, human
corrections, repair attempts, and actual tokens when available. Structural checks
can be automated; purpose and rationale need human calibration. No paid authoring
benchmark was run in this review, so no percentage improvement is claimed.
