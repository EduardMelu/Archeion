// Shared motion rules: exponential approach for state changes, nothing runs at rest.
import { create } from "zustand";

const query =
  typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;

export const motion = {
  get reduced() {
    return query?.matches ?? false;
  },
};

// A demand-rendered canvas can wake after seconds at rest. That idle time is not animation time.
export const frameDelta = (delta: number): number => Math.min(Math.max(delta, 0), 0.05);

/** Moves `current` toward `target`; returns the new value, snapping once visually done. */
export function approach(current: number, target: number, delta: number, rate = 14): number {
  if (motion.reduced || Math.abs(target - current) < 0.002) return target;
  return target + (current - target) * Math.exp(-rate * frameDelta(delta));
}

/** Flights leave at once and settle onto their target: a confident arrival, never a slow start. */
export const easeFlight = (t: number) => 1 - (1 - t) ** 4;

/** A pulse holds a steady pace through the middle of a line. */
export const easeTravel = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** Opening a scope draws it inside the camera's flight: outline, then lines, then parts. */
export const DRAW_SECONDS = 0.62;

/**
 * How far one part has appeared, from its scope's draw progress and its row (0 top, 1 bottom).
 * Every row has fully appeared by the time the draw completes.
 */
export function revealOf(draw: number, row: number): number {
  const start = 0.15 + Math.min(1, Math.max(0, row)) * 0.45;
  return Math.min(1, Math.max(0, (draw - start) / 0.4));
}

/** Shared between the flow runner and the line it is dyeing. `pulse` is the light trailing it. */
export const tokenState = { edge: null as string | null, progress: 0, visible: false, pulse: 0 };

/** The part a hop just reached. Each part compares `seq` with what it saw, to ring once. */
export const arrival = { node: null as string | null, seq: 0 };

/** Adaptive quality: resolution and effects give way before legibility or responsiveness. */
export const QUALITY_LEVELS = [
  { dpr: 1, bloom: false },
  { dpr: 1, bloom: true },
  { dpr: 1.5, bloom: true },
  { dpr: 2, bloom: true },
] as const;

const params = typeof location === "undefined" ? null : new URLSearchParams(location.search);
const forced = params?.get("quality");

interface QualityState {
  level: number;
  locked: boolean;
  lower: () => void;
}

export const useQuality = create<QualityState>((set, get) => ({
  level: forced !== null && forced !== undefined ? Number(forced) : QUALITY_LEVELS.length - 1,
  locked: forced !== null && forced !== undefined,
  lower: () => {
    const { level, locked } = get();
    if (!locked && level > 0) set({ level: level - 1 });
  },
}));

export const debugEnabled = params?.has("debug") ?? false;
