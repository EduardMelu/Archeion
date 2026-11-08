import { describe, expect, it } from "vitest";
import { approach, easeFlight, easeTravel, frameDelta, revealOf } from "./motion";

describe("demand-rendered motion", () => {
  it("does not consume idle time as an animation frame", () => {
    expect(frameDelta(5)).toBe(0.05);
    expect(approach(0, 1, 5)).toBeLessThan(0.6);
    expect(frameDelta(1 / 60)).toBe(1 / 60);
    expect(frameDelta(-1)).toBe(0);
  });

  it("lands flights and pulses exactly on their target", () => {
    for (const ease of [easeFlight, easeTravel]) {
      expect(ease(0)).toBe(0);
      expect(ease(1)).toBe(1);
    }
    // A flight answers the click at once rather than easing in.
    expect(easeFlight(0.2)).toBeGreaterThan(0.5);
  });

  it("shows every part of an opened scope once its draw completes", () => {
    for (const row of [-0.2, 0, 0.5, 1, 1.4]) expect(revealOf(1, row)).toBe(1);
    expect(revealOf(0, 0)).toBe(0);
    // Rows appear from the top down.
    expect(revealOf(0.5, 0)).toBeGreaterThan(revealOf(0.5, 1));
  });
});
