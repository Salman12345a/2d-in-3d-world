// Light presets for the Elisha Otis 1854 safety elevator short (reuses two-tone shader contract from ../tacoma/shade).
// "interior" = sunlit vaulted iron-and-glass Crystal Palace exhibition hall (bright skylight wash + cool-violet arches,
// warm sunlit floor pools, lifted shadow floor on Victorian characters). "day" & "golden" = 1880s -> skyline finale.
import type { LightPreset, WorldLook } from "../tacoma/lights";

export type OtisLight = "day" | "golden" | "interior";

export const LIGHTS: Record<OtisLight, LightPreset> = {
  interior: {
    az: 42, el: 58,
    lit: [1.56, 1.46, 1.28], shade: [0.42, 0.44, 0.56], lift: [0.05, 0.05, 0.10], lambert: 0.36, sideK: 0.85, term: 0.22,
    charTint: [1.0, 0.95, 0.90], charShade: 0.88, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.90, 0.90, 0.98],
    blob: [0.58, 0.56, 0.62], actorShadow: false,
    top: "#9ec8f2", hor: "#e6eef8", skyCurve: [0.0, 0.45, 0.55], fog: "#d8e3f2", fogNear: 28, fogFar: 180, sunDisc: "#000000",
    sunCol: "#fff2dc", sunI: 2.6, sky: "#e2eeff", ground: "#8c745c", hemiI: 0.62,
    bias: -0.0003, normalBias: 0.015,
  },
  day: {
    az: 72, el: 48,
    lit: [1.58, 1.50, 1.33], shade: [0.32, 0.31, 0.39], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.92], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.2, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 35, fogFar: 320, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.55,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 12, el: 10,
    lit: [1.52, 0.78, 0.34], shade: [0.18, 0.18, 0.34], lift: [0.04, 0.06, 0.16], lambert: 0.35, sideK: 0.82, term: 0.09,
    charTint: [1.0, 0.82, 0.62], charShade: 0.88, charGrad: 0.10, bodyGrad: 0.24, sideTint: [0.85, 0.80, 0.95],
    blob: [0.75, 0.74, 0.9], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 55, fogFar: 420, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 5.0, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.52,
    bias: -0.0005, normalBias: 0.025,
  },
};

export const LOOK: Record<OtisLight, WorldLook> = {
  interior: {
    sky: { c: ["#e8eff7", "#cde1f5", "#9ec6ee", "#78addf", "#558fd0"], e: [0, 6, 14, 24, 45] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0.03, 0.02, 0.0],
    sat: 1.08,
  },
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.1,
  },
};
