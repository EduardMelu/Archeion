import { type CSSProperties, useEffect, useRef, useState } from "react";
import { rearrange } from "../layout/client";
import { changeTag } from "../logic/emphasis";
import { visibleIn } from "../logic/graphIndex";
import { cameraControl } from "../scene/control";
import { scopeKey, useStore } from "../store";
import { Fit, KindIcon, Minus, Plus } from "./icons";
import s from "./ui.module.css";

/** One sweep when the map first appears, then stillness. */
export function Scan() {
  const [drawn, setDrawn] = useState(cameraControl.drawn);
  useEffect(() => {
    if (drawn) return;
    cameraControl.onDrawn = () => setDrawn(true);
    return () => {
      cameraControl.onDrawn = null;
    };
  }, [drawn]);
  return drawn ? <div className={s.scan} aria-hidden="true" /> : null;
}

export function MapControls() {
  const scope = useStore((state) => state.scope);
  const readout = useRef<HTMLSpanElement>(null);
  // Written straight to the DOM from the frame loop, and only when the rounded value changes.
  useEffect(() => {
    let shown = "";
    cameraControl.onZoom = (ratio) => {
      const text = `${Math.round(ratio * 100)}%`;
      if (text === shown || !readout.current) return;
      readout.current.textContent = text;
      shown = text;
    };
    return () => {
      cameraControl.onZoom = null;
    };
  }, []);
  const railOpen = useStore((state) => state.railOpen);
  const { goUp, toggleRail } = useStore.getState();
  return (
    <>
      <div className={s.mapToolsLeft}>
        <button type="button" className={s.button} aria-pressed={railOpen} onClick={toggleRail}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
          >
            <path d="M2 3.5h12M5 8h9M5 12.5h9" />
          </svg>
          Parts
        </button>
        {scope ? (
          <button type="button" className={s.button} onClick={goUp} title="Back one level (Escape)">
            <svg
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              aria-hidden="true"
            >
              <path d="m7 3-5 5 5 5M2 8h12" />
            </svg>
            Back
          </button>
        ) : null}
      </div>
      <div className={s.mapToolsRight}>
        <span ref={readout} className={s.zoomReadout} title="Zoom, where 100% fits the view">
          100%
        </span>
        <button
          type="button"
          className={s.iconButton}
          aria-label="Zoom out"
          title="Zoom out (-)"
          onClick={() => cameraControl.zoomBy(0.75)}
        >
          <Minus />
        </button>
        <button
          type="button"
          className={s.iconButton}
          aria-label="Zoom in"
          title="Zoom in (+)"
          onClick={() => cameraControl.zoomBy(1.33)}
        >
          <Plus />
        </button>
        <button
          type="button"
          className={s.iconButton}
          aria-label="Fit the view"
          title="Fit the view (0)"
          onClick={() => cameraControl.fit()}
        >
          <Fit />
        </button>
      </div>
    </>
  );
}

/** Words on demand: a part's purpose appears beside it, only while it is being looked at. */
export function HoverCard() {
  const index = useStore((state) => state.index);
  const scope = useStore((state) => state.scope);
  const hovered = useStore((state) => state.hovered);
  const part = hovered ? index?.parts.get(hovered) : null;
  if (!index || !part) return null;
  const change = index.changes.get(part.id);
  const issues = index.diagnostics.get(part.id)?.length ?? 0;
  const facts = [
    ...part.repos,
    part.tech,
    part.owner,
    change ? changeTag(change) : null,
    issues > 0 ? `${issues} ${issues === 1 ? "issue" : "issues"}` : null,
  ].filter(Boolean);
  const at = cameraControl.screenOf(visibleIn(index, scope, part.id) ?? part.id);
  const placement: CSSProperties = at
    ? {
        left: Math.max(8, Math.min(at.x - at.w / 2, window.innerWidth - 500)),
        ...(at.y + at.h / 2 + 120 > window.innerHeight
          ? { bottom: window.innerHeight - at.y + at.h / 2 + 12 }
          : { top: at.y + at.h / 2 + 12 }),
      }
    : { left: "50%", bottom: 48, transform: "translateX(-50%)" };
  return (
    <div className={s.hoverCard} style={placement} aria-hidden="true">
      <KindIcon kind={part.kind} size={20} />
      <div>
        <strong>{part.name}</strong>
        {part.does ? <p>{part.does}</p> : null}
        {facts.length > 0 ? <small>{facts.join(" · ")}</small> : null}
      </div>
    </div>
  );
}

/** Which repository holds what is context: ask, and only its parts stay lit. Click to keep it. */
export function RepoLegend() {
  const index = useStore((state) => state.index);
  const { setHoveredRepo } = useStore.getState();
  const [pinned, setPinned] = useState<string | null>(null);
  if (!index) return null;
  const repos = index.graph.repos.filter((repo) =>
    index.graph.comparison.repos.some((row) => row.repo === repo.id),
  );
  if (repos.length < 2) return null;
  return (
    <div className={s.repoLegend} role="group" aria-label="Repositories">
      <span aria-hidden="true">Repositories</span>
      {repos.map((repo) => (
        <button
          key={repo.id}
          type="button"
          aria-pressed={pinned === repo.id}
          onClick={() => {
            const next = pinned === repo.id ? null : repo.id;
            setPinned(next);
            setHoveredRepo(next);
          }}
          onPointerEnter={() => setHoveredRepo(repo.id)}
          onPointerLeave={() => setHoveredRepo(pinned)}
          onFocus={() => setHoveredRepo(repo.id)}
          onBlur={() => setHoveredRepo(pinned)}
        >
          {repo.name}
        </button>
      ))}
    </div>
  );
}

/** Overview plus detail. The viewport rectangle is written directly, never through React state. */
export function Minimap() {
  const index = useStore((state) => state.index);
  const layout = useStore((state) => state.layouts[scopeKey(null)]);
  const scope = useStore((state) => state.scope);
  const { open } = useStore.getState();
  const viewport = useRef<SVGRectElement>(null);

  useEffect(() => {
    cameraControl.onViewport = (rect) => {
      const element = viewport.current;
      if (!element) return;
      element.setAttribute("x", String(rect.x));
      element.setAttribute("y", String(-rect.y));
      element.setAttribute("width", String(rect.w));
      element.setAttribute("height", String(rect.h));
      // Earns its space only once part of the map is out of view.
      const map = useStore.getState().layouts[scopeKey(null)];
      const whole =
        map &&
        rect.x <= 0 &&
        -rect.y <= 0 &&
        rect.x + rect.w >= map.width &&
        -rect.y + rect.h >= map.height;
      element.closest("div")?.toggleAttribute("hidden", Boolean(whole));
    };
    return () => {
      cameraControl.onViewport = null;
    };
  }, []);

  if (!index || !layout) return null;
  const pad = 40;
  const current = scope ? index.parts.get(scope) : null;
  let rootOfScope = current?.id ?? null;
  while (rootOfScope && index.parts.get(rootOfScope)?.parent)
    rootOfScope = index.parts.get(rootOfScope)?.parent ?? null;

  return (
    <div className={s.minimap} aria-hidden="true">
      <svg
        viewBox={`${-pad} ${-pad} ${layout.width + pad * 2} ${layout.height + pad * 2}`}
        role="presentation"
      >
        <defs>
          <clipPath id="minimap-clip">
            <rect
              x={-pad}
              y={-pad}
              width={layout.width + pad * 2}
              height={layout.height + pad * 2}
            />
          </clipPath>
        </defs>
        {Object.entries(layout.nodes).map(([id, box]) => (
          // biome-ignore lint/a11y/noStaticElementInteractions: a pointer shortcut; the outline is the accessible route.
          <rect
            key={id}
            x={box.x}
            y={box.y}
            width={box.w}
            height={box.h}
            fill={id === rootOfScope ? "var(--accent)" : "var(--line-main)"}
            onClick={() => open(id)}
          />
        ))}
        <g clipPath="url(#minimap-clip)">
          <rect
            ref={viewport}
            fill="none"
            stroke="var(--text-dim)"
            strokeWidth={layout.width / 168}
            pointerEvents="none"
          />
        </g>
      </svg>
    </div>
  );
}

export function PlacedNotice() {
  const index = useStore((state) => state.index);
  const scope = useStore((state) => state.scope);
  const placed = useStore((state) => state.newlyPlaced[scopeKey(scope)]);
  if (!index || !placed || placed.length === 0) return null;
  return (
    <div className={s.placed} role="status">
      <span>{placed.length === 1 ? "1 new part placed" : `${placed.length} new parts placed`}</span>
      <button type="button" className={s.button} onClick={() => void rearrange(index, scope)}>
        Rearrange
      </button>
    </div>
  );
}
