import type { BuildInfo, HttpRequest } from "@archeion/core/contracts";
import { beforeEach, describe, expect, it } from "vitest";
import { testGraph } from "./logic/testGraph";
import { useStore } from "./store";

const info: BuildInfo = {
  version: 1,
  toolVersion: "test",
  builtAt: "2026-11-06T00:00:00Z",
  graphDigest: null,
  status: "ok",
  failure: null,
  watch: true,
  canRebuild: true,
};

const request: HttpRequest = {
  id: "request-one",
  from: "page-a",
  method: "GET",
  path: "/api/settings",
  target: "api",
  resolution: "matched",
  reason: null,
  caller: { repo: "r", file: "page.ts", line: 1, kind: "code", detail: "GET /api/settings" },
  routes: [{ part: "handler", method: "GET", path: "/settings", evidence: [] }],
  connection: "page-a|calls|handler",
};

beforeEach(() => useStore.setState(useStore.getInitialState(), true));

describe("request exploration decisions", () => {
  it("keeps a request when returning to architecture and reopens connections when chosen again", () => {
    const state = useStore.getState();
    state.setGraph(testGraph({ requests: [request] }), "first", info);
    state.setRequest(request.id);
    expect(useStore.getState().requestView).toBe("connections");
    state.setRequestView("architecture");
    expect(useStore.getState()).toMatchObject({
      requestId: request.id,
      requestView: "architecture",
    });
    state.setRequest(request.id);
    expect(useStore.getState().requestView).toBe("connections");
  });

  it("cannot start playback for an unverified endpoint", () => {
    const state = useStore.getState();
    state.setGraph(
      testGraph({ requests: [{ ...request, resolution: "target-known", routes: [] }] }),
      "first",
      info,
    );
    state.setRequest(request.id);
    state.setPlaying(true);
    expect(useStore.getState().playing).toBe(false);
  });

  it.each(["inspector", "overview"])("clears the request when leaving through %s", (exit) => {
    const state = useStore.getState();
    state.setGraph(testGraph({ requests: [request] }), "first", info);
    state.setRequest(request.id);
    state.setPlaying(true);
    if (exit === "inspector") state.select(null);
    else state.goUp();

    expect(useStore.getState()).toMatchObject({
      requestId: null,
      selection: null,
      flowStep: null,
      playing: false,
    });
  });

  it("stops playback when a rebuild can no longer verify the selected endpoint", () => {
    const state = useStore.getState();
    state.setGraph(testGraph({ requests: [request] }), "first", info);
    state.setRequest(request.id);
    state.setPlaying(true);
    expect(useStore.getState().playing).toBe(true);

    state.setGraph(
      testGraph({ requests: [{ ...request, resolution: "unresolved", routes: [] }] }),
      "second",
      info,
    );

    expect(useStore.getState()).toMatchObject({
      requestId: request.id,
      selection: { type: "request", id: request.id },
      flowStep: null,
      playing: false,
    });
  });
});
