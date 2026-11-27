// Interaction decisions only. Camera, token, and material values stay in the scene's refs.
import type { BuildInfo, Graph, Trail } from "@archeion/core/contracts";
import { create } from "zustand";
import { type GraphIndex, indexGraph, pathTo } from "./logic/graphIndex";
import type { CachedLayout } from "./logic/layoutPolicy";

export type Selection =
  | { type: "part"; id: string }
  | { type: "edge"; key: string; connections: string[] }
  | null;

export type Theme = "dark" | "light";
export type LeftPanel = "parts" | "trails";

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

  scope: string | null;
  selection: Selection;
  theme: Theme;
  left: LeftPanel;
  railOpen: boolean;
  hovered: string | null;
  hoveredRepo: string | null;
  activeTrail: Trail | null;
  announcement: string;

  setGraph: (graph: Graph, digest: string, info: BuildInfo) => void;
  setBuildInfo: (info: BuildInfo) => void;
  setLoadError: (message: string | null) => void;
  setLayout: (scopeKey: string, layout: CachedLayout, placed: string[]) => void;
  setScope: (scope: string | null) => void;
  open: (id: string) => void;
  reveal: (id: string) => void;
  goUp: () => void;
  select: (selection: Selection) => void;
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

  scope: null,
  selection: null,
  theme: storedTheme(),
  left: "parts",
  railOpen: false,
  hovered: null,
  hoveredRepo: null,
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
      return {
        index,
        digest,
        buildInfo,
        loadError: null,
        scope,
        selection,
      };
    }),
  setBuildInfo: (buildInfo) => set({ buildInfo }),
  setLoadError: (loadError) => set({ loadError }),
  setLayout: (scopeKey, layout, placed) =>
    set((state) => ({
      layouts: { ...state.layouts, [scopeKey]: layout },
      newlyPlaced: { ...state.newlyPlaced, [scopeKey]: placed },
    })),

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
  select: (selection) => set({ selection }),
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
