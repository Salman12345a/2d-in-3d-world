// Choreography & Continuous Camera Follow for "The Engineer Who Froze the Ground" (45.33 s = 1,360 f @ 30 fps).
// Timings aligned directly to next_video_inputs/mine.mp3 (voice/freeze/words_clean.json).
import type { FreezeLight } from "./lights";

export const FPS = 30;
export const TOTAL = 1360;
export type V3 = [number, number, number];
export type Zone = "pit" | "shaft" | "underground" | "fortress" | "tunnel";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
      return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0);
    }
  }
  return pts[pts.length - 1][1];
};

// Synchronized key action timestamps (seconds)
export const CHILL_START_T = 3.25;
export const FLOOD_T = 8.05;
export const SWALLOW_T = 9.55;
export const PIPE_SEAT_T = 15.80;
export const PUMP_ON_T = 17.20;
export const ICE_START_T = 25.40;
export const ICE_EXPAND_T = 28.40;
export const ICE_JOIN_T = 31.15;
export const DIG_SAFE_T = 34.40;
export const SPLIT_WIPE_T = 39.85;

export type FreezeState = {
  zone: Zone;
  chillerOn: number;   // 0..1 cryo snowflake chiller glow + frost mist
  pipeDropY: number;   // 0..5.5 m height of 16th hoisted pipe being lowered
  floodY: number;      // -0.2..1.95 m rising groundwater inside mine shaft
  floodBurst: number;  // 0..1 foaming collapse rush
  iceR: number;        // 0.25..1.55 m radius of ice cylinder around each vertical pipe
  ringReveal: number;  // 0..1 full 3D underground cylinder wall reveal
  splitFreezeK: number;// 0..1 problem->protection comparison ice wave
  tbmSpin: number;     // radians of modern Tunnel Boring Machine cutterhead
  calmIdle: number;    // 0..1 above-ground waiting mode
  splitMode: boolean;  // true on Beat 6b comparison display
};

export type ShotMode = "hook" | "flood" | "idea" | "calm" | "macro" | "fortress" | "modern";
export type ShotDef = {
  id: number; a: number; b: number; light: FreezeLight; zone: Zone; mode: ShotMode; concaveGain: number;
};

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 150,   light: "day",         zone: "pit",         mode: "hook",     concaveGain: 0.7 },
  { id: 2, a: 150,  b: 335,   light: "tunnel",      zone: "shaft",       mode: "flood",    concaveGain: 0.0 },
  { id: 3, a: 335,  b: 596,   light: "day",         zone: "pit",         mode: "idea",     concaveGain: 0.7 },
  { id: 4, a: 596,  b: 668,   light: "day",         zone: "pit",         mode: "calm",     concaveGain: 0.7 },
  { id: 5, a: 668,  b: 1030,  light: "underground", zone: "underground", mode: "macro",    concaveGain: 0.0 },
  { id: 6, a: 1030, b: 1258,  light: "golden",      zone: "fortress",    mode: "fortress", concaveGain: 0.3 },
  { id: 7, a: 1258, b: TOTAL, light: "golden",      zone: "tunnel",      mode: "modern",   concaveGain: 0.5 },
];

export const XFADE: Record<number, number> = {};
export const FLASH_AT = 150;
export const TRANS_AT = 1258;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2)
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const freezeAt = (id: number, t: number): FreezeState => {
  const s = SHOTS[id - 1];
  const base: FreezeState = {
    zone: s.zone, chillerOn: 0, pipeDropY: 0, floodY: -0.25, floodBurst: 0,
    iceR: 0.25, ringReveal: 0, splitFreezeK: 0, tbmSpin: 0, calmIdle: 0, splitMode: false,
  };
  if (s.mode === "hook") {
    return { ...base, chillerOn: smooth((t - (CHILL_START_T - 0.35)) / 0.8) };
  }
  if (s.mode === "flood") {
    const k = smooth((t - FLOOD_T) / 2.2);
    return { ...base, floodY: -0.25 + 2.15 * k, floodBurst: smooth((t - (FLOOD_T - 0.1)) / 0.35) };
  }
  if (s.mode === "idea") {
    const drop = t < 14.3 ? 4.8 : 4.8 * (1 - smooth((t - 14.3) / 1.45));
    const chill = smooth((t - PUMP_ON_T) / 0.75);
    return { ...base, pipeDropY: drop, chillerOn: chill };
  }
  if (s.mode === "calm") {
    return { ...base, chillerOn: 0.35, calmIdle: 1 };
  }
  if (s.mode === "macro") {
    // Ice starts forming slowly beside sand grains -> surges outward around each pipe -> sections fuse cleanly into full wall
    let r = 0.28 + 0.38 * smooth((t - (ICE_START_T - 0.8)) / 2.6);
    r += 0.92 * smooth((t - (ICE_EXPAND_T - 0.4)) / 3.1);
    const rev = smooth((t - (ICE_JOIN_T - 0.2)) / 2.2);
    return { ...base, iceR: r, ringReveal: rev };
  }
  if (s.mode === "fortress") {
    const split = t >= 38.55;
    return { ...base, splitMode: split, splitFreezeK: smooth((t - (SPLIT_WIPE_T - 0.35)) / 1.05) };
  }
  // Beat 7 Modern tunnel & rotating TBM
  return { ...base, tbmSpin: (t - 41.93) * 0.85 };
};

// ---------------- continuous camera follow ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };

export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mix = (a: Cam, b: Cam, k: number): Cam => ({
  pos: a.pos.map((v, i) => v + (b.pos[i] - v) * k) as V3,
  look: a.look.map((v, i) => v + (b.look[i] - v) * k) as V3,
  fov: a.fov + (b.fov - a.fov) * k,
  roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mix(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
};
const sampleChain = (pts: V3[], u: number): V3 => {
  if (pts.length === 1) return pts[0];
  const n = pts.length - 1, s = clamp01(u) * n, i = Math.min(n - 1, Math.floor(s)), t = s - i;
  const g = (k: number) => pts[Math.max(0, Math.min(n, k))];
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
  return [catmull(a[0], b[0], c[0], d[0], t), catmull(a[1], b[1], c[1], d[1], t), catmull(a[2], b[2], c[2], d[2], t)];
};
export const chase = (
  targetAt: (f: number) => V3, f: number, f0: number, offset: V3 | ((f: number) => V3),
  { rate = 0.002, punch = 0, punchFrames = 26, fov = 40, roll = 0 } = {},
): Shot => {
  const look = targetAt(f), off = typeof offset === "function" ? offset(f) : offset;
  return dolly([look[0] + off[0], look[1] + off[1], look[2] + off[2]], look, pushK(f, f0, rate, punch, punchFrames), { fov, roll });
};
export const flyPath = (
  posPts: V3[], lookPts: V3[], f: number, a: number, b: number,
  { fovA = 40, fovB = 40, rollA = 0, rollB = 0 } = {},
): Shot => {
  const u = glide((f - a) / Math.max(1, b - a));
  return { pos: sampleChain(posPts, u), look: sampleChain(lookPts, u), fov: fovA + (fovB - fovA) * u, roll: rollA + (rollB - rollA) * u };
};

// Shot 1 (Hook): foreground Engineer + skeptical miners beside freeze pit & chiller -> sweep over pit rim!
const S1a = (f: number) => dolly([-0.9, 2.2, -16.0], [-0.9, 1.35, -7.2], pushK(f, 0, 0.0025), { fov: 46, roll: -0.02 });
const S1b = (f: number) => flyPath(
  [[-0.9, 2.2, -16.0], [1.6, 4.0, -14.8], [4.6, 5.0, -13.4]],
  [[-0.9, 1.35, -7.2], [1.0, 1.0, -4.2], [1.0, 0.6, -1.6]],
  f, 55, 150, { fovA: 46, fovB: 46, rollA: -0.02, rollB: 0.03 },
);

// Shot 2 (Tunnel Flood): track deeper down timber shaft -> dodge back as groundwater & wet sand flood in!
const S2a = (f: number) => flyPath(
  [[-0.3, 2.3, -8.8], [0.0, 2.2, -5.6], [0.2, 2.1, -3.5]],
  [[0.0, 1.6, 2.5], [0.0, 1.5, 4.2], [0.0, 1.4, 5.2]],
  f, 150, 240, { fovA: 44, fovB: 42 },
);
const S2b = (f: number) => flyPath(
  [[0.2, 2.1, -3.5], [-0.4, 2.5, -7.2], [-1.0, 3.0, -10.5]],
  [[0.0, 1.4, 5.2], [0.0, 1.4, 2.0], [0.0, 1.2, 0.5]],
  f, 240, 335, { fovA: 42, fovB: 48, rollA: 0, rollB: -0.045 },
);

// Shot 3 (Blueprint -> Pipe Circle -> Cold Chiller Machine):
const S3a = (f: number) => dolly([-0.8, 2.0, -16.8], [-0.8, 1.4, -7.0], pushK(f, 335, 0.0022), { fov: 46 });
const S3b = (f: number) => flyPath(
  [[-0.8, 2.0, -16.8], [-2.5, 8.2, -14.2], [0.8, 11.4, -13.5], [4.2, 8.0, -12.6]],
  [[-0.8, 1.4, -7.0], [0.0, 0.5, -1.0], [0.0, 0.2, 0.2], [0.6, 0.6, -1.5]],
  f, 415, 512, { fovA: 46, fovB: 46, rollA: 0, rollB: 0.03 },
);
const S3c = (f: number) => flyPath(
  [[4.2, 8.0, -12.6], [6.6, 3.2, -11.8], [6.4, 2.3, -11.2]],
  [[0.6, 0.6, -1.5], [3.5, 1.25, -6.4], [3.6, 1.2, -6.5]],
  f, 512, 596, { fovA: 46, fovB: 44, rollA: 0.03, rollB: -0.02 },
);

// Shot 4 (Above ground, nothing seemed to happen): smooth push-in on Engineer + puzzled miners by pit rim
const S4a = (f: number) => dolly([-0.1, 2.05, -14.8], [-0.1, 1.45, -6.8], pushK(f, 596, 0.0028), { fov: 44, roll: 0.015 });

// Shot 5 (Underground macro soil grains -> pipe expansion -> joined wall -> cylindrical ring pullback):
const S5a = (f: number) => dolly([-0.6, 3.0, -4.1], [-0.1, 2.9, 0.5], pushK(f, 668, 0.0022), { fov: 38 });
const S5b = (f: number) => flyPath(
  [[-0.6, 3.0, -4.1], [0.0, 3.2, -6.4], [0.2, 3.4, -8.2]],
  [[-0.1, 2.9, 0.5], [0.0, 3.0, 0.5], [0.0, 3.1, 0.6]],
  f, 800, 935, { fovA: 38, fovB: 44 },
);
const S5c = (f: number) => flyPath(
  [[0.2, 3.4, -8.2], [1.8, 6.2, -13.2], [3.0, 8.6, -17.5]],
  [[0.0, 3.1, 0.6], [0.0, 2.6, 2.2], [0.0, 2.0, 3.8]],
  f, 935, 1030, { fovA: 44, fovB: 48, rollA: 0, rollB: -0.025 },
);

// Shot 6 (Safe excavation inside ice fortress -> Problem vs Protection comparison split):
const S6a = (f: number) => flyPath(
  [[3.2, 6.8, -12.6], [1.4, 3.8, -10.4], [-0.4, 2.6, -8.8]],
  [[0.0, 2.3, 1.0], [0.0, 2.1, 0.8], [0.0, 2.1, 0.5]],
  f, 1030, 1157, { fovA: 46, fovB: 46 },
);
const S6b = (f: number) => dolly([-0.2, 2.15, -13.4], [-0.2, 1.85, -0.5], pushK(f, 1157, 0.0026), { fov: 46, roll: 0.02 });

// Shot 7 (Modern Tunnel + Rotating TBM + Hero pullout):
const S7a = (f: number) => flyPath(
  [[-0.8, 2.6, -4.8], [0.4, 3.8, -8.8], [1.8, 5.2, -12.8]],
  [[0.0, 2.5, 4.0], [0.0, 2.8, 5.5], [0.0, 3.0, 5.0]],
  f, 1258, TOTAL, { fovA: 44, fovB: 48, rollA: 0, rollB: -0.03 },
);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 55, dur: 95, s: S1b }],
  2: [{ f: 150, s: S2a }, { f: 240, dur: 24, s: S2b }],
  3: [{ f: 335, s: S3a }, { f: 415, dur: 26, s: S3b }, { f: 512, dur: 22, s: S3c }],
  4: [{ f: 596, s: S4a }],
  5: [{ f: 668, s: S5a }, { f: 800, dur: 28, s: S5b }, { f: 935, dur: 28, s: S5c }],
  6: [{ f: 1030, s: S6a }, { f: 1157, cut: true, s: S6b }],
  7: [{ f: 1258, s: S7a }],
};

// Impact flip-shakes (7 f decaying): tunnel water breakthrough, pipe lock, ice wall lock
const KICKS: [number, number][] = [
  [FLOOD_T, 1.5],
  [SWALLOW_T, 1.1],
  [PIPE_SEAT_T, 0.9],
  [ICE_JOIN_T, 1.2],
  [SPLIT_WIPE_T, 0.9],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};

export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(f / FPS);
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const isCutFrame = (id: number, f: number) => (CAMS[id] ?? []).some((k) => k.cut && k.f === Math.round(f));

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,    cInf: 10 }, // Hook Engineer & blueprint crisp, background pit slight bokeh
  { f: 150,  cInf: 8 },  // Timbered tunnel depth
  { f: 335,  cInf: 11 }, // Blueprint board crisp
  { f: 420,  cInf: 0 },  // High pit crane orbit wide sharp
  { f: 515,  cInf: 9 },  // Chiller rig close-up
  { f: 596,  cInf: 10 }, // Above ground puzzled miners
  { f: 668,  cInf: 14 }, // Underground sand-grain & ice crystallization macro!
  { f: 935,  cInf: 0 },  // Wide cylindrical wall reveal sharp
  { f: 1030, cInf: 6 },  // Interior safe digging & split comparison
  { f: 1258, cInf: 5 },  // Modern tunnel & spinning TBM
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
