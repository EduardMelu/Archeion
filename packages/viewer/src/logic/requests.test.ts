import type { HttpRequest } from "@archeion/core/contracts";
import { describe, expect, it } from "vitest";
import { indexGraph } from "./graphIndex";
import { activeTrace, requestScope } from "./requests";
import { testGraph } from "./testGraph";
import { captureRequestViewpoint } from "./trails";

const request = (extra: Partial<HttpRequest> = {}): HttpRequest => ({
  id: "request-one",
  from: "page-a",
  method: "GET",
  path: "/api/settings",
  target: "api",
  resolution: "matched",
  reason: null,
  caller: { repo: "r", file: "src/page.ts", line: 4, kind: "code", detail: "GET /api/settings" },
  routes: [{ part: "handler", method: "GET", path: "/api/settings", evidence: [] }],
  connection: "page-a|calls|handler",
  ...extra,
});

describe("request exploration", () => {
  it("saves request context and related responsibilities without inventing a prepared flow", () => {
    const index = indexGraph(testGraph());
    const view = captureRequestViewpoint(index, request(), null, "Check the settings boundary");
    expect(view.flow).toBeNull();
    expect(view.flowStep).toBeNull();
    expect(view.selected).toBeNull();
    expect(view.note).toBe(
      "Check the settings boundary\n\nRequest context: GET /api/settings at r:src/page.ts:4. Saved as a map viewpoint; request selection is not restored.",
    );
    expect(view.targets).toEqual([
      { part: "page-a", fingerprint: "fp-page-a" },
      { part: "api", fingerprint: "fp-api" },
      { part: "handler", fingerprint: "fp-handler" },
    ]);
  });

  it("plays only the selected matched request with its own method and path", () => {
    const graph = testGraph({
      requests: [request(), request({ id: "second", path: "/api/other" })],
    });
    const flow = activeTrace(indexGraph(graph), null, "request-one");
    expect(flow?.steps).toEqual([
      {
        from: "page-a",
        to: "handler",
        verb: "calls",
        caption: "GET /api/settings",
        connection: "page-a|calls|handler",
        gap: null,
      },
    ]);
    expect(flow?.evidence).toEqual([graph.requests[0]?.caller]);
  });

  it("does not animate a target-only or ambiguous request as a verified endpoint", () => {
    for (const resolution of ["target-known", "ambiguous", "unresolved"] as const) {
      const index = indexGraph(testGraph({ requests: [request({ resolution })] }));
      expect(activeTrace(index, null, "request-one")).toBeNull();
    }
  });

  it("keeps prepared flow playback available", () => {
    const index = indexGraph(testGraph());
    expect(activeTrace(index, "f", null)?.id).toBe("f");
  });

  it("chooses a scope that shows the caller and every possible destination", () => {
    const index = indexGraph(testGraph());
    expect(requestScope(index, request())).toBeNull();
    expect(
      requestScope(
        index,
        request({
          from: "deep",
          routes: [{ part: "store-client", method: "GET", path: "/api/settings", evidence: [] }],
        }),
      ),
    ).toBe("api");
    expect(requestScope(index, request({ from: null, target: null, routes: [] }))).toBeNull();
  });
});
