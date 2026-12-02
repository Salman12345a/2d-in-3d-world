// Coastal light & palette presets for "The Three Fishermen" (crisp seaside day, warm village market, golden harbor finale).
import type { LightPreset, WorldLook } from "../tacoma/lights";

export type FisherLight = "day" | "morning" | "golden";

export const LIGHTS: Record<FisherLight, LightPreset> = {
  day: {
    az: 74, el: 48,
    lit: [1.58, 1.50, 1.33], shade: [0.30, 0.30, 0.38], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.20, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 28, fogFar: 280, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.56,
    bias: -0.00025, normalBias: 0.015,
  },
  morning: {
    az: 28, el: 22,
    lit: [1.56, 1.34, 1.02], shade: [0.28, 0.30, 0.42], lift: [0.05, 0.06, 0.13], lambert: 0.35, sideK: 0.84, term: 0.16,
    charTint: [1.0, 0.92, 0.84], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.21, sideTint: [0.88, 0.88, 0.98],
    blob: [0.65, 0.62, 0.72], actorShadow: true,
    top: "#4e7fc2", hor: "#ffe2b8", skyCurve: [0.04, 0.55, 0.85], fog: "#f5d7b0", fogNear: 36, fogFar: 320, sunDisc: "#ffe6b8",
    sunCol: "#ffda9e", sunI: 3.4, sky: "#f2dcc8", ground: "#9e8064", hemiI: 0.55,
    bias: -0.00035, normalBias: 0.02,
  },
  golden: {
    az: 12, el: 10,
    lit: [1.52, 0.82, 0.38], shade: [0.19, 0.19, 0.35], lift: [0.05, 0.07, 0.16], lambert: 0.35, sideK: 0.82, term: 0.10,
    charTint: [1.0, 0.84, 0.64], charShade: 0.88, charGrad: 0.10, bodyGrad: 0.24, sideTint: [0.85, 0.82, 0.96],
    blob: [0.75, 0.74, 0.90], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 50, fogFar: 360, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 4.8, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.52,
    bias: -0.00045, normalBias: 0.025,
  },
};

export const LOOK: Record<FisherLight, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  morning: {
    sky: { c: ["#ffe6bc", "#ffd2a2", "#e2b2a4", "#98a4cc", "#5d7cb8"], e: [0, 4, 10, 20, 42] },
    water: { near: "#2598b8", mid: "#2275ad", far: "#486b9e", crest: "#ffddb0", trough: "#124272", glint: "#fff2d0", shade: [0.48, 0.54, 0.74] },
    cloud: { lit: "#fff0d8", mid: "#efd0c0", shade: "#b8b4d8" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.09,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.10,
  },
};
