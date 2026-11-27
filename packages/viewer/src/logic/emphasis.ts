import type { PartChange } from "@archeion/core/contracts";
import { type GraphIndex, pathTo, scopeGraph, visibleIn } from "./graphIndex";

export type Tone = "quiet" | "dim" | "context" | "focus";

export interface PartVisual {
  tone: Tone;
  /** Summary for results hidden inside a collapsed part. */
  badge: string | null;
  blip: "none" | "solid" | "hollow";
  tag: string | null;
  agent: boolean;
}

export interface EmphasisInput {
  scope: string | null;
  selected: string | null;
  hovered?: string | null;
  hoveredRepo?: string | null;
}

const quiet = (): PartVisual => ({
  tone: "quiet",
  badge: null,
  blip: "none",
  tag: null,
  agent: false,
});

export const changeTag = (change: PartChange) =>
  change.status === "added"
    ? "new"
    : change.status === "removed"
      ? "removed"
      : change.committed && change.local
        ? "changed + local"
        : change.local
          ? "local"
          : "changed";

export function partVisuals(index: GraphIndex, input: EmphasisInput): Map<string, PartVisual> {
  const visuals = new Map<string, PartVisual>();
  for (const id of index.parts.keys()) visuals.set(id, quiet());
  const at = (id: string) => visuals.get(id);
  const inside = new Map<string, number>();
  const removedParents = new Map(index.graph.comparison.removedParts.map((p) => [p.id, p.parent]));
  for (const change of index.changes.values()) {
    const chain = index.parts.has(change.part)
      ? pathTo(index, change.part).slice(0, -1)
      : pathTo(index, removedParents.get(change.part) ?? "");
    for (const ancestor of chain) inside.set(ancestor, (inside.get(ancestor) ?? 0) + 1);
    const visual = at(change.part);
    if (!visual) continue;
    visual.blip = change.committed ? "solid" : "hollow";
    visual.agent = change.agentTrailer !== null;
    visual.tag = changeTag(change);
  }
  for (const [id, count] of inside) {
    const visual = at(id);
    if (!visual) continue;
    visual.badge = `${count} changed`;
  }

  if (input.selected) {
    const visual = at(input.selected);
    if (visual) visual.tone = "focus";
  }

  // Hovering answers "what does this touch?" on the map itself. Neighbours are context, not impact.
  if (input.hovered && at(input.hovered)) {
    const shown = visibleIn(index, input.scope, input.hovered) ?? input.hovered;
    const neighbours = new Set<string>();
    for (const edge of scopeGraph(index, input.scope).edges) {
      if (edge.from === shown) neighbours.add(edge.to.replace(/^stub:(in|out):/, ""));
      if (edge.to === shown) neighbours.add(edge.from.replace(/^stub:(in|out):/, ""));
    }
    for (const [id, visual] of visuals) {
      visual.tone = id === shown ? "focus" : neighbours.has(id) ? "context" : "dim";
    }
  }

  // Which repository holds what is context, so it is asked for rather than coloured in at rest.
  if (input.hoveredRepo) {
    for (const [id, visual] of visuals) {
      visual.tone = index.parts.get(id)?.repos.includes(input.hoveredRepo) ? "focus" : "dim";
    }
  }
  return visuals;
}

export interface TriageMark {
  severity: "error" | "warning";
  count: number;
}

const MAX_LIT_MARKS = 3;

/** One problem, one mark; at most three lit per view, with the rest counted in a summary. */
export function triage(
  index: GraphIndex,
  visible: string[],
): { marks: Map<string, TriageMark>; hidden: number } {
  const totals = new Map<string, TriageMark>();
  const visibleSet = new Set(visible);
  for (const [part, diagnostics] of index.diagnostics) {
    const owner = pathTo(index, part).find((id) => visibleSet.has(id));
    if (!owner) continue;
    for (const diagnostic of diagnostics) {
      const mark = totals.get(owner);
      if (mark) {
        mark.count += 1;
        if (diagnostic.severity === "error") mark.severity = "error";
      } else {
        totals.set(owner, { severity: diagnostic.severity, count: 1 });
      }
    }
  }
  const ranked = [...totals.entries()].sort(
    ([aId, a], [bId, b]) =>
      Number(b.severity === "error") - Number(a.severity === "error") ||
      b.count - a.count ||
      (aId < bId ? -1 : 1),
  );
  return {
    marks: new Map(ranked.slice(0, MAX_LIT_MARKS)),
    hidden: Math.max(0, ranked.length - MAX_LIT_MARKS),
  };
}
