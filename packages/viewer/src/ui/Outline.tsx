// The map's non-visual counterpart: every part is reachable as a real, focusable button, with the
// same summaries the canvas draws. It is also how a keyboard moves through the architecture.
import { useMemo } from "react";
import { type PartVisual, partVisuals } from "../logic/emphasis";
import type { GraphIndex } from "../logic/graphIndex";
import { pathTo } from "../logic/graphIndex";
import { useStore } from "../store";
import { KindIcon, Minus, Plus } from "./icons";
import { Frame } from "./shared";
import s from "./ui.module.css";

function Branch(props: {
  index: GraphIndex;
  parent: string | null;
  open: Set<string>;
  selected: string | null;
  visuals: Map<string, PartVisual>;
}) {
  const { index, parent, open, selected, visuals } = props;
  const { open: openPart, setHovered } = useStore.getState();
  const parts = index.children.get(parent) ?? [];
  return (
    <ul>
      {parts.map((part) => {
        const resource =
          part.resource !== null ||
          ["database", "cache", "queue", "storage", "secrets", "external"].includes(part.kind);
        const visual = visuals.get(part.id);
        const note = visual?.badge ?? visual?.tag ?? (part.kind === "unknown" ? "unknown" : null);
        return (
          <li key={part.id}>
            <button
              type="button"
              className={s.treeRow}
              data-resource={resource}
              aria-label={part.name}
              aria-current={selected === part.id ? "true" : undefined}
              aria-expanded={part.hasInside ? open.has(part.id) : undefined}
              onClick={() => openPart(part.id)}
              onPointerEnter={() => setHovered(part.id)}
              onPointerLeave={() => setHovered(null)}
            >
              <span className={s.partIdentity}>
                <KindIcon kind={part.kind} />
                <span>{part.name}</span>
              </span>
              {note ? (
                <span className={`${s.mono} ${s.dim}`}>{note}</span>
              ) : part.hasInside ? (
                <span className={`${s.dim} ${s.treeMark}`} aria-hidden="true">
                  {open.has(part.id) ? <Minus /> : <Plus />}
                </span>
              ) : null}
            </button>
            {open.has(part.id) ? <Branch {...props} parent={part.id} /> : null}
          </li>
        );
      })}
    </ul>
  );
}

export function Outline({ grow }: { grow: boolean }) {
  const index = useStore((state) => state.index);
  const scope = useStore((state) => state.scope);
  const selection = useStore((state) => state.selection);
  const selected = selection?.type === "part" ? selection.id : null;

  const visuals = useMemo(() => {
    if (!index) return new Map<string, PartVisual>();
    return partVisuals(index, { scope, selected });
  }, [index, scope, selected]);

  const open = useMemo(() => new Set(index && scope ? pathTo(index, scope) : []), [index, scope]);
  if (!index) return null;
  return (
    <Frame title="Parts" grow={grow} secondary={!grow} label="Parts in this architecture" hideTitle>
      <nav className={s.tree} aria-label="Parts">
        <Branch index={index} parent={null} open={open} selected={selected} visuals={visuals} />
      </nav>
    </Frame>
  );
}
