// Light & world-look presets for "The Engineer Who Froze the Ground" (reusing two-tone contract from ../tacoma/shade).
import type { LightPreset, WorldLook } from "../tacoma/lights";

export type FreezeLight = "day" | "golden" | "tunnel" | "underground";

export const LIGHTS: Record<FreezeLight, LightPreset> = {
  day: {
    az: 72, el: 48,
    lit: [1.56, 1.48, 1.32], shade: [0.32, 0.31, 0.39], lift: [0.05, 0.06, 0.11], lambert: 0.35, sideK: 0.84, term: 0.2,
    charTint: [1.0, 0.94, 0.91], charShade: 0.86, charGrad: 0.07, bodyGrad: 0.20, sideTint: [0.92, 0.90, 0.97],
    blob: [0.60, 0.56, 0.58], actorShadow: false,
    top: "#3e7fd2", hor: "#b8d0ec", skyCurve: [0.0, 0.5, 0.6], fog: "#b8d0ec", fogNear: 32, fogFar: 280, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 2.8, sky: "#dcecff", ground: "#b49a78", hemiI: 0.56,
    bias: -0.00025, normalBias: 0.015,
  },
  tunnel: {
    az: 24, el: 56,
    lit: [1.48, 1.32, 1.08], shade: [0.28, 0.27, 0.38], lift: [0.06, 0.06, 0.12], lambert: 0.36, sideK: 0.85, term: 0.22,
    charTint: [1.0, 0.92, 0.85], charShade: 0.88, charGrad: 0.08, bodyGrad: 0.22, sideTint: [0.85, 0.88, 0.98],
    blob: [0.55, 0.50, 0.58], actorShadow: false,
    top: "#323b4c", hor: "#4a4654", skyCurve: [0.0, 0.4, 0.6], fog: "#3b3a4a", fogNear: 18, fogFar: 90, sunDisc: "#000000",
    sunCol: "#ffdca8", sunI: 2.3, sky: "#9eb4d4", ground: "#69503d", hemiI: 0.62,
    bias: -0.0003, normalBias: 0.015,
  },
  underground: {
    az: 36, el: 52,
    lit: [1.34, 1.40, 1.48], shade: [0.26, 0.30, 0.44], lift: [0.05, 0.08, 0.14], lambert: 0.36, sideK: 0.86, term: 0.20,
    charTint: [0.92, 0.96, 1.0], charShade: 0.86, charGrad: 0.08, bodyGrad: 0.20, sideTint: [0.76, 0.90, 1.0],
    blob: [0.45, 0.52, 0.68], actorShadow: false,
    top: "#1b283c", hor: "#2a3e58", skyCurve: [0.0, 0.5, 0.7], fog: "#24364e", fogNear: 18, fogFar: 95, sunDisc: "#000000",
    sunCol: "#d8f0ff", sunI: 2.4, sky: "#7ab4d8", ground: "#4a3c34", hemiI: 0.64,
    bias: -0.0003, normalBias: 0.015,
  },
  golden: {
    az: 12, el: 12,
    lit: [1.52, 0.88, 0.44], shade: [0.20, 0.20, 0.36], lift: [0.05, 0.07, 0.16], lambert: 0.35, sideK: 0.82, term: 0.11,
    charTint: [1.0, 0.86, 0.68], charShade: 0.88, charGrad: 0.10, bodyGrad: 0.22, sideTint: [0.85, 0.84, 0.96],
    blob: [0.72, 0.72, 0.88], actorShadow: true,
    top: "#6a4f8c", hor: "#ffd08a", skyCurve: [0.05, 0.6, 1.0], fog: "#efb489", fogNear: 48, fogFar: 360, sunDisc: "#ffcf9e",
    sunCol: "#ffab5e", sunI: 4.5, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.54,
    bias: -0.00045, normalBias: 0.025,
  },
};

export const LOOK: Record<FreezeLight, WorldLook> = {
  day: {
    sky: { c: ["#b8d0ec", "#9cbfea", "#6a9fe0", "#4f8cdb", "#3373cc"], e: [0, 3, 8, 16, 40] },
    water: { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  tunnel: {
    sky: { c: ["#3b3a4a", "#353748", "#2d3242", "#262c3a", "#1f2432"], e: [0, 5, 12, 22, 42] },
    water: { near: "#38bce6", mid: "#1c84bd", far: "#14578a", crest: "#a2e8ff", trough: "#0e3b63", glint: "#ffffff", shade: [0.45, 0.58, 0.78] },
    cloud: { lit: "#dce6f2", mid: "#b8c6db", shade: "#8d9cb8" },
    bounce: [0.04, 0.03, 0.0],
    sat: 1.06,
  },
  underground: {
    sky: { c: ["#24364e", "#20324a", "#1a2b40", "#162436", "#101b2a"], e: [0, 5, 12, 22, 42] },
    water: { near: "#3cd2ff", mid: "#1a9ae0", far: "#1462a6", crest: "#c2f2ff", trough: "#0f3f72", glint: "#ffffff", shade: [0.48, 0.65, 0.85] },
    cloud: { lit: "#c8e6f8", mid: "#9ec4e0", shade: "#6e90b2" },
    bounce: [0.02, 0.04, 0.07],
    sat: 1.12,
  },
  golden: {
    sky: { c: ["#ffc47c", "#f7ae78", "#e8967c", "#c4848e", "#8a6f8a"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", trough: "#16294f", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" },
    bounce: [0.04, 0.02, 0.0],
    sat: 1.10,
  },
};
