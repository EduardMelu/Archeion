# Extraction coverage

Status: implemented 2026-11-05. These are the only patterns the CLI claims to discover. Anything else is either reported under the viewer's "What was read" or reviewed knowledge has to carry it. Syntax evidence does not prove that code runs. Fixtures live in [`test/fixtures/platform`](../test/fixtures/platform), and [`packages/cli/test/platform.test.ts`](../packages/cli/test/platform.test.ts) asserts them.

## Supported

| Source | Pattern | Fact | Fixture |
| --- | --- | --- | --- |
| C# | `app.MapGet/Post/Put/Delete/Patch("/literal", ...)` | Route | `backend/.../Program.cs` |
| C# | `[Route("x")]` with `[HttpGet("y")]` and friends; `[controller]` token | Route | `backend/.../InvoicesController.cs` |
| C# | `GetAsync`, `PostAsJsonAsync`, and similar with a literal URL, on a receiver named like `http` or `client` | HTTP call | `backend/.../PaymentsClient.cs` |
| C# | `CreateSender("topic")`, `CreateProcessor("topic", ...)`, `CreateReceiver("topic", ...)` | Publish or consume | `backend/.../OrderEvents.cs` |
| TS, TSX | `fetch("/literal", { method: "POST" })`; a template string with no substitution | HTTP call | `shop-web/.../CheckoutPage.tsx` |
| TS, TSX | `axios.get/post/put/delete/patch("/literal")` | HTTP call | `shop-web/.../catalogApi.ts` |
| OpenAPI 2.0, 3.0, 3.1 | Operations in a part's `contract`, with local `$ref` only | Route | `backend/openapi/orders.yaml` |
| ARM JSON | Literal `type` and `name`; nested sub-resources attribute to their parent's identity | Resource | `backend/infra/main.json` |
| `appsettings*.json`, `local.settings.json` | Known Azure hostnames in values: Service Bus, SQL, Blob, Key Vault, Redis, Cosmos DB | Resource use | `backend/.../appsettings.json` |
| `package.json`, `.csproj` | Dependencies and `PackageReference` | Dependency | `shop-web/package.json` |

## How facts become connections

- **HTTP** needs target context as well as method and path: the caller's `httpTargets` must name the serving part. With no context, or with a known target but no matching route, the connection stays unknown and says why. Multiple distinct matching endpoints remain ambiguous; the builder does not select the first one.
- **Events** need one known broker: exactly one part must list the exact topic. None or several leaves the connection unknown.
- **Resources** merge only on an exact type and identifier. Similar names never merge. Two reviewed declarations of one identity are an error.
- A fact from a file no part's `code` covers is reported as unmapped, not attributed.

## Individual HTTP requests

The generated `endpoints` collection independently catalogs every supported route
signature, including routes with no matched caller. Each entry has a stable ID,
method/path, repository-qualified evidence, and an `owners` list. Empty or multiple
owners preserve unmapped or ambiguous ownership. Corroborating C#/OpenAPI evidence
for one owned signature is merged; unrelated unmapped routes stay separate.
These are source/contract signatures, not a count of deployed handlers or proof
of reachability. The viewer's serving lane can therefore show more endpoints than
there are outgoing requests. Old graphs without a catalog load with an empty list
and retain their available request candidates.

`graph.json` includes `requests` in addition to aggregated module connections.
Each supported call retains its method/path, caller file and line, reviewed target
context, matching route candidates, and paired route evidence. Several requests
between the same modules remain separate even when the map shows one connection.

| Request state | What the evidence establishes |
| --- | --- |
| `matched` | One endpoint candidate matches under the reviewed target. C# and OpenAPI evidence for the same part, method, and path corroborate one candidate. |
| `target-known` | The target part is known, but it has no supported discovered routes. Its endpoint remains unverified. |
| `ambiguous` | Several endpoint candidates match, or several equally deep parts own the caller. The builder does not invent a unique owner or destination. |
| `unresolved` | Target context is missing, no supported route matches, or the caller has no mapped owner. The source and reason remain inspectable. |

A route file covered by several equally deep parts contributes candidate ownership
for each, rather than silently selecting one. Unmapped callers remain visible as
requests with source evidence and no invented module connection. Old version-one
graphs without request records still load with an empty request list.

Request matching is static method/path evidence, not proof of runtime execution.
A backend module's resource dependencies do not establish which resources an
individual endpoint accesses. Dynamic calls and unsupported patterns remain in
coverage diagnostics rather than becoming fabricated request records.

## Reported as unsupported

Dynamic URLs and topic names, non-literal route paths (including controller prefixes and method attribute arguments), `MapGroup` prefixes, ARM template expressions, external OpenAPI references, deploy-time configuration values such as Key Vault references, and unsupported OpenAPI versions. Present non-literal route arguments are excluded instead of being treated as empty paths; argument-free HTTP attributes remain supported. Routes on known locally declared group receivers or inline group chains are excluded from matching instead of treating their local paths as complete endpoints. Group receivers obtained through other files or arbitrary control flow are not resolved.

## Not read at all

Bicep, Terraform, other languages, reflection, dependency injection, and arbitrary control flow. Reviewed knowledge can still describe what these do. Target-project builds never run.

## Parser assets

C#, TypeScript, and TSX grammars are vendored WASM files with recorded versions and checksums: see [`packages/core/grammars/README.md`](../packages/core/grammars/README.md). They load on `web-tree-sitter` 0.27.1 with no .NET runtime or native toolchain.
