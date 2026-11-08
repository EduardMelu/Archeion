import type { Flow, HttpRequest } from "@archeion/core/contracts";
import { type GraphIndex, pathTo } from "./graphIndex";

/** A request is a single supported hop, not an inferred journey through its backend. */
export function activeTrace(
  index: GraphIndex,
  flowId: string | null,
  requestId: string | null,
): Flow | null {
  if (!requestId) return index.graph.flows.find((flow) => flow.id === flowId) ?? null;
  const request = index.graph.requests.find((item) => item.id === requestId);
  const route = request?.routes[0];
  if (
    request?.resolution !== "matched" ||
    !request.from ||
    !route ||
    request.routes.length !== 1 ||
    !request.connection ||
    !index.connections.has(request.connection)
  )
    return null;
  return {
    id: `request:${request.id}`,
    name: `${request.method} ${request.path}`,
    does: "A supported request and endpoint match; not observed traffic.",
    evidence: [request.caller, ...route.evidence],
    steps: [
      {
        from: request.from,
        to: route.part,
        verb: "calls",
        caption: `${request.method} ${request.path}`,
        connection: request.connection,
        gap: null,
      },
    ],
  };
}

/** Keep all established parts visible without choosing one ambiguous destination. */
export function requestScope(index: GraphIndex, request: HttpRequest): string | null {
  const destinations = request.routes.length
    ? request.routes.map((route) => route.part)
    : [request.target];
  const paths = [request.from, ...destinations]
    .filter((id): id is string => id !== null && index.parts.has(id))
    .map((id) => pathTo(index, id).slice(0, -1));
  const common = paths[0] ?? [];
  let scope: string | null = null;
  for (let at = 0; at < common.length && paths.every((path) => path[at] === common[at]); at++)
    scope = common[at] as string;
  return scope;
}
