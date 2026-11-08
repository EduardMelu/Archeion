// Interaction decisions only. Camera, token, and material values stay in the scene's refs.
import type { BuildInfo, Eye, Graph, Trail } from "@archeion/core/contracts";
import { create } from "zustand";
import { type GraphIndex, indexGraph, pathTo } from "./logic/graphIndex";
import type { CachedLayout } from "./logic/layoutPolicy";
import { activeTrace, requestScope } from "./logic/requests";
import { hopView } from "./logic/tracer";

export type Selection =
  | { type: "part"; id: string }
  | { type: "edge"; key: string; connections: string[] }
  | { type: "removed"; id: string }
  | { type: "request"; id: string }
  | null;

export type Theme = "dark" | "light";
export type LeftPanel = "eye" | "trails";

function storedTheme(): Theme {
  try {
    return localStorage.getItem("archeion-theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

interface State {
  index: GraphIndex | null;
  digest: string | null;
  buildInfo: BuildInfo | null;
  loadError: string | null;
  layouts: Record<string, CachedLayout>;
  newlyPlaced: Record<string, string[]>;

  eye: Eye;
  scope: string | null;
  selection: Selection;
  theme: Theme;
  left: LeftPanel;
  railOpen: boolean;
  hovered: string | null;
  hoveredRepo: string | null;
  query: string;
  matches: string[];
  flowId: string | null;
  requestId: string | null;
  tracerMode: "requests" | "flows";
  requestView: "connections" | "architecture";
  traceRun: number;
  flowStep: number | null;
  playing: boolean;
  pingToken: number;
  activeTrail: Trail | null;
  announcement: string;

  setGraph: (graph: Graph, digest: string, info: BuildInfo) => void;
  setBuildInfo: (info: BuildInfo) => void;
  setLoadError: (message: string | null) => void;
  setLayout: (scopeKey: string, layout: CachedLayout, placed: string[]) => void;
  setEye: (eye: Eye) => void;
  setScope: (scope: string | null) => void;
  open: (id: string) => void;
  reveal: (id: string) => void;
  goUp: () => void;
  select: (selection: Selection) => void;
  setSonar: (query: string, matches: string[], ping: boolean) => void;
  setFlow: (flowId: string | null) => void;
  setRequest: (requestId: string) => void;
  setTracerMode: (mode: "requests" | "flows") => void;
  setRequestView: (view: "connections" | "architecture") => void;
  goToStep: (step: number) => void;
  setPlaying: (playing: boolean) => void;
  toggleTheme: () => void;
  setLeft: (left: LeftPanel) => void;
  toggleRail: () => void;
  setHovered: (id: string | null) => void;
  setHoveredRepo: (id: string | null) => void;
  setActiveTrail: (trail: Trail | null) => void;
  announce: (message: string) => void;
}

const nameOf = (index: GraphIndex | null, id: string | null) =>
  id ? (index?.parts.get(id)?.name ?? id) : (index?.graph.workspace.name ?? "workspace");

export const useStore = create<State>((set, get) => ({
  index: null,
  digest: null,
  buildInfo: null,
  loadError: null,
  layouts: {},
  newlyPlaced: {},

  eye: "atlas",
  scope: null,
  selection: null,
  theme: storedTheme(),
  left: "eye",
  railOpen: false,
  hovered: null,
  hoveredRepo: null,
  query: "",
  matches: [],
  flowId: null,
  requestId: null,
  tracerMode: "requests",
  requestView: "connections",
  traceRun: 0,
  flowStep: null,
  playing: false,
  pingToken: 0,
  activeTrail: null,
  announcement: "",

  setGraph: (graph, digest, buildInfo) =>
    set((state) => {
      const index = indexGraph(graph);
      // Preserve valid context across a rebuild: climb out of anything that no longer exists.
      let scope = state.scope;
      while (scope && !index.parts.has(scope))
        scope = state.index?.parts.get(scope)?.parent ?? null;
      const selection =
        state.selection?.type === "part" && !index.parts.has(state.selection.id)
          ? null
          : state.selection;
      const flowId =
        state.flowId && graph.flows.some((f) => f.id === state.flowId) ? state.flowId : null;
      const requestId =
        state.requestId && graph.requests.some((request) => request.id === state.requestId)
          ? state.requestId
          : null;
      const flow = activeTrace(index, flowId, requestId);
      const flowStep =
        state.flowStep !== null && flow?.steps[state.flowStep] ? state.flowStep : null;
      return {
        index,
        digest,
        buildInfo,
        loadError: null,
        scope,
        selection: selection?.type === "request" && selection.id !== requestId ? null : selection,
        flowId,
        requestId,
        flowStep,
        playing: flowStep !== null && state.playing,
      };
    }),
  setBuildInfo: (buildInfo) => set({ buildInfo }),
  setLoadError: (loadError) => set({ loadError }),
  setLayout: (scopeKey, layout, placed) =>
    set((state) => ({
      layouts: { ...state.layouts, [scopeKey]: layout },
      newlyPlaced: { ...state.newlyPlaced, [scopeKey]: placed },
    })),

  setEye: (eye) => {
    set({ eye, left: "eye", playing: false, announcement: `${eye} eye` });
  },
  setScope: (scope) => set({ scope, hovered: null }),
  open: (id) => {
    const { index } = get();
    const part = index?.parts.get(id);
    if (!part) return;
    set({
      hovered: null,
      scope: part.hasInside ? id : part.parent,
      selection: { type: "part", id },
      announcement: part.hasInside ? `Opened ${part.name}` : `Selected ${part.name}`,
    });
  },
  reveal: (id) => {
    const { index } = get();
    const part = index?.parts.get(id);
    if (!part) return;
    set({
      hovered: null,
      scope: part.parent,
      selection: { type: "part", id },
      announcement: `Selected ${part.name}`,
    });
  },
  goUp: () => {
    const { scope, index } = get();
    if (!scope) {
      get().select(null);
      return;
    }
    const parent = index?.parts.get(scope)?.parent ?? null;
    set({
      hovered: null,
      scope: parent,
      selection: { type: "part", id: scope },
      announcement: `Back to ${nameOf(index, parent)}`,
    });
  },
  select: (selection) =>
    set((state) =>
      selection === null && state.requestId
        ? { selection, requestId: null, flowStep: null, playing: false }
        : { selection },
    ),
  setSonar: (query, matches, ping) =>
    set((state) => ({ query, matches, pingToken: ping ? state.pingToken + 1 : state.pingToken })),
  setFlow: (flowId) =>
    set((state) => {
      if (!flowId) return { flowId: null, flowStep: null, playing: false };
      return {
        flowId,
        requestId: null,
        tracerMode: "flows",
        flowStep: null,
        playing: false,
        scope: state.scope,
        selection: null,
      };
    }),
  setTracerMode: (tracerMode) => {
    if (get().tracerMode === tracerMode) return;
    set({
      tracerMode,
      // Flows are chosen from the panel, so asking for them has to reveal it.
      railOpen: tracerMode === "flows" || get().railOpen,
      flowId: null,
      requestId: null,
      flowStep: null,
      playing: false,
      selection: null,
    });
  },
  setRequest: (requestId) => {
    const { index, traceRun } = get();
    const request = index?.graph.requests.find((item) => item.id === requestId);
    if (!index || !request) return;
    const flow = activeTrace(index, null, requestId);
    set({
      eye: "tracer",
      left: "eye",
      tracerMode: "requests",
      requestView: "connections",
      requestId,
      flowId: null,
      flowStep: flow ? 0 : null,
      playing: false,
      traceRun: traceRun + 1,
      scope: requestScope(index, request),
      selection: { type: "request", id: requestId },
      announcement: `${request.method} ${request.path}. ${request.resolution.replace("-", " ")}${request.reason ? `. ${request.reason}` : ""}`,
    });
  },
  goToStep: (step) => {
    const { index, flowId, requestId, traceRun } = get();
    const flow = index ? activeTrace(index, flowId, requestId) : null;
    const hop = flow?.steps[step];
    if (!index || !flow || !hop) return;
    const view = hopView(index, hop);
    set({
      flowStep: step,
      traceRun: traceRun + 1,
      scope: view.scope,
      // The inspector follows the hop, so the connection's evidence is always in view.
      selection: requestId
        ? { type: "request", id: requestId }
        : hop.connection
          ? { type: "edge", key: hop.connection, connections: [hop.connection] }
          : null,
      announcement: `Step ${step + 1} of ${flow.steps.length}: ${hop.caption}${hop.gap ? `. Gap: ${hop.gap}` : ""}`,
    });
  },
  setPlaying: (playing) => {
    const { index, flowId, requestId } = get();
    set({ playing: playing && Boolean(index && activeTrace(index, flowId, requestId)) });
  },
  setRequestView: (requestView) => set({ requestView }),
  toggleTheme: () => {
    const theme: Theme = get().theme === "dark" ? "light" : "dark";
    try {
      localStorage.setItem("archeion-theme", theme);
    } catch {
      // The choice simply lasts for this session.
    }
    set({ theme });
  },
  setLeft: (left) => set({ left }),
  toggleRail: () => set((state) => ({ railOpen: !state.railOpen })),
  setHovered: (hovered) => set({ hovered }),
  setHoveredRepo: (hoveredRepo) => set({ hoveredRepo }),
  setActiveTrail: (activeTrail) => set({ activeTrail }),
  announce: (announcement) => set({ announcement }),
}));

export const scopeKey = (scope: string | null) => scope ?? "(root)";

export function scopePath(index: GraphIndex, scope: string | null): (string | null)[] {
  return scope ? [null, ...pathTo(index, scope)] : [null];
}
