import { Component, type ReactNode, useEffect, useLayoutEffect, useState } from "react";
import { startArtifactLoading } from "./data/load";
import { layoutAllScopes } from "./layout/client";
import { cameraControl } from "./scene/control";
import { MapCanvas } from "./scene/MapCanvas";
import { useStore } from "./store";
import { Inspector } from "./ui/Inspector";
import { HoverCard, MapControls, Minimap, PlacedNotice, RepoLegend, Scan } from "./ui/MapOverlays";
import { Outline } from "./ui/Outline";
import { StatusBar } from "./ui/StatusBar";
import { Frame } from "./ui/shared";
import { TopBar } from "./ui/TopBar";
import { TrailPanel } from "./ui/Trails";
import s from "./ui/ui.module.css";
import { Workspace } from "./ui/Workspace";

function hasWebGL2(): boolean {
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
}

class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (this.state.failed) {
      return (
        <div className={s.mapNotice}>
          The map could not be drawn on this device. You can still browse parts and evidence.
        </div>
      );
    }
    return this.props.children;
  }
}

function useKeyboard() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as HTMLElement;
      const typing = target.matches("input, textarea, select");
      const state = useStore.getState();
      if (event.key === "Escape") {
        if (typing) target.blur();
        else state.goUp();
        return;
      }
      if (typing || event.ctrlKey || event.metaKey || event.altKey) return;

      if (event.key === " " && !target.matches("button, a, summary")) {
        event.preventDefault();
        cameraControl.settle();
      } else if (event.key === "+" || event.key === "=") {
        cameraControl.zoomBy(1.33);
      } else if (event.key === "-") {
        cameraControl.zoomBy(0.75);
      } else if (event.key === "0") {
        cameraControl.fit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function Blocking({ message }: { message: string }) {
  return (
    <div className={s.blocking}>
      <div className={s.blockingFrame}>
        <Frame title="Archeion">
          <h1 className={s.blockingTitle}>No map to show yet</h1>
          <p className={s.body} role="alert">
            {message}
          </p>
        </Frame>
      </div>
    </div>
  );
}

export function App() {
  const [workspaceOpen, setWorkspaceOpen] = useState(false);
  const [webgl] = useState(hasWebGL2);
  const index = useStore((state) => state.index);
  const loadError = useStore((state) => state.loadError);
  const selection = useStore((state) => state.selection);
  const theme = useStore((state) => state.theme);
  const announcement = useStore((state) => state.announcement);
  const left = useStore((state) => state.left);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => startArtifactLoading(), []);
  useKeyboard();

  useEffect(() => {
    if (index) void layoutAllScopes(index);
  }, [index]);

  const scope = useStore((state) => state.scope);
  const railOpen = useStore((state) => state.railOpen);
  const mapTitle = (scope ? index?.parts.get(scope)?.name : null) ?? index?.graph.workspace.name;
  const showDetails = Boolean(selection || workspaceOpen);
  const showRail = railOpen || left === "trails" || !webgl;

  if (loadError && !index) return <Blocking message={loadError} />;
  if (!index) {
    return (
      <div className={s.blocking} role="status">
        <span className={s.note}>Reading the generated graph…</span>
      </div>
    );
  }

  return (
    <div className={s.shell}>
      <TopBar onWorkspace={() => setWorkspaceOpen((open) => !open)} workspaceOpen={workspaceOpen} />
      <div className={s.main} data-rail={showRail} data-details={showDetails}>
        <main className={s.mapFrame} aria-label="Architecture map">
          <h1 className="visually-hidden">{mapTitle}</h1>
          <div className={s.mapColumn}>
            {webgl ? (
              <CanvasBoundary>
                <div className={s.mapCanvas}>
                  <MapCanvas />
                </div>
                <Scan />
                <Minimap />
                <PlacedNotice />
                <HoverCard />
                <RepoLegend />
              </CanvasBoundary>
            ) : (
              <div className={s.mapNotice}>
                This browser has no WebGL2, so the map cannot be drawn. You can still browse parts
                and evidence.
              </div>
            )}
            <MapControls />
          </div>
        </main>
        {showRail ? (
          <aside
            className={`${s.rail} ${s.railOverlay}`}
            aria-label={left === "trails" ? "Saved investigations and parts" : "Map parts"}
          >
            {left === "trails" ? <TrailPanel /> : null}
            <Outline grow={left !== "trails"} />
          </aside>
        ) : null}
        {showDetails ? (
          <aside className={`${s.rail} ${s.detailRail}`} aria-label="Details">
            {selection ? <Inspector /> : <Workspace />}
          </aside>
        ) : null}
      </div>
      <StatusBar
        onIssues={() => {
          useStore.getState().select(null);
          setWorkspaceOpen(true);
        }}
      />
      <div className="visually-hidden" aria-live="polite">
        {announcement}
      </div>
    </div>
  );
}
