# Knowledge format

Status: established by the first implementation slices, 2026-11-05. The parser in [`packages/core/src/knowledge.ts`](../packages/core/src/knowledge.ts) is the authority; [`test/fixtures/platform`](../test/fixtures/platform) contains isolated authoring and extraction test inputs. The JSON contracts are exported to [`packages/core/schema`](../packages/core/schema).

## Layout

```text
.archeion/
  system.md            this repository's top-level parts and links
  parts/<anything>.md  the inside of a part
  trails/<id>.md       reviewed investigations, written by `archeion import-trail`
  workspace.yaml       optional: other repositories to combine
  .generated/          artifacts, never committed
```

## Part identity

A part's id is explicit and unique across the workspace. It is independent of its name, its parent, and which repository declares it, so a logical system can hold parts from several repositories. Exactly one map block declares an id; a second declaration is the `duplicate-part` error.

## Start with a small authoring profile

For a code-owned responsibility, start with its stable ID, kind, one-line purpose,
and actual file ownership. This example is illustrative; inspect the files before
using its assertions in a repository:

````markdown
```archeion
parts:
  invoice-export:
    kind: module
    does: Creates invoice exports
    code: ["src/invoices/export/**"]
```
````

The name defaults from the ID; the parent defaults from the part file containing
the declaration. For a module, use `does` for the responsibility, `interface` for
the few entry points and obligations a caller needs, and `rules` for important
logic, invariants, or failure behaviour. These notes describe reviewed code.
A file or class does not automatically need its own mapped part.
Resources and shared responsibilities may have no local code glob.

Authors describe intent and ownership. The CLI builds the full graph, including
supported dependencies, requests, endpoint candidates, source locations,
fingerprints, coverage, and comparison metadata. Never author `.generated/graph.json`
or use the generated graph schema as the model's writing assignment.

Keep source-backed architectural `links` where extraction cannot establish the
relationship. Current extraction does not produce a general import or function
call graph; unsupported Java and shared client wrappers still need inspected
knowledge. Omitting every authored link would lose important architecture.
`topics` supplies broker routing context; do not use it as generic capability tags.

For updates, load the affected knowledge, its existing IDs and neighbours, changed
files, relevant reuse guidance, and extraction coverage. Request a small patch,
preserving IDs and unrelated notes. In the handoff, identify the inspected files
or symbols behind new assertions and explain remaining gaps. A valid document is
not proof that its architectural claims are correct.

## Full map-block reference

A fenced `archeion` block holds YAML:

````markdown
```archeion
parts:
  orders-service:
    kind: service          # required; see the contract for the list
    name: Orders service   # default: the id in title case
    draft: true            # optional; marks a source-derived starter part
    does: One line, at most 100 characters
    tech: ASP.NET Core
    parent: commerce       # default: the part this file describes, else top level
    code: ["src/Backend/**"]          # repo-relative globs; the deepest match owns a file
    contract: openapi/orders.yaml      # OpenAPI document this part serves
    httpTargets: { "/api": backend }   # URL prefix to the part that serves it
    topics: [order-submitted]          # topics a broker is known to carry
    resource: { type: Microsoft.ServiceBus/namespaces, identifier: acme-bus }
    interface: ["Optional list of source-backed entry points and caller obligations."]
    reuse: ["When to use this rather than building another."]
    rules: ["A constraint worth knowing."]
contributes:               # evidence for a part another repository declares
  documents-store:
    code: ["src/Docs/**"]
    reuse: ["A note from this repository."]
links:
  - orders-service calls payment-gateway via POST /charges
```
````

A part with `draft: true` displays as extracted in Atlas. The initializer uses
this flag on its proposed source groupings. Review each part against the code,
then remove the flag when the declaration describes a responsibility you have
verified. Declarations without the flag retain their reviewed provenance.

Link grammar: `<from> <verb> <to> [via <detail>]`, where the verb is `calls`, `reads`, `writes`, `publishes`, `consumes`, or `uses`. A reference to an id no repository declares becomes a visible unknown stub and an `unresolved-ref` warning. It is never dropped.

`httpTargets` supplies reviewed serving context for supported calls; it does not
assert that every URL has a matching endpoint. The generated graph preserves
individual requests separately from aggregate module connections, including the
caller, route candidates, paired evidence, and resolution. See
[extraction coverage](EXTRACTION-COVERAGE.md) for
matching rules and unsupported clients or languages.

## Part files

The frontmatter `id` names the part described, and parts in the file nest under it unless they name another parent. The first paragraph describes the part. `## Rules` and `## Reuse` bullet lists add to the declaration, even when that declaration lives in another repository.

## Workspace

```yaml
archeion: 1
id: acme
name: Acme platform
repos:
  - id: shop-web
    path: shop-web
    defaultBranch: main   # optional; otherwise origin/HEAD, then a local inference
    base: some-ref        # optional fixed comparison baseline
```

Markdown beside `workspace.yaml` is read too, for knowledge no single repository owns, such as a resource defined elsewhere. With no `workspace.yaml`, the directory is a one-repository workspace named by its `system.md`.

## Budgets

Enforced by `archeion check` as errors: 150 lines per knowledge file, 12 parts per map block, 100 characters for `does`, and no hidden or bidirectional Unicode.

These are limits, not authoring targets. Leave unnecessary optional fields absent.

## Secrets

Knowledge records resource references and relationships. Configuration scanning takes only known Azure hostnames from values and never copies anything else, so a connection string's credentials cannot reach the graph. Do not write secrets into knowledge files.
