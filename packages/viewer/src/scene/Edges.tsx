import { type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { memo, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import type { Point } from "../logic/layoutPolicy";
import { chamferRoute, ribbon, routeLength } from "../logic/route";
import { ribbonMaterial, setColor, stationMaterial } from "./materials";
import { approach, tokenState } from "./motion";
import type { SceneTheme } from "./theme";

export type EdgeTone = "quiet" | "dim" | "context" | "focus";

const CORNER = 8;
const STATION_RADIUS = 3.5;
const ARROW_LENGTH = 9;
const ARROW_HALF_WIDTH = 4.5;
const TONE_ALPHA: Record<EdgeTone, number> = { quiet: 1, context: 1, focus: 1, dim: 0.22 };

function ribbonGeometry(
  points: Point[],
  start: number,
  end: number,
  arrow = false,
): BufferGeometry {
  const data = ribbon(points, start, end);
  const geometry = new BufferGeometry();
  const tip = points.at(-1);
  const before = points.at(-2);
  if (!arrow || !tip || !before) {
    geometry.setAttribute("position", new BufferAttribute(data.positions, 3));
    geometry.setAttribute("aLine", new BufferAttribute(data.lineCoords, 2));
    geometry.setAttribute("aDistance", new BufferAttribute(data.distances, 1));
    geometry.setIndex(new BufferAttribute(data.indices, 1));
    return geometry;
  }
  // The arrowhead shares the ribbon's mesh and material, so it follows its colour and dimming and
  // adds no draw call. Centred coordinates keep it solid in the ribbon's shader.
  const length = Math.hypot(tip[0] - before[0], tip[1] - before[1]) || 1;
  const dx = (tip[0] - before[0]) / length;
  const dy = (tip[1] - before[1]) / length;
  const baseX = tip[0] - dx * ARROW_LENGTH;
  const baseY = tip[1] - dy * ARROW_LENGTH;
  const first = data.positions.length / 3;
  const positions = new Float32Array(data.positions.length + 9);
  positions.set(data.positions);
  positions.set(
    [
      baseX - dy * ARROW_HALF_WIDTH,
      baseY + dx * ARROW_HALF_WIDTH,
      0,
      baseX + dy * ARROW_HALF_WIDTH,
      baseY - dx * ARROW_HALF_WIDTH,
      0,
      tip[0],
      tip[1],
      0,
    ],
    data.positions.length,
  );
  const lineCoords = new Float32Array(data.lineCoords.length + 6);
  lineCoords.set(data.lineCoords);
  lineCoords.set([0, 1, 0, 1, 0, 1], data.lineCoords.length);
  const distances = new Float32Array(data.distances.length + 3);
  distances.set(data.distances);
  const indices = new Uint16Array(data.indices.length + 3);
  indices.set(data.indices);
  indices.set([first, first + 1, first + 2], data.indices.length);
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("aLine", new BufferAttribute(lineCoords, 2));
  geometry.setAttribute("aDistance", new BufferAttribute(distances, 1));
  geometry.setIndex(new BufferAttribute(indices, 1));
  return geometry;
}

/** Layout routes run in layout space, with y down; the scene's y points up. */
export const toWorld = (route: Point[]): Point[] => route.map(([x, y]): Point => [x, -y]);

export const EdgeRibbon = memo(function EdgeRibbon(props: {
  edgeKey: string;
  route: Point[];
  tone: EdgeTone;
  dashed: boolean;
  main: boolean;
  /** "passed" stays dyed; "current" follows the token. */
  dye: "none" | "passed" | "current";
  theme: SceneTheme;
  layer: { value: number };
  /** The scope's draw progress, shared by its lines, ports, and parts. */
  draw: { value: number };
  order: number;
  onSelect: ((key: string) => void) | null;
}) {
  const { route, tone, dye, theme, layer, draw, order, main, dashed, edgeKey, onSelect } = props;
  const invalidate = useThree((state) => state.invalidate);
  const material = useMemo(() => ribbonMaterial(layer, draw), [layer, draw]);
  const shape = useMemo(() => chamferRoute(toWorld(route), CORNER), [route]);
  const geometry = useMemo(() => ribbonGeometry(shape, main ? 4 : 3, 2, true), [shape, main]);
  const hit = useMemo(() => (onSelect ? ribbonGeometry(shape, 16, 16) : null), [shape, onSelect]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => hit?.dispose(), [hit]);

  const u = material.uniforms as Record<string, { value: number }>;
  const current = useRef({ alpha: TONE_ALPHA[tone], focus: tone === "focus" ? 1 : 0 });

  useLayoutEffect(() => {
    // At rest lines stay neutral. Cross-repository lines read stronger through width and brightness,
    // so colour stays free for what is focused, changed, or unknown.
    setColor(material, "uBase", main ? theme.lineStrong : theme.lineMain);
    setColor(material, "uFocusColor", theme.accent);
    (u.uGlow as { value: number }).value = theme.glow;
    (u.uDashed as { value: number }).value = dashed ? 1 : 0;
    (u.uLength as { value: number }).value = routeLength(shape);
    invalidate();
  }, [material, u, theme, dashed, main, shape, invalidate]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: tone and dye are wake-up triggers.
  useEffect(() => invalidate(), [tone, dye, invalidate]);

  useFrame((_state, delta) => {
    const c = current.current;
    const alpha = TONE_ALPHA[tone];
    const focus = tone === "focus" ? 1 : 0;
    c.alpha = approach(c.alpha, alpha, delta);
    c.focus = approach(c.focus, focus, delta);
    (u.uAlpha as { value: number }).value = c.alpha;
    (u.uFocus as { value: number }).value = c.focus;
    const carrying = dye === "current" && tokenState.edge === edgeKey;
    (u.uProgress as { value: number }).value =
      dye === "passed" ? 1.01 : carrying ? tokenState.progress : -0.01;
    (u.uPulse as { value: number }).value = carrying ? tokenState.pulse : 0;
    if (c.alpha !== alpha || c.focus !== focus) invalidate();
  });

  return (
    <>
      <mesh geometry={geometry} material={material} renderOrder={order} raycast={() => null} />
      {hit && onSelect ? (
        <mesh
          geometry={hit}
          visible={false}
          onClick={(event: ThreeEvent<MouseEvent>) => {
            if (event.delta > 4) return;
            event.stopPropagation();
            onSelect(edgeKey);
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        />
      ) : null}
    </>
  );
});

/** Where lines meet a part: one merged mesh per scope, so stations add a single draw call. */
export const Stations = memo(function Stations(props: {
  routes: Point[][];
  theme: SceneTheme;
  fill: string;
  dim: boolean;
  layer: { value: number };
  draw: { value: number };
  order: number;
}) {
  const { routes, theme, fill, dim, layer, draw, order } = props;
  const invalidate = useThree((state) => state.invalidate);
  const material = useMemo(() => stationMaterial(layer, draw), [layer, draw]);
  const geometry = useMemo(() => {
    const points = new Map<string, Point>();
    for (const route of routes) {
      const start = route[0];
      if (start) points.set(`${Math.round(start[0])}|${Math.round(start[1])}`, start);
    }
    const positions: number[] = [];
    const offsets: number[] = [];
    const indices: number[] = [];
    let count = 0;
    for (const [x, y] of points.values()) {
      for (const [dx, dy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const) {
        positions.push(x + dx * STATION_RADIUS, -y + dy * STATION_RADIUS, 0);
        offsets.push(dx, dy);
      }
      indices.push(count, count + 1, count + 2, count, count + 2, count + 3);
      count += 4;
    }
    const built = new BufferGeometry();
    built.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    built.setAttribute("aOffset", new BufferAttribute(new Float32Array(offsets), 2));
    built.setIndex(new BufferAttribute(new Uint32Array(indices), 1));
    return built;
  }, [routes]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);

  const u = material.uniforms as Record<string, { value: number }>;
  const alpha = useRef(dim ? 0.28 : 1);

  useLayoutEffect(() => {
    setColor(material, "uRing", theme.lineMain);
    setColor(material, "uFill", fill);
    invalidate();
  }, [material, theme, fill, invalidate]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: dim is a wake-up trigger.
  useEffect(() => invalidate(), [dim, invalidate]);

  useFrame((_state, delta) => {
    const target = dim ? 0.28 : 1;
    alpha.current = approach(alpha.current, target, delta);
    (u.uAlpha as { value: number }).value = alpha.current;
    if (alpha.current !== target) invalidate();
  });

  return <mesh geometry={geometry} material={material} renderOrder={order} raycast={() => null} />;
});
