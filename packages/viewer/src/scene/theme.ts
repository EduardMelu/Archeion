export interface SceneTheme {
  ground: string;
  plate: string;
  panel: string;
  line: string;
  lineMain: string;
  /** Cross-repository lines read stronger through width and brightness, never through colour. */
  lineStrong: string;
  text: string;
  textDim: string;
  accent: string;
  warn: string;
  fail: string;
  agent: string;
  glow: number;
  ghost: number;
  shadow: number;
}

export const THEMES: Record<"dark" | "light", SceneTheme> = {
  dark: {
    ground: "#08090b",
    plate: "#0c0e11",
    panel: "#14171c",
    line: "#3a3f47",
    lineMain: "#515862",
    lineStrong: "#7f8894",
    text: "#efece6",
    textDim: "#a9acb0",
    accent: "#9ac1f0",
    warn: "#ffcb47",
    fail: "#ff4438",
    agent: "#efece6",
    glow: 1.2,
    // How far surroundings recede behind a cutaway, and the strength of the part shadow.
    ghost: 0.1,
    shadow: 0.58,
  },
  light: {
    ground: "#eef0f2",
    plate: "#f7f8f9",
    panel: "#ffffff",
    line: "#a4acb6",
    lineMain: "#6b7581",
    lineStrong: "#3f4a56",
    text: "#14171c",
    textDim: "#4d5763",
    accent: "#1c5fa8",
    warn: "#8a5a00",
    fail: "#c2202c",
    agent: "#14171c",
    glow: 1,
    ghost: 0.4,
    shadow: 0.12,
  },
};
