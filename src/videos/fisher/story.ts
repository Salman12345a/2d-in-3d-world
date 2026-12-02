// Choreography & Continuous Camera Follow for "The Three Fishermen" (57.63 s = 1,729 f @ 30 fps).
// Timings aligned directly to next_video_inputs/Fisher.mp3 (voice/fisher/words_clean.json).
import type { FisherLight } from "./lights";

export const FPS = 30;
export const TOTAL = 1729;
export type V3 = [number, number, number];
export type Zone = "pier" | "market" | "boat";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

// Synchronized story event timestamps (seconds)
export const CATCH_10_T = 9.00;
export const COOK_T = 11.50;
export const SELL_1_T = 12.60;
export const FEAST_T = 14.30;
export const EMPTY_MORNING_T = 17.08;

export const F2_SELL_T = 21.35;
export const CHEST_COIN_T = 22.30;
export const F3_IDEA_T = 28.40;
export const BUY_GEAR_T = 31.78;
export const CATCH_20_T = 34.45;
export const FLEET_GROW_T = 37.90;
export const OFFER_JOB_T = 42.90;
export const FINALE_T = 51.80;

export type FisherState = {
  zone: Zone;
  fish1: number;      // 0..1 basket fill for Fisherman 1
  fish2: number;      // 0..1 basket fill for Fisherman 2
  fish3: number;      // 0..3 pile scale for Fisherman 3 (1 = 10 fish, 2 = 20 fish, 3 = stacked crates)
  chest2Open: number; // 0..1 chest lid / gold coins visible
  netHaulK: number;   // 0..1 bulging net lift out of sea in boat scene
  fleetCount: number; // 0..5 number of harbor trawlers behind Fisherman 3
  showMorningSign: boolean;
  showMarketFeast: boolean;
  showMarketChest: boolean;
  showGearDisplay: boolean;
  f1HappyJob: boolean;
};

export type ShotMode = "hook" | "f1_cycle" | "f2_cycle" | "f3_gear" | "fleet" | "summary" | "finale";
export type ShotDef = {
  id: number; a: number; b: number; light: FisherLight; mode: ShotMode; concaveGain: number;
};

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 326,   light: "day",     mode: "hook",     concaveGain: 0.7 },
  { id: 2, a: 326,  b: 588,   light: "morning", mode: "f1_cycle", concaveGain: 0.7 },
  { id: 3, a: 588,  b: 810,   light: "day",     mode: "f2_cycle", concaveGain: 0.7 },
  { id: 4, a: 810,  b: 1085,  light: "day",     mode: "f3_gear",  concaveGain: 0.7 },
  { id: 5, a: 1085, b: 1352,  light: "golden",  mode: "fleet",    concaveGain: 0.7 },
  { id: 6, a: 1352, b: 1553,  light: "golden",  mode: "summary",  concaveGain: 0.7 },
  { id: 7, a: 1553, b: TOTAL, light: "golden",  mode: "finale",   concaveGain: 0.7 },
];

export const XFADE: Record<number, number> = {};
export const FLASH_AT = 326;
export const TRANS_AT = 1085;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2)
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const fisherAt = (id: number, t: number): FisherState => {
  const s = SHOTS[id - 1];
  const base: FisherState = {
    zone: "pier", fish1: 1, fish2: 1, fish3: 1, chest2Open: 0, netHaulK: 0,
    fleetCount: 0, showMorningSign: false, showMarketFeast: false, showMarketChest: false,
    showGearDisplay: false, f1HappyJob: false,
  };
  if (s.mode === "hook") {
    const fill = smooth((t - 6.8) / 2.6);
    return { ...base, zone: "pier", fish1: fill, fish2: fill, fish3: fill };
  }
  if (s.mode === "f1_cycle") {
    if (t >= EMPTY_MORNING_T) {
      return { ...base, zone: "pier", fish1: 0, fish2: 1, fish3: 1, showMorningSign: true };
    }
    return { ...base, zone: "market", fish1: 1, showMarketFeast: true };
  }
  if (s.mode === "f2_cycle") {
    const open = smooth((t - (CHEST_COIN_T - 0.3)) / 0.8);
    return { ...base, zone: "market", fish2: 1, chest2Open: open, showMarketChest: true };
  }
  if (s.mode === "f3_gear") {
    if (t < 30.2) {
      return { ...base, zone: "pier", fish1: 0, fish2: 1, fish3: 1 };
    }
    if (t < 33.4) {
      return { ...base, zone: "market", fish3: 1, showGearDisplay: true, fleetCount: 1 };
    }
    const haul = smooth((t - 33.55) / 1.8);
    return { ...base, zone: "boat", netHaulK: haul, fish3: 2 };
  }
  if (s.mode === "fleet") {
    const fl = t < 37.5 ? 2 : t < 39.2 ? 3 : 5;
    return { ...base, zone: "pier", fish1: 0, fish2: 1, fish3: fl >= 5 ? 3 : 2, fleetCount: fl, f1HappyJob: t >= OFFER_JOB_T + 0.5 };
  }
  if (s.mode === "summary") {
    return { ...base, zone: "pier", fish1: 0, fish2: 1, fish3: 3, chest2Open: 0.8, fleetCount: 5 };
  }
  return { ...base, zone: "pier", fish1: 0, fish2: 1, fish3: 3, chest2Open: 0.9, fleetCount: 5, f1HappyJob: true };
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

// Shot 1 (Hook + Equal Start): wide three fishermen on coastal dock -> gentle crane push-in onto baskets filling to 10 fish
const S1a = (f: number) => dolly([0.0, 2.35, -13.0], [0.0, 1.35, -1.8], pushK(f, 0, 0.0020), { fov: 46 });
const S1b = (f: number) => flyPath(
  [[0.0, 2.35, -13.0], [0.6, 2.1, -11.4], [0.0, 1.85, -10.2]],
  [[0.0, 1.35, -1.8], [0.0, 1.05, -1.5], [0.0, 0.95, -1.3]],
  f, 195, 326, { fovA: 46, fovB: 44, rollA: 0, rollB: 0.02 },
);

// Shot 2 (Fisherman 1: cook 2 -> sell 8 -> spend all on feast -> empty morning dock!):
const S2a = (f: number) => flyPath(
  [[4.0, 2.0, -9.2], [0.1, 2.1, -9.2], [-4.3, 2.05, -9.8]],
  [[4.0, 1.25, -1.4], [0.0, 1.3, -1.4], [-4.3, 1.2, -1.4]],
  f, 326, 512, { fovA: 44, fovB: 45 },
);
const S2b = (f: number) => dolly([1.8, 2.0, -10.2], [1.65, 1.35, -1.8], pushK(f, 512, 0.0024), { fov: 44, roll: -0.02 });

// Shot 3 (Fisherman 2: cook 2 -> sell 8 -> save in wooden chest -> repeat steadily!):
const S3a = (f: number) => flyPath(
  [[3.8, 2.0, -9.2], [0.0, 2.1, -9.2], [-4.0, 2.0, -9.4]],
  [[3.8, 1.25, -1.4], [0.0, 1.3, -1.4], [-4.1, 1.2, -1.4]],
  f, 588, 725, { fovA: 44, fovB: 42 },
);
const S3b = (f: number) => dolly([-4.4, 2.0, -8.8], [-4.1, 1.2, -1.4], pushK(f, 725, 0.0025), { fov: 42, roll: 0.015 });

// Shot 4 (Fisherman 3 Idea -> Buys Net & Boat -> Catches 20 fishes at sea!):
const S4a = (f: number) => dolly([-1.6, 2.0, -9.8], [-1.55, 1.45, -1.8], pushK(f, 810, 0.0025), { fov: 42 });
const S4b = (f: number) => flyPath(
  [[0.4, 2.1, -9.4], [-0.4, 2.1, -9.2], [-1.4, 2.2, -9.4]],
  [[0.2, 1.35, -1.4], [-0.4, 1.35, -1.4], [-1.2, 1.35, -1.4]],
  f, 906, 1002, { fovA: 44, fovB: 44 },
);
const S4c = (f: number) => flyPath(
  [[-1.8, 2.5, -8.4], [-1.2, 2.8, -9.6], [-0.5, 3.1, -10.8]],
  [[0.2, 1.3, 0.0], [0.0, 1.2, 0.2], [0.0, 1.0, 0.4]],
  f, 1002, 1085, { fovA: 44, fovB: 46, rollA: 0, rollB: 0.03 },
);

// Shot 5 (Bigger net -> more boats fleet reveal -> offers F1 a job!):
const S5a = (f: number) => flyPath(
  [[-1.6, 2.2, -9.8], [-0.5, 4.4, -12.6], [0.2, 6.2, -15.4]],
  [[-1.5, 1.4, -1.4], [-0.8, 1.8, 4.0], [0.0, 1.6, 6.0]],
  f, 1085, 1265, { fovA: 44, fovB: 48, rollA: 0, rollB: -0.025 },
);
const S5b = (f: number) => dolly([0.0, 2.15, -10.8], [0.0, 1.45, -1.6], pushK(f, 1265, 0.0025), { fov: 44 });

// Shot 6 (Summary sweep left-to-right: Pleasure F1 -> Security F2 -> Growth F3):
const S6a = (f: number) => flyPath(
  [[1.8, 2.0, -9.6], [0.0, 2.1, -9.8], [-1.9, 2.2, -10.4]],
  [[1.55, 1.35, -1.8], [0.0, 1.35, -1.8], [-1.55, 1.5, -1.6]],
  f, 1352, 1553, { fovA: 44, fovB: 46 },
);

// Shot 7 (Hero Harbor Business Finale): grand crane pullback showing all 3 fishermen + F3 fleet & lighthouse at sunset
const S7a = (f: number) => flyPath(
  [[0.0, 2.2, -11.6], [-0.4, 3.2, -13.6], [-0.8, 4.4, -15.4]],
  [[0.0, 1.45, -1.4], [-0.2, 1.6, 1.0], [-0.4, 1.8, 2.5]],
  f, 1553, TOTAL, { fovA: 46, fovB: 48, rollA: 0, rollB: -0.02 },
);

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 195, dur: 30, s: S1b }],
  2: [{ f: 326, s: S2a }, { f: 512, cut: true, s: S2b }],
  3: [{ f: 588, s: S3a }, { f: 725, dur: 22, s: S3b }],
  4: [{ f: 810, s: S4a }, { f: 906, cut: true, s: S4b }, { f: 1002, cut: true, s: S4c }],
  5: [{ f: 1085, s: S5a }, { f: 1265, dur: 24, s: S5b }],
  6: [{ f: 1352, s: S6a }],
  7: [{ f: 1553, s: S7a }],
};

// Impact flip-shakes (7 f decaying): net haul, boat reveal, chest lock
const KICKS: [number, number][] = [
  [CATCH_10_T, 0.7],
  [CHEST_COIN_T, 0.8],
  [CATCH_20_T, 1.2],
  [FLEET_GROW_T, 0.8],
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
  { f: 0,    cInf: 8 },  // Three fishermen crisp on harbor pier, village & lighthouse subtly soft
  { f: 326,  cInf: 10 }, // Market & feast track with soft village depth
  { f: 512,  cInf: 11 }, // Sad morning portrait crisp
  { f: 588,  cInf: 10 }, // F2 market -> savings chest
  { f: 810,  cInf: 12 }, // F3 idea close-up
  { f: 906,  cInf: 9 },  // Gear purchase
  { f: 1002, cInf: 6 },  // Boat hauling 20 fishes
  { f: 1085, cInf: 0 },  // High harbor fleet reveal wide sharp
  { f: 1265, cInf: 9 },  // Job offer two-shot crisp
  { f: 1352, cInf: 8 },  // Summary pan
  { f: 1553, cInf: 0 },  // Hero sunrise harbor finale sharp across fleet & lighthouse
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
