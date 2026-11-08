import { Component, type ReactNode, useEffect, useLayoutEffect, useState } from "react";
import { startArtifactLoading } from "./data/load";
import { layoutAllScopes } from "./layout/client";
import { activeTrace } from "./logic/requests";
import { search } from "./logic/search";
import { cameraControl } from "./scene/control";
import { MapCanvas } from "./scene/MapCanvas";
import { useStore } from "./store";
import { RadarPanel, SonarPanel, TracerPanel } from "./ui/EyePanels";
import { Inspector } from "./ui/Inspector";
import {
  HoverCard,
  MapControls,
  Minimap,
  PlacedNotice,
  RepoLegend,
  Scan,
  TracerCaption,
} from "./ui/MapOverlays";
import { Outline } from "./ui/Outline";
import { RequestFocus } from "./ui/Requests";
import { StatusBar } from "./ui/StatusBar";
import { Frame } from "./ui/shared";
import { EYES, TopBar } from "./ui/TopBar";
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
          The map could not be drawn on this device. Parts, evidence, and every eye stay available
          in the panels.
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
      const connectionsOpen =
        state.eye === "tracer" &&
        state.left === "eye" &&
        state.tracerMode === "requests" &&
        state.requestView === "connections";
      if (event.key === "Escape") {
        if (typing) target.blur();
        else if (state.playing) state.setPlaying(false);
        else if (connectionsOpen) state.setRequestView("architecture");
        else state.goUp();
        return;
      }
      if (typing || event.ctrlKey || event.metaKey || event.altKey) return;

      const trace = state.index ? activeTrace(state.index, state.flowId, state.requestId) : null;
      const eye = EYES[Number(event.key) - 1];
      if (eye) {
        state.setEye(eye.id);
      } else if (event.key === "/") {
        event.preventDefault();
        state.setEye("sonar");
        useStore.setState({ railOpen: true });
        requestAnimationFrame(() => document.getElementById("sonar-query")?.focus());
      } else if (event.key === " " && !target.matches("button, a, summary")) {
        // Space stops everything: playback pauses, and a camera move lands at once.
        event.preventDefault();
        cameraControl.settle();
        if (state.eye === "tracer" && trace) {
          if (state.playing) {
            state.setPlaying(false);
          } else {
            if (state.flowStep === null || state.flowStep >= trace.steps.length - 1)
              state.goToStep(0);
            state.setPlaying(true);
          }
        }
      } else if (event.key === "ArrowRight" && state.eye === "tracer" && trace) {
        state.setPlaying(false);
        state.goToStep((state.flowStep ?? -1) + 1);
      } else if (event.key === "ArrowLeft" && state.eye === "tracer" && trace) {
        state.setPlaying(false);
        if ((state.flowStep ?? 0) > 0) state.goToStep((state.flowStep ?? 0) - 1);
      } else if (!connectionsOpen && (event.key === "+" || event.key === "=")) {
        cameraControl.zoomBy(1.33);
      } else if (!connectionsOpen && event.key === "-") {
        cameraControl.zoomBy(0.75);
      } else if (!connectionsOpen && event.key === "0") {
        cameraControl.fit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function EyeRail() {
  const eye = useStore((state) => state.eye);
  const left = useStore((state) => state.left);
  if (left === "trails") return <TrailPanel />;
  if (eye === "tracer") return <TracerPanel />;
  if (eye === "radar") return <RadarPanel />;
  if (eye === "sonar") return <SonarPanel />;
  return null;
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
  const eye = useStore((state) => state.eye);
  const left = useStore((state) => state.left);
  const query = useStore((state) => state.query);
  const tracerMode = useStore((state) => state.tracerMode);
  const requestView = useStore((state) => state.requestView);

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.eye = eye;
  }, [theme, eye]);

  useEffect(() => startArtifactLoading(), []);
  useKeyboard();

  useEffect(() => {
    if (index) void layoutAllScopes(index);
  }, [index]);

  // A rebuild can change what a standing query finds.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs for a new graph, not per keystroke.
  useEffect(() => {
    if (!index) return;
    const { setSonar } = useStore.getState();
    if (query)
      setSonar(
        query,
        search(index, query).map((r) => r.part),
        false,
      );
  }, [index]);

  const scope = useStore((state) => state.scope);
  const railOpen = useStore((state) => state.railOpen);
  const mapTitle = (scope ? index?.parts.get(scope)?.name : null) ?? index?.graph.workspace.name;
  const requestInMap =
    eye === "tracer" &&
    left === "eye" &&
    tracerMode === "requests" &&
    requestView === "connections";
  const showDetails = Boolean((selection && !requestInMap) || workspaceOpen);
  // Every eye opens on the same map. A panel floats over it on request, so nothing ever moves.
  const eyePanel = left === "trails" || eye !== "atlas";
  // Requests live in their lanes, so Tracer's panel only ever lists flows.
  const lanesOwnRequests = eye === "tracer" && left === "eye" && tracerMode === "requests";
  const showRail = !lanesOwnRequests && (railOpen || left === "trails" || !webgl);

  if (loadError && !index) return <Blocking message={loadError} />;
  if (!index) {
    return (
      <div className={s.blocking} role="status">
        <span className={s.note}>Reading the generated graph…</span>
      </div>
    );
  }

  return (
    <div className={s.shell} data-eye={eye}>
      <TopBar onWorkspace={() => setWorkspaceOpen((open) => !open)} workspaceOpen={workspaceOpen} />
      <div className={s.main} data-rail={showRail} data-details={showDetails}>
        <main className={s.mapFrame} aria-label="Architecture map">
          <h1 className="visually-hidden">
            {requestInMap ? index.graph.workspace.name : mapTitle}
          </h1>
          <div className={s.mapColumn}>
            {webgl ? (
              <CanvasBoundary>
                <div
                  className={s.mapCanvas}
                  inert={requestInMap}
                  aria-hidden={requestInMap || undefined}
                >
                  <MapCanvas />
                </div>
                {!requestInMap ? (
                  <>
                    <Scan />
                    <Minimap />
                    <PlacedNotice />
                    <TracerCaption />
                    <HoverCard />
                    <RepoLegend />
                  </>
                ) : null}
              </CanvasBoundary>
            ) : (
              <div className={s.mapNotice}>
                This browser has no WebGL2, so the map cannot be drawn. Parts, evidence, and every
                eye stay available in the panels.
              </div>
            )}
            {requestInMap ? <RequestFocus /> : <MapControls />}
          </div>
        </main>
        {showRail ? (
          <aside
            className={`${s.rail} ${s.railOverlay}`}
            aria-label={left === "trails" ? "Saved investigations and parts" : `${eye} and parts`}
          >
            {eyePanel ? <EyeRail /> : null}
            {/* Radar and Sonar already list parts, so the outline would only repeat them. */}
            {left === "trails" || eye === "atlas" ? <Outline grow={!eyePanel} /> : null}
          </aside>
        ) : null}
        {showDetails ? (
          <aside className={`${s.rail} ${s.detailRail}`} aria-label="Details">
            {selection && !requestInMap ? <Inspector /> : <Workspace />}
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
