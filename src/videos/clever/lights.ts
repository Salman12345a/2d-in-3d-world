// World lighting & sky/atmosphere presets for "The Farmer and the Golden Goose" (greedy3d).
// Supports smooth mood blending across "day" -> "golden" -> "twilight" via lerpPreset(w: MoodWeights).
// Calibrated to references/reports/{lighting,grade,depth}.md + retro_fisher.md lessons:
//   - Controlled world saturation (uSat 0.94..0.99) -> Hasler Colourfulness ~78-83 (fixes fisher 112.8 overshoot)
//   - Brighter sunlit key + warm HDR highlights -> Y' p99 ~0.95 (fixes fisher 0.835 muted highlights)
//   - Dramatic golden backlit rim (az 12, el 9) with cool violet shadows
//   - Cool desaturated twilight slate sky + warm interior barn lantern contrast (L* >= 18 floor headroom)
import * as THREE from "three";
import type { MoodWeights } from "./story";

export type C3 = [number, number, number];
export type GreedyLight = "day" | "golden" | "twilight";

export type LightPreset = {
  az: number; el: number;
  lit: C3; shade: C3; lift: C3; floor: C3; lambert: number; sideK: number; term: number; // world two-tone (shade.ts)
  charTint: C3; charShade: number; charGrad: number; bodyGrad: number; sideTint: C3;      // character cards (cardshade.ts)
  blob: C3; actorShadow: boolean;                                                         // contact blobs / card shadows
  top: string; hor: string; skyCurve: C3; fog: string; fogNear: number; fogFar: number; sunDisc: string;
  sunCol: string; sunI: number; sky: string; ground: string; hemiI: number;               // three lights (Phong spec / fill)
  bias: number; normalBias: number;
};

export const LIGHTS: Record<GreedyLight, LightPreset> = {
  day: {
    az: 75, el: 48,
    lit: [1.68, 1.59, 1.42], shade: [0.36, 0.36, 0.45], lift: [0.062, 0.068, 0.112], floor: [0.064, 0.060, 0.080],
    lambert: 0.35, sideK: 0.85, term: 0.20,
    charTint: [1.0, 0.96, 0.94], charShade: 0.88, charGrad: 0.07, bodyGrad: 0.20, sideTint: [0.92, 0.90, 0.96],
    blob: [0.62, 0.58, 0.60], actorShadow: false,
    top: "#3b76c8", hor: "#c6daf0", skyCurve: [0.0, 0.5, 0.6], fog: "#c2d6ec", fogNear: 36, fogFar: 320, sunDisc: "#000000",
    sunCol: "#fff3e0", sunI: 3.45, sky: "#dcecff", ground: "#b49a78", hemiI: 0.64,
    bias: -0.00025, normalBias: 0.015,
  },
  golden: {
    az: 12, el: 9,
    lit: [1.62, 0.96, 0.50], shade: [0.22, 0.21, 0.39], lift: [0.055, 0.065, 0.15], floor: [0.064, 0.058, 0.086],
    lambert: 0.35, sideK: 0.85, term: 0.09,
    charTint: [1.0, 0.87, 0.66], charShade: 0.88, charGrad: 0.10, bodyGrad: 0.24, sideTint: [0.85, 0.80, 0.96],
    blob: [0.74, 0.72, 0.90], actorShadow: true,
    top: "#6a508c", hor: "#ffd18e", skyCurve: [0.05, 0.6, 1.0], fog: "#eab48d", fogNear: 46, fogFar: 340, sunDisc: "#ffd5a4",
    sunCol: "#ffb266", sunI: 5.2, sky: "#d8b0b8", ground: "#8a6a60", hemiI: 0.56,
    bias: -0.00055, normalBias: 0.025,
  },
  twilight: {
    az: 118, el: 28,
    lit: [0.88, 0.94, 1.16], shade: [0.28, 0.30, 0.46], lift: [0.062, 0.068, 0.125], floor: [0.065, 0.062, 0.086],
    lambert: 0.36, sideK: 0.84, term: 0.22,
    charTint: [0.90, 0.93, 1.04], charShade: 0.86, charGrad: 0.09, bodyGrad: 0.24, sideTint: [0.76, 0.80, 0.98],
    blob: [0.46, 0.48, 0.68], actorShadow: false,
    top: "#29334d", hor: "#65718c", skyCurve: [0.0, 0.5, 0.75], fog: "#5c6782", fogNear: 30, fogFar: 240, sunDisc: "#000000",
    sunCol: "#c5d4f2", sunI: 2.15, sky: "#8698bf", ground: "#504a62", hemiI: 0.62,
    bias: -0.00035, normalBias: 0.018,
  },
};

/** World-only look per light (5-stop sky elevation gradient in deg, water palette, cloud palette).
 *  All sky/water colours are ON-SCREEN targets under ToneMappingMode.NEUTRAL; world.ts pre-inverts via untone(). */
export type WorldLook = {
  sky: { c: string[]; e: number[] }; // 5 stops: c[i] at elevation e[i] (deg), smoothstep between
  water: { near: string; mid: string; far: string; crest: string; trough: string; glint: string; shade: C3 };
  bounce: C3;                        // shade.ts uBounce: albedo x bounce on shaded faces turned toward lens
  sat: number;                       // shade.ts uSat: world albedo saturation (0.94..1.02 prevents neon overshoot)
  cloud: { lit: string; mid: string; shade: string };
};

export const LOOK: Record<GreedyLight, WorldLook> = {
  day: {
    sky: { c: ["#c6daf0", "#a6c5ea", "#74a4df", "#538bd6", "#3874c4"], e: [0, 3, 8, 16, 40] },
    water: { near: "#2d9eb0", mid: "#237ba8", far: "#275b96", crest: "#8adbe3", trough: "#164878", glint: "#ffffff", shade: [0.5, 0.56, 0.72] },
    cloud: { lit: "#fbf8f1", mid: "#e4e8f3", shade: "#c6cde6" },
    bounce: [0.016, 0.016, 0.020],
    sat: 1.03,
  },
  golden: {
    sky: { c: ["#ffc884", "#f5b07c", "#e49880", "#c28590", "#866d8c"], e: [0, 4, 10, 20, 40] },
    water: { near: "#243f72", mid: "#396196", far: "#d4a48e", crest: "#d9a088", trough: "#182b52", glint: "#ffe2b0", shade: [0.42, 0.46, 0.72] },
    cloud: { lit: "#ffd5ad", mid: "#f0a494", shade: "#a990c2" },
    bounce: [0.052, 0.032, 0.014],
    sat: 1.05,
  },
  twilight: {
    sky: { c: ["#727c94", "#5c6782", "#47536e", "#354059", "#242c42"], e: [0, 4, 10, 20, 40] },
    water: { near: "#1b2c4a", mid: "#1c3357", far: "#3b4766", crest: "#7c8eb3", trough: "#111b30", glint: "#cbd8f0", shade: [0.34, 0.38, 0.60] },
    cloud: { lit: "#98a2ba", mid: "#737d99", shade: "#4f5873" },
    bounce: [0.042, 0.028, 0.014],
    sat: 0.98,
  },
};

const _ca = new THREE.Color(), _cb = new THREE.Color(), _cc = new THREE.Color(), _co = new THREE.Color();

const mix1 = (a: number, b: number, c: number, wd: number, wg: number, wt: number) => a * wd + b * wg + c * wt;
const mix3 = (a: C3, b: C3, c: C3, wd: number, wg: number, wt: number): C3 => [
  a[0] * wd + b[0] * wg + c[0] * wt,
  a[1] * wd + b[1] * wg + c[1] * wt,
  a[2] * wd + b[2] * wg + c[2] * wt,
];
const mixHex = (ha: string, hb: string, hc: string, wd: number, wg: number, wt: number): string => {
  _ca.set(ha); _cb.set(hb); _cc.set(hc);
  _co.setRGB(
    _ca.r * wd + _cb.r * wg + _cc.r * wt,
    _ca.g * wd + _cb.g * wg + _cc.g * wt,
    _ca.b * wd + _cb.b * wg + _cc.b * wt,
  );
  return "#" + _co.getHexString();
};
const mixDeg = (a: number, b: number, c: number, wd: number, wg: number, wt: number): number => {
  const rA = THREE.MathUtils.degToRad(a), rB = THREE.MathUtils.degToRad(b), rC = THREE.MathUtils.degToRad(c);
  const cx = Math.cos(rA) * wd + Math.cos(rB) * wg + Math.cos(rC) * wt;
  const sx = Math.sin(rA) * wd + Math.sin(rB) * wg + Math.sin(rC) * wt;
  return THREE.MathUtils.radToDeg(Math.atan2(sx, cx));
};

/** Smoothly blend LightPreset & WorldLook across day / golden / twilight weights. */
export function lerpPreset(w: MoodWeights): { preset: LightPreset; look: WorldLook } {
  const sum = Math.max(1e-6, w.day + w.golden + w.twilight);
  const wd = w.day / sum, wg = w.golden / sum, wt = w.twilight / sum;

  if (wd > 0.9999) return { preset: LIGHTS.day, look: LOOK.day };
  if (wg > 0.9999) return { preset: LIGHTS.golden, look: LOOK.golden };
  if (wt > 0.9999) return { preset: LIGHTS.twilight, look: LOOK.twilight };

  const D = LIGHTS.day, G = LIGHTS.golden, T = LIGHTS.twilight;
  const LD = LOOK.day, LG = LOOK.golden, LT = LOOK.twilight;

  const preset: LightPreset = {
    az: mixDeg(D.az, G.az, T.az, wd, wg, wt),
    el: mix1(D.el, G.el, T.el, wd, wg, wt),
    lit: mix3(D.lit, G.lit, T.lit, wd, wg, wt),
    shade: mix3(D.shade, G.shade, T.shade, wd, wg, wt),
    lift: mix3(D.lift, G.lift, T.lift, wd, wg, wt),
    floor: mix3(D.floor, G.floor, T.floor, wd, wg, wt),
    lambert: mix1(D.lambert, G.lambert, T.lambert, wd, wg, wt),
    sideK: mix1(D.sideK, G.sideK, T.sideK, wd, wg, wt),
    term: mix1(D.term, G.term, T.term, wd, wg, wt),
    charTint: mix3(D.charTint, G.charTint, T.charTint, wd, wg, wt),
    charShade: mix1(D.charShade, G.charShade, T.charShade, wd, wg, wt),
    charGrad: mix1(D.charGrad, G.charGrad, T.charGrad, wd, wg, wt),
    bodyGrad: mix1(D.bodyGrad, G.bodyGrad, T.bodyGrad, wd, wg, wt),
    sideTint: mix3(D.sideTint, G.sideTint, T.sideTint, wd, wg, wt),
    blob: mix3(D.blob, G.blob, T.blob, wd, wg, wt),
    actorShadow: wg >= 0.45,
    top: mixHex(D.top, G.top, T.top, wd, wg, wt),
    hor: mixHex(D.hor, G.hor, T.hor, wd, wg, wt),
    skyCurve: mix3(D.skyCurve, G.skyCurve, T.skyCurve, wd, wg, wt),
    fog: mixHex(D.fog, G.fog, T.fog, wd, wg, wt),
    fogNear: mix1(D.fogNear, G.fogNear, T.fogNear, wd, wg, wt),
    fogFar: mix1(D.fogFar, G.fogFar, T.fogFar, wd, wg, wt),
    sunDisc: mixHex(D.sunDisc, G.sunDisc, T.sunDisc, wd, wg, wt),
    sunCol: mixHex(D.sunCol, G.sunCol, T.sunCol, wd, wg, wt),
    sunI: mix1(D.sunI, G.sunI, T.sunI, wd, wg, wt),
    sky: mixHex(D.sky, G.sky, T.sky, wd, wg, wt),
    ground: mixHex(D.ground, G.ground, T.ground, wd, wg, wt),
    hemiI: mix1(D.hemiI, G.hemiI, T.hemiI, wd, wg, wt),
    bias: mix1(D.bias, G.bias, T.bias, wd, wg, wt),
    normalBias: mix1(D.normalBias, G.normalBias, T.normalBias, wd, wg, wt),
  };

  const look: WorldLook = {
    sky: {
      c: LD.sky.c.map((_, i) => mixHex(LD.sky.c[i], LG.sky.c[i], LT.sky.c[i], wd, wg, wt)),
      e: LD.sky.e.map((_, i) => mix1(LD.sky.e[i], LG.sky.e[i], LT.sky.e[i], wd, wg, wt)),
    },
    water: {
      near: mixHex(LD.water.near, LG.water.near, LT.water.near, wd, wg, wt),
      mid: mixHex(LD.water.mid, LG.water.mid, LT.water.mid, wd, wg, wt),
      far: mixHex(LD.water.far, LG.water.far, LT.water.far, wd, wg, wt),
      crest: mixHex(LD.water.crest, LG.water.crest, LT.water.crest, wd, wg, wt),
      trough: mixHex(LD.water.trough, LG.water.trough, LT.water.trough, wd, wg, wt),
      glint: mixHex(LD.water.glint, LG.water.glint, LT.water.glint, wd, wg, wt),
      shade: mix3(LD.water.shade, LG.water.shade, LT.water.shade, wd, wg, wt),
    },
    bounce: mix3(LD.bounce, LG.bounce, LT.bounce, wd, wg, wt),
    sat: mix1(LD.sat, LG.sat, LT.sat, wd, wg, wt),
    cloud: {
      lit: mixHex(LD.cloud.lit, LG.cloud.lit, LT.cloud.lit, wd, wg, wt),
      mid: mixHex(LD.cloud.mid, LG.cloud.mid, LT.cloud.mid, wd, wg, wt),
      shade: mixHex(LD.cloud.shade, LG.cloud.shade, LT.cloud.shade, wd, wg, wt),
    },
  };

  return { preset, look };
}
