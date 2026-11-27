import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer } from "@react-three/postprocessing";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { HalfFloatType, type OrthographicCamera } from "three";
import { partVisuals, triage } from "../logic/emphasis";
import { computeFrames, type Frame, fitZoom, worldBox } from "../logic/frames";
import { type GraphIndex, scopeGraph, visibleIn } from "../logic/graphIndex";
import { scopeKey, scopePath, useStore } from "../store";
import { cameraControl } from "./control";
import { debugEnabled, easeFlight, frameDelta, motion, QUALITY_LEVELS, useQuality } from "./motion";
import { FONTS, Label } from "./Parts";
import { type SceneModel, ScopeLayer } from "./ScopeLayer";
import { THEMES } from "./theme";

// An open panel takes this much of the map's left side, so the fit frames what stays visible.
const PANEL_INSET = 320;
const ROOT_MARGIN = 1.1;
const SCOPE_MARGIN = 1.12;
const MIN_READABLE_SCALE = 0.5;
const FLIGHT_SECONDS = 0.72;

function useActiveFrames(index: GraphIndex | null, scope: string | null) {
  const layouts = useStore((s) => s.layouts);
  return useMemo(
    () => (index ? computeFrames(layouts, scopePath(index, scope), scopeKey) : []),
    [index, scope, layouts],
  );
}

function CameraRig() {
  const camera = useThree((s) => s.camera) as OrthographicCamera;
  const size = useThree((s) => s.size);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const index = useStore((s) => s.index);
  const scope = useStore((s) => s.scope);
  const frames = useActiveFrames(index, scope);
  const frame = frames.at(-1);
  const lower = useQuality((s) => s.lower);
  const panelOpen = useStore((s) => s.railOpen || s.left === "trails");

  const flight = useRef<{
    fromX: number;
    fromY: number;
    fromZoom: number;
    toX: number;
    toY: number;
    toZoom: number;
    t: number;
  } | null>(null);
  const placed = useRef(false);
  const appliedScope = useRef<string | null | undefined>(undefined);
  const baseZoom = useRef(1);
  const samples = useRef<number[]>([]);
  const skipSamples = useRef(0);

  const target = useMemo(() => {
    if (!frame) return null;
    const margin = frame.scope ? SCOPE_MARGIN : ROOT_MARGIN;
    // In the single-column layout the panel sits below the map and covers nothing.
    const inset = panelOpen && window.innerWidth > 900 ? PANEL_INSET : 0;
    const visible = { width: size.width - inset, height: size.height };
    // On a very narrow window the map is panned rather than shrunk past reading.
    const zoom = Math.max(fitZoom(frame.rect, visible, margin), MIN_READABLE_SCALE / frame.scale);
    return { rect: frame.rect, zoom, x: frame.rect.cx - inset / (2 * zoom) };
  }, [frame, size, panelOpen]);

  useEffect(() => {
    if (!target) return;
    const { rect, zoom, x } = target;
    appliedScope.current = frame?.scope;
    baseZoom.current = zoom;
    if (!placed.current || motion.reduced) {
      placed.current = true;
      flight.current = null;
      camera.position.set(x, rect.cy, 100);
      camera.zoom = zoom;
      camera.updateProjectionMatrix();
      // Picking reads this matrix, and on a slow device a click can beat the first frame.
      camera.updateMatrixWorld();
    } else {
      flight.current = {
        fromX: camera.position.x,
        fromY: camera.position.y,
        fromZoom: camera.zoom,
        toX: x,
        toY: rect.cy,
        toZoom: zoom,
        t: 0,
      };
      skipSamples.current = 2;
    }
    invalidate();
  }, [target, frame?.scope, camera, invalidate]);

  // Direct manipulation: drag to pan, wheel to zoom about the cursor.
  useEffect(() => {
    const element = gl.domElement;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let lastX = 0;
    let lastY = 0;
    const clampZoom = (zoom: number) =>
      Math.min(baseZoom.current * 6, Math.max(baseZoom.current * 0.5, zoom));
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      flight.current = null;
      const rect = element.getBoundingClientRect();
      const px = event.clientX - rect.left - rect.width / 2;
      const py = -(event.clientY - rect.top - rect.height / 2);
      const before = camera.zoom;
      const after = clampZoom(before * Math.exp(-event.deltaY * 0.0012));
      camera.position.x += px / before - px / after;
      camera.position.y += py / before - py / after;
      camera.zoom = after;
      camera.updateProjectionMatrix();
      invalidate();
    };
    const onDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      dragging = true;
      moved = false;
      startX = event.clientX;
      startY = event.clientY;
      lastX = event.clientX;
      lastY = event.clientY;
    };
    const onMove = (event: PointerEvent) => {
      if (!dragging || !(event.buttons & 1)) {
        dragging = false;
        return;
      }
      // A click often contains a little pointer jitter. Only a real drag interrupts a flight.
      if (!moved && Math.hypot(event.clientX - startX, event.clientY - startY) <= 4) return;
      moved = true;
      flight.current = null;
      camera.position.x -= (event.clientX - lastX) / camera.zoom;
      camera.position.y += (event.clientY - lastY) / camera.zoom;
      lastX = event.clientX;
      lastY = event.clientY;
      invalidate();
    };
    const onUp = () => {
      dragging = false;
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    element.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      element.removeEventListener("wheel", onWheel);
      element.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [gl, camera, invalidate]);

  useEffect(() => {
    cameraControl.zoomBy = (factor) => {
      flight.current = {
        fromX: camera.position.x,
        fromY: camera.position.y,
        fromZoom: camera.zoom,
        toX: camera.position.x,
        toY: camera.position.y,
        toZoom: Math.min(
          baseZoom.current * 6,
          Math.max(baseZoom.current * 0.5, camera.zoom * factor),
        ),
        t: motion.reduced ? 1 : 0.5,
      };
      invalidate();
    };
    cameraControl.fit = () => {
      if (!target) return;
      flight.current = {
        fromX: camera.position.x,
        fromY: camera.position.y,
        fromZoom: camera.zoom,
        toX: target.x,
        toY: target.rect.cy,
        toZoom: target.zoom,
        t: motion.reduced ? 1 : 0,
      };
      invalidate();
    };
    cameraControl.settle = () => {
      if (flight.current) flight.current.t = 1;
      invalidate();
    };
    // Also true between a scope decision and this rig applying it: the canvas commits after the DOM.
    cameraControl.moving = () =>
      flight.current !== null || appliedScope.current !== useStore.getState().scope;
  }, [camera, invalidate, target]);

  useEffect(() => {
    gl.info.autoReset = false;
  }, [gl]);

  useFrame((_state, delta) => {
    gl.info.reset();
    const active = flight.current;
    if (active) {
      active.t = Math.min(1, active.t + frameDelta(delta) / FLIGHT_SECONDS);
      const eased = easeFlight(active.t);
      camera.position.x = active.fromX + (active.toX - active.fromX) * eased;
      camera.position.y = active.fromY + (active.toY - active.fromY) * eased;
      camera.zoom = active.fromZoom * (active.toZoom / active.fromZoom) ** eased;
      camera.updateProjectionMatrix();
      if (active.t >= 1) flight.current = null;
      else invalidate();

      // Adaptive quality: measured only during real motion, where a frame loop is running.
      if (skipSamples.current > 0) skipSamples.current -= 1;
      else {
        samples.current.push(delta);
        if (samples.current.length >= 24) {
          const sorted = [...samples.current].sort((a, b) => a - b);
          if ((sorted[12] as number) > 0.024) lower();
          samples.current = [];
        }
      }
    }
    cameraControl.onViewport?.({
      x: camera.position.x - size.width / (2 * camera.zoom),
      y: camera.position.y + size.height / (2 * camera.zoom),
      w: size.width / camera.zoom,
      h: size.height / camera.zoom,
    });
    cameraControl.onZoom?.(camera.zoom / baseZoom.current);
    if (placed.current && !cameraControl.drawn) {
      cameraControl.drawn = true;
      // This callback runs before the frame renders; the next tick comes after it is on screen.
      requestAnimationFrame(() => cameraControl.onDrawn?.());
    }
  }, -1);

  return null;
}

function Scene() {
  const index = useStore((s) => s.index);
  const scope = useStore((s) => s.scope);
  const selection = useStore((s) => s.selection);
  const hovered = useStore((s) => s.hovered);
  const hoveredRepo = useStore((s) => s.hoveredRepo);
  const themeName = useStore((s) => s.theme);
  const layouts = useStore((s) => s.layouts);
  const frames = useActiveFrames(index, scope);

  // A closed scope stays mounted just long enough to fold back into its part.
  const [exiting, setExiting] = useState<Frame[]>([]);
  const previous = useRef<Frame[]>([]);
  useEffect(() => {
    const gone = previous.current.filter((f) => !frames.some((n) => n.scope === f.scope));
    previous.current = frames;
    if (gone.length === 0 || motion.reduced) return;
    setExiting((current) => [
      ...current.filter((f) => !gone.some((g) => g.scope === f.scope)),
      ...gone,
    ]);
    const timer = setTimeout(() => {
      setExiting((current) => current.filter((f) => !gone.some((g) => g.scope === f.scope)));
    }, 420);
    return () => clearTimeout(timer);
  }, [frames]);

  const model = useMemo<SceneModel | null>(() => {
    if (!index) return null;
    const selectedPart = selection?.type === "part" ? selection.id : null;
    const visible = (index.children.get(scope) ?? []).map((part) => part.id);
    return {
      index,
      visuals: partVisuals(index, { scope, selected: selectedPart, hovered, hoveredRepo }),
      marks: triage(index, visible).marks,
      selectedPart,
      hoveredPart: hovered ? (visibleIn(index, scope, hovered) ?? hovered) : null,
      hoveredRepo,
      selectedConnections: new Set(selection?.type === "edge" ? selection.connections : []),
      theme: THEMES[themeName],
    };
  }, [index, scope, selection, themeName, hovered, hoveredRepo]);

  const invalidate = useThree((s) => s.invalidate);
  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw whenever the model changes.
  useEffect(() => invalidate(), [model, invalidate]);

  if (!index || !model) return null;
  const depthOf = (frame: Frame) => frames.findIndex((f) => f.scope === frame.scope);
  return (
    <>
      <CameraRig />
      {frames.map((frame) => {
        const layout = layouts[scopeKey(frame.scope)];
        if (!layout) return null;
        // Each level waits for its own labels' fonts, so opening a scope never hides the map.
        return (
          <Suspense key={scopeKey(frame.scope)} fallback={null}>
            <ScopeLayer
              frame={frame}
              layout={layout}
              depth={depthOf(frame)}
              active={frame.scope === scope}
              exiting={false}
              model={model}
            />
          </Suspense>
        );
      })}
      {exiting.map((frame, i) => {
        const layout = layouts[scopeKey(frame.scope)];
        if (!layout) return null;
        return (
          <ScopeLayer
            key={scopeKey(frame.scope)}
            frame={frame}
            layout={layout}
            depth={frames.length + i}
            active={false}
            exiting
            model={model}
          />
        );
      })}
      {/* An opened scope can use fonts the platform map never drew, such as its title and stubs.
          Loading every map font up front keeps the first opened scope from waiting mid-flight. */}
      <Suspense fallback={null}>
        {Object.values(FONTS).map((font) => (
          <Label key={font} text=" " x={0} y={0} size={1} font={font} color="#000" order={0} />
        ))}
      </Suspense>
    </>
  );
}

function Effects() {
  const themeName = useStore((s) => s.theme);
  const level = useQuality((s) => s.level);
  if (themeName !== "dark" || !QUALITY_LEVELS[level]?.bloom) return null;
  return (
    <EffectComposer
      multisampling={0}
      frameBufferType={HalfFloatType}
      depthBuffer={false}
      stencilBuffer={false}
    >
      <Bloom
        mipmapBlur
        luminanceThreshold={1}
        luminanceSmoothing={0.1}
        intensity={0.18}
        radius={0.5}
      />
    </EffectComposer>
  );
}

function ThemeBackground() {
  const theme = THEMES[useStore((s) => s.theme)];
  const invalidate = useThree((s) => s.invalidate);
  // biome-ignore lint/correctness/useExhaustiveDependencies: redraw when the theme changes.
  useEffect(() => invalidate(), [theme, invalidate]);
  return <color attach="background" args={[theme.ground]} />;
}

function DebugBridge() {
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    cameraControl.screenOf = (id) => {
      const { index, scope, layouts } = useStore.getState();
      if (!index) return null;
      const frames = computeFrames(layouts, scopePath(index, scope), scopeKey);
      for (const frame of [...frames].reverse()) {
        const box = layouts[scopeKey(frame.scope)]?.nodes[id];
        if (!box) continue;
        const rect = worldBox(frame, box);
        const bounds = gl.domElement.getBoundingClientRect();
        return {
          x: bounds.left + bounds.width / 2 + (rect.cx - camera.position.x) * camera.zoom,
          y: bounds.top + bounds.height / 2 - (rect.cy - camera.position.y) * camera.zoom,
          w: rect.w * camera.zoom,
          h: rect.h * camera.zoom,
        };
      }
      return null;
    };
    if (!debugEnabled) return;
    (window as unknown as Record<string, unknown>).__archeion = {
      store: useStore,
      quality: useQuality,
      invalidate,
      stats: () => ({ calls: gl.info.render.calls, triangles: gl.info.render.triangles }),
      camera: () => ({ x: camera.position.x, y: camera.position.y, zoom: camera.zoom }),
      moving: () => cameraControl.moving(),
      /** Where a visible part is drawn, in page coordinates, for tests that click the canvas. */
      screenOf: cameraControl.screenOf,
      /** The opened scope's frame, in page coordinates. */
      frameOnScreen: () => {
        const { index, scope, layouts } = useStore.getState();
        if (!index) return null;
        const rect = computeFrames(layouts, scopePath(index, scope), scopeKey).at(-1)?.rect;
        if (!rect) return null;
        const bounds = gl.domElement.getBoundingClientRect();
        return {
          x: bounds.left + bounds.width / 2 + (rect.cx - camera.position.x) * camera.zoom,
          y: bounds.top + bounds.height / 2 - (rect.cy - camera.position.y) * camera.zoom,
          w: rect.w * camera.zoom,
          h: rect.h * camera.zoom,
        };
      },
      visibleCounts: () => {
        const { index, scope } = useStore.getState();
        if (!index) return null;
        const graph = scopeGraph(index, scope);
        return {
          nodes: graph.nodes.length,
          edges: graph.edges.length,
          totalParts: index.graph.parts.length,
        };
      },
      renderer: () => {
        const context = gl.getContext();
        const extension = context.getExtension("WEBGL_debug_renderer_info");
        return {
          webgl2: context instanceof WebGL2RenderingContext,
          vendor: extension ? context.getParameter(extension.UNMASKED_VENDOR_WEBGL) : null,
          renderer: extension ? context.getParameter(extension.UNMASKED_RENDERER_WEBGL) : null,
          pixelRatio: gl.getPixelRatio(),
        };
      },
    };
  }, [gl, invalidate, camera]);
  return null;
}

export function MapCanvas() {
  const level = useQuality((s) => s.level);
  const dpr = Math.min(window.devicePixelRatio || 1, QUALITY_LEVELS[level]?.dpr ?? 1);
  return (
    <Canvas
      orthographic
      flat
      frameloop="demand"
      dpr={dpr}
      camera={{ position: [0, 0, 100], near: 0.1, far: 1000, zoom: 1 }}
      gl={{
        antialias: false,
        alpha: false,
        depth: false,
        stencil: false,
        powerPreference: "high-performance",
      }}
      onPointerMissed={(event) => {
        if (event.type === "click") useStore.getState().select(null);
      }}
      aria-hidden="true"
    >
      <ThemeBackground />
      <Suspense fallback={null}>
        <Scene />
        <Effects />
      </Suspense>
      <DebugBridge />
    </Canvas>
  );
}
