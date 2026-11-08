// One drawn glyph per part kind, shared by the map scene and the DOM so a shape means one thing.
import type { Part } from "@archeion/core/contracts";

export type GlyphPoint = [number, number];
export type Glyph = GlyphPoint[][];

const arc = (cx: number, cy: number, rx: number, ry: number, from: number, to: number) => {
  const points: GlyphPoint[] = [];
  const steps = Math.max(4, Math.round(Math.abs(to - from) / 22.5));
  for (let i = 0; i <= steps; i++) {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    points.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  }
  return points;
};

const box = (x: number, y: number, w: number, h: number): GlyphPoint[] => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
  [x, y],
];

const tick = (angle: number): GlyphPoint[] => {
  const radians = (angle * Math.PI) / 180;
  return [
    [12 + 5 * Math.cos(radians), 12 + 5 * Math.sin(radians)],
    [12 + 9 * Math.cos(radians), 12 + 9 * Math.sin(radians)],
  ];
};

/** Polylines on a 24 by 24 grid, y pointing down. */
export const KIND_GLYPHS: Record<Part["kind"], Glyph> = {
  system: [box(3, 3, 18, 18), box(7, 7, 4, 4), box(13, 7, 4, 4), box(7, 13, 10, 4)],
  app: [
    box(3, 5, 18, 14),
    [
      [3, 9],
      [21, 9],
    ],
    [
      [6, 7],
      [8, 7],
    ],
  ],
  service: [
    [
      [12, 3],
      [20, 7.5],
      [20, 16.5],
      [12, 21],
      [4, 16.5],
      [4, 7.5],
      [12, 3],
    ],
  ],
  api: [
    [
      [8, 5],
      [3, 12],
      [8, 19],
    ],
    [
      [16, 5],
      [21, 12],
      [16, 19],
    ],
    [
      [14, 5],
      [10, 19],
    ],
  ],
  worker: [
    arc(12, 12, 5, 5, 0, 360),
    tick(0),
    tick(60),
    tick(120),
    tick(180),
    tick(240),
    tick(300),
  ],
  function: [
    [
      [6, 4],
      [10, 4],
      [18, 20],
    ],
    [
      [12, 9],
      [6, 20],
    ],
  ],
  module: [box(4, 4, 16, 16), box(9, 9, 6, 6)],
  capability: [
    [
      [12, 3],
      [21, 12],
      [12, 21],
      [3, 12],
      [12, 3],
    ],
    box(10, 10, 4, 4),
  ],
  library: [
    box(4, 4, 5, 16),
    box(10, 4, 5, 16),
    [
      [16, 5],
      [20, 6],
      [20, 20],
      [16, 20],
      [16, 5],
    ],
  ],
  database: [
    arc(12, 6, 8, 3, 0, 360),
    [
      [4, 6],
      [4, 18],
    ],
    [
      [20, 6],
      [20, 18],
    ],
    arc(12, 12, 8, 3, 0, 180),
    arc(12, 18, 8, 3, 0, 180),
  ],
  cache: [
    [
      [13, 2],
      [5, 14],
      [11, 14],
      [10, 22],
      [19, 9],
      [13, 9],
      [13, 2],
    ],
  ],
  queue: [
    box(3, 7, 4, 10),
    box(9, 7, 4, 10),
    box(15, 7, 3, 10),
    [
      [20, 9],
      [22, 12],
      [20, 15],
    ],
  ],
  storage: [
    box(3, 4, 18, 5),
    [
      [5, 9],
      [5, 20],
      [19, 20],
      [19, 9],
    ],
    [
      [10, 13],
      [14, 13],
    ],
  ],
  secrets: [
    box(5, 11, 14, 10),
    arc(12, 11, 4.5, 6, 180, 360),
    [
      [12, 15],
      [12, 18],
    ],
  ],
  external: [
    arc(12, 12, 9, 9, 0, 360),
    arc(12, 12, 4, 9, 0, 360),
    [
      [3, 12],
      [21, 12],
    ],
  ],
  agent: [
    [
      [12, 3],
      [14, 10],
      [21, 12],
      [14, 14],
      [12, 21],
      [10, 14],
      [3, 12],
      [10, 10],
      [12, 3],
    ],
  ],
  unknown: [
    arc(12, 8, 4.5, 4.5, 180, 420),
    [
      [14.25, 11.9],
      [12, 14],
      [12, 16],
    ],
    [
      [12, 19],
      [12, 20.5],
    ],
  ],
};
