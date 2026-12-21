// Display-referred colour grade for greedy3d ("The Farmer and the Golden Goose").
// Runs LAST in the EffectComposer after ToneMappingMode.NEUTRAL:
//   1. Monotone cubic Hermite RGB tone curve through 7 knots (x = 0, .1, .25, .5, .75, .9, 1)
//   2. Per-zone saturation around Rec.709 Y' (controlled mids <= 1.04 -> Hasler Colourfulness ~78-83)
//   3. Zero-luma BT.709 Cb/Cr split-tone tint in shadows / mids / highlights
//   4. Elliptical vignette tuned to reference corner/centre ratios (day ~0.82-0.85, golden ~0.76-0.80, twilight ~0.68-0.74)
import { Effect, BlendFunction } from "postprocessing";
import { Uniform, Vector3, Vector2 } from "three";
import type { GreedyLight } from "./pbr_lights";
import type { MoodWeights } from "./types";

const frag = /* glsl */ `
uniform float gradeKy[7];
uniform float gradeKm[7];
uniform vec3 gradeSat;      // x = shadows, y = mids, z = highlights
uniform vec3 gradeTintS;    // zero-luma RGB offsets (sRGB-encoded units)
uniform vec3 gradeTintM;
uniform vec3 gradeTintH;
uniform vec2 gradeVig;      // x = strength k, y = start radius r0
uniform float gradeAmount;
uniform float gradeGrain;

vec3 gradeEncode(vec3 c) {   // linear -> sRGB
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
}
vec3 gradeDecode(vec3 c) {   // sRGB -> linear
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(vec3(0.04045), c));
}
float gradeHermite(float v, float x0, float x1, float y0, float y1, float m0, float m1) {
  float h = x1 - x0, t = (v - x0) / h, t2 = t * t, t3 = t2 * t;
  return (2.0 * t3 - 3.0 * t2 + 1.0) * y0 + (t3 - 2.0 * t2 + t) * h * m0 + (-2.0 * t3 + 3.0 * t2) * y1 + (t3 - t2) * h * m1;
}
float gradeCurve(float v) {
  v = clamp(v, 0.0, 1.0);
  if (v < 0.1)  return gradeHermite(v, 0.0, 0.1, gradeKy[0], gradeKy[1], gradeKm[0], gradeKm[1]);
  if (v < 0.25) return gradeHermite(v, 0.1, 0.25, gradeKy[1], gradeKy[2], gradeKm[1], gradeKm[2]);
  if (v < 0.5)  return gradeHermite(v, 0.25, 0.5, gradeKy[2], gradeKy[3], gradeKm[2], gradeKm[3]);
  if (v < 0.75) return gradeHermite(v, 0.5, 0.75, gradeKy[3], gradeKy[4], gradeKm[3], gradeKm[4]);
  if (v < 0.9)  return gradeHermite(v, 0.75, 0.9, gradeKy[4], gradeKy[5], gradeKm[4], gradeKm[5]);
  return gradeHermite(v, 0.9, 1.0, gradeKy[5], gradeKy[6], gradeKm[5], gradeKm[6]);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 src = gradeEncode(inputColor.rgb);
  vec3 c = vec3(gradeCurve(src.r), gradeCurve(src.g), gradeCurve(src.b));
  const vec3 W = vec3(0.2126, 0.7152, 0.0722);
  float y = dot(c, W);
  float wS = 1.0 - smoothstep(0.0, 0.55, y);
  float wH = smoothstep(0.45, 1.0, y);
  float wM = 1.0 - wS - wH;
  float s = gradeSat.y + (gradeSat.x - gradeSat.y) * wS + (gradeSat.z - gradeSat.y) * wH;
  c = vec3(y) + s * (c - vec3(y));
  c += wS * gradeTintS + wM * gradeTintM + wH * gradeTintH;
  vec2 p = uv * 2.0 - 1.0;
  float r = length(p) * 0.70710678;
  c *= 1.0 - gradeVig.x * smoothstep(gradeVig.y, 1.0, r);
  if (gradeGrain > 0.0001) {
    float n = fract(sin(dot(uv * vec2(1920.0, 1080.0), vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    c += n * gradeGrain * (0.55 + 0.45 * (1.0 - abs(y * 2.0 - 1.0)));
  }
  c = clamp(c, 0.0, 1.0);
  outputColor = vec4(gradeDecode(mix(src, c, gradeAmount)), inputColor.a);
}`;

// BT.709 zero-luma chroma basis (sRGB-encoded units): unit Cb and unit Cr as RGB offsets with Y' unchanged
const E_CB: [number, number, number] = [0.0, -0.18733, 1.8556];
const E_CR: [number, number, number] = [1.5748, -0.46813, 0.0];
export const tintRGB = (cb: number, cr: number) =>
  new Vector3(cb * E_CB[0] + cr * E_CR[0], cb * E_CB[1] + cr * E_CR[1], cb * E_CB[2] + cr * E_CR[2]);

/** Fritsch-Carlson monotone tangents for the 7 fixed knots */
export const KX = [0, 0.1, 0.25, 0.5, 0.75, 0.9, 1];
export function monoTangents(ky: number[]): number[] {
  const n = KX.length, h: number[] = [], d: number[] = [], m = new Array(n).fill(0);
  for (let k = 0; k < n - 1; k++) { h.push(KX[k + 1] - KX[k]); d.push((ky[k + 1] - ky[k]) / h[k]); }
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let k = 1; k < n - 1; k++) {
    if (d[k - 1] * d[k] <= 0) { m[k] = 0; continue; }
    const w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1];
    m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k]);
  }
  return m;
}

export type GradeParams = {
  ky: number[];                                  // 7 curve values at KX
  sat: [number, number, number];                 // shadows, mids, highlights
  tintS: [number, number]; tintM: [number, number]; tintH: [number, number];   // (Cb, Cr) per zone
  vig: [number, number];                         // strength, start radius
};

// Legacy reference presets preserved for backwards compatibility
export const GRADE_DAY: GradeParams = {
  ky: [0.0345, 0.1828, 0.3812, 0.6605, 0.8814, 0.9631, 1],
  sat: [0.9831, 1.2727, 1.4573],
  tintS: [-0.0291, 0.0411], tintM: [0.0376, -0.0104], tintH: [0.0144, -0.0047],
  vig: [0.1, 0.45],
};
export const GRADE_GOLDEN: GradeParams = {
  ky: [0.0311, 0.1877, 0.4017, 0.6754, 0.875, 0.9582, 1],
  sat: [0.8316, 0.8799, 1.7061],
  tintS: [0.0528, 0.0004], tintM: [0.0583, -0.0003], tintH: [0, 0],
  vig: [0.16, 0.4],
};

// Calibrated Long-Form Grade presets (Reference match: Y' p50 ~0.57-0.60, L* p1 ~16-18, Y' p99 ~0.95, sat mids 1.12)
export const GRADE_DAY2: GradeParams = {
  ky: [0.014, 0.118, 0.325, 0.628, 0.900, 0.992, 1],
  sat: [1.00, 1.12, 1.06],
  tintS: [-0.006, 0.002], tintM: [0.004, -0.001], tintH: [0.004, -0.002],
  vig: [0.20, 0.44],
};

export const GRADE_GOLDEN2: GradeParams = {
  ky: [0.022, 0.128, 0.318, 0.642, 0.895, 0.982, 1],
  sat: [0.99, 1.18, 1.14],
  tintS: [0.026, 0.004], tintM: [0.006, 0.002], tintH: [-0.012, 0.006],
  vig: [0.21, 0.38],
};

export const GRADE_TWILIGHT: GradeParams = {
  ky: [0.020, 0.105, 0.270, 0.545, 0.805, 0.935, 1],
  sat: [0.92, 1.06, 1.04],
  tintS: [0.028, -0.002], tintM: [0.010, -0.003], tintH: [-0.008, 0.005],
  vig: [0.28, 0.35],
};

export const GRADES: Record<GreedyLight, GradeParams> = {
  day: GRADE_DAY2,
  golden: GRADE_GOLDEN2,
  twilight: GRADE_TWILIGHT,
};

export const GRADE_STRENGTH: Record<GreedyLight, number> = { day: 1, golden: 1, twilight: 1 };

export class GradeEffect extends Effect {
  constructor(p: GradeParams, amount = 1) {
    super("GradeEffect", frag, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, Uniform>([
        ["gradeKy", new Uniform(p.ky.slice())],
        ["gradeKm", new Uniform(monoTangents(p.ky))],
        ["gradeSat", new Uniform(new Vector3(...p.sat))],
        ["gradeTintS", new Uniform(tintRGB(...p.tintS))],
        ["gradeTintM", new Uniform(tintRGB(...p.tintM))],
        ["gradeTintH", new Uniform(tintRGB(...p.tintH))],
        ["gradeVig", new Uniform(new Vector2(...p.vig))],
        ["gradeAmount", new Uniform(amount)],
        ["gradeGrain", new Uniform(0)],
      ]),
    });
  }
  /** Switch preset or linearly blend two presets */
  set(p: GradeParams, q?: GradeParams, t = 0) {
    const L = (a: number, b: number) => a + (b - a) * t;
    const r: GradeParams = q ? {
      ky: p.ky.map((v, i) => L(v, q.ky[i])),
      sat: [L(p.sat[0], q.sat[0]), L(p.sat[1], q.sat[1]), L(p.sat[2], q.sat[2])],
      tintS: [L(p.tintS[0], q.tintS[0]), L(p.tintS[1], q.tintS[1])],
      tintM: [L(p.tintM[0], q.tintM[0]), L(p.tintM[1], q.tintM[1])],
      tintH: [L(p.tintH[0], q.tintH[0]), L(p.tintH[1], q.tintH[1])],
      vig: [L(p.vig[0], q.vig[0]), L(p.vig[1], q.vig[1])],
    } : p;
    const u = this.uniforms;
    u.get("gradeKy")!.value = r.ky.slice();
    u.get("gradeKm")!.value = monoTangents(r.ky);
    (u.get("gradeSat")!.value as Vector3).set(...r.sat);
    u.get("gradeTintS")!.value = tintRGB(...r.tintS);
    u.get("gradeTintM")!.value = tintRGB(...r.tintM);
    u.get("gradeTintH")!.value = tintRGB(...r.tintH);
    (u.get("gradeVig")!.value as Vector2).set(...r.vig);
  }
  get amount() { return this.uniforms.get("gradeAmount")!.value as number; }
  set amount(v: number) { this.uniforms.get("gradeAmount")!.value = v; }
  get grain() { return this.uniforms.get("gradeGrain")!.value as number; }
  set grain(v: number) { this.uniforms.get("gradeGrain")!.value = v; }
}

/** Apply a single discrete lighting preset (only updates uniforms when preset changes). */
export function gradeFor(fx: GradeEffect, light: GreedyLight) {
  const tag = fx as unknown as { _light?: string; _blendKey?: string };
  if (tag._light !== light) {
    fx.set(GRADES[light]);
    tag._light = light;
    tag._blendKey = undefined;
  }
  fx.amount = GRADE_STRENGTH[light];
}

/** Smoothly blend all three GradeParams (day / golden / twilight) from continuous MoodWeights. */
export function gradeBlend(fx: GradeEffect, w: MoodWeights): void {
  const sum = Math.max(1e-6, w.day + w.golden + w.twilight);
  const wd = w.day / sum, wg = w.golden / sum, wt = w.twilight / sum;
  const key = `${wd.toFixed(4)}|${wg.toFixed(4)}|${wt.toFixed(4)}`;
  const tag = fx as unknown as { _light?: string; _blendKey?: string };
  if (tag._blendKey === key) return;
  tag._blendKey = key;
  tag._light = undefined;

  if (wd > 0.9999) { fx.set(GRADES.day); fx.amount = GRADE_STRENGTH.day; return; }
  if (wg > 0.9999) { fx.set(GRADES.golden); fx.amount = GRADE_STRENGTH.golden; return; }
  if (wt > 0.9999) { fx.set(GRADES.twilight); fx.amount = GRADE_STRENGTH.twilight; return; }

  const D = GRADES.day, G = GRADES.golden, T = GRADES.twilight;
  const B = (a: number, b: number, c: number) => a * wd + b * wg + c * wt;
  const blended: GradeParams = {
    ky: D.ky.map((_, i) => B(D.ky[i], G.ky[i], T.ky[i])),
    sat: [B(D.sat[0], G.sat[0], T.sat[0]), B(D.sat[1], G.sat[1], T.sat[1]), B(D.sat[2], G.sat[2], T.sat[2])],
    tintS: [B(D.tintS[0], G.tintS[0], T.tintS[0]), B(D.tintS[1], G.tintS[1], T.tintS[1])],
    tintM: [B(D.tintM[0], G.tintM[0], T.tintM[0]), B(D.tintM[1], G.tintM[1], T.tintM[1])],
    tintH: [B(D.tintH[0], G.tintH[0], T.tintH[0]), B(D.tintH[1], G.tintH[1], T.tintH[1])],
    vig: [B(D.vig[0], G.vig[0], T.vig[0]), B(D.vig[1], G.vig[1], T.vig[1])],
  };
  fx.set(blended);
  fx.amount = B(GRADE_STRENGTH.day, GRADE_STRENGTH.golden, GRADE_STRENGTH.twilight);
}
