// Timeline & 3D physics of "Elisha Otis & The 1854 Safety Elevator", aligned word-for-word to voice/otis/words_clean.json.
// Duration: 59.564 s (1787 frames @ 30 fps). Uses Continuous Camera Follow (chase + Catmull-Rom flyPath) + WhipBlur.
import type { OtisLight } from "./lights";

export const FPS = 30;
export const TOTAL = 1787;
export const TOWER_H = 14.2; // Crystal Palace elevator hoist frame height (m)
export const CATWALK_Y = 7.4; // assistant rigging gallery height (waist/axe at ~8.7 m in clear view)
export const CITY_X = 120; // 1880s -> Manhattan skyscraper zone X offset (isolated from indoor exhibition hall)
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 4;
const lin = (pts: [number, number][], x: number) => {
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
    return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
  }
  return pts[pts.length - 1][1];
};

// ---------------- key word timings (seconds) ----------------
// Beat 3 unsafe freight drop: "rope snapped" (16.40 s = f492), "plunge" (17.80 s = f534 -> hits ground 18.76 s = f563)
export const DEMO_SNAP_T = 16.40;
export const DEMO_DROP0 = 16.85;
export const DEMO_HIT_T = 18.76;

// Beat 4 mechanism explainer: tight tension (27.3..31.0), "rope broke" (32.10 = f963), "spring released" (33.00 = f990), "locking" (33.78 = f1013)
export const MECH_BREAK_T = 32.10;
export const MECH_LOCK_T = 33.78;

// Beat 5 live 1854 demonstration: "cut" (39.98 = f1199), "rope" (40.28 = f1208),
// "dropped slightly" (41.28..42.02 = f1238..1260), "Then... suddenly stopped" (43.24..43.60 = f1297..1308)
export const AXE_CUT_T = 40.26;
export const LIVE_DROP0 = 40.92;
export const LIVE_STOP_T = 43.24;

export type ElevState = {
  platY: number;        // platform deck bottom Y (m)
  tension: number;      // 1 = taut lifting rope, 0 = cut / slack
  springBow: number;    // 0 = neutral, +1 = arched tight, -0.35 = sprung down
  catchLock: number;    // 0 = retracted inward (clear of rails), 1 = slammed outward into toothed rails
  ropeCut: boolean;     // true once severed above crosshead
  cutGap: number;       // separation (m) of upper snapped stub
  axeK: number;         // assistant axe strike 0 (raised) -> 1 (chopped through rope)
  crashDust: number;    // 0..1 crate plunge crash burst
  hasSafety: boolean;   // false in Beat 3 (old unsafe freight hoist), true elsewhere
  hasOtis: boolean;     // Otis on platform
  hasCargo: boolean;    // freight crates/barrels on platform
  passCabY: number;     // Beat 6 passenger elevator cab height (y)
  skyGrow: number;      // 0..1 skyscrapers rising in Beat 7
};

export type ShotMode = "hook" | "palace" | "unsafe" | "mech" | "live" | "passenger" | "skyline";
export type ShotDef = {
  id: number; a: number; b: number; light: OtisLight; mode: ShotMode;
  concaveGain: number; tau: (t: number) => number;
};

export const SHOTS: ShotDef[] = [
  { id: 1, a: 0,    b: 186,   light: "interior", mode: "hook",      concaveGain: 0,   tau: (t) => 38.2 + t },
  { id: 2, a: 186,  b: 326,   light: "interior", mode: "palace",    concaveGain: 0,   tau: (t) => t },
  { id: 3, a: 326,  b: 576,   light: "interior", mode: "unsafe",    concaveGain: 0,   tau: (t) => t },
  { id: 4, a: 576,  b: 1077,  light: "interior", mode: "mech",      concaveGain: 0,   tau: (t) => t },
  { id: 5, a: 1077, b: 1420,  light: "interior", mode: "live",      concaveGain: 0,   tau: (t) => t },
  { id: 6, a: 1420, b: 1594,  light: "day",      mode: "passenger", concaveGain: 0.7, tau: (t) => t },
  { id: 7, a: 1594, b: TOTAL, light: "golden",   mode: "skyline",   concaveGain: 0.7, tau: (t) => t },
];

export const XFADE: Record<number, number> = {};
export const FLASH_AT = 186;
export const TRANS_AT = 1420; // 6-frame warm white transition flash from Crystal Palace -> 1880s outdoor street (single WebGL context!)

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2)
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

const axeAt = (t: number) => {
  // wind up 0.25s early, brief hold, crisp strike at AXE_CUT_T (40.26 s = "cut the rope")
  if (t < AXE_CUT_T - 0.35) return 0.15;
  if (t < AXE_CUT_T - 0.14) return 0.15 * (1 - smooth((t - (AXE_CUT_T - 0.35)) / 0.21));
  if (t < AXE_CUT_T - 0.04) return 0; // held peak
  if (t < AXE_CUT_T + 0.04) return smooth((t - (AXE_CUT_T - 0.04)) / 0.08);
  return 1;
};

export const elevAt = (id: number, t: number): ElevState => {
  const s = SHOTS[id - 1], tau = s.tau(t);
  const base: ElevState = {
    platY: 0.4, tension: 1, springBow: 1, catchLock: 0, ropeCut: false, cutGap: 0,
    axeK: 0, crashDust: 0, hasSafety: true, hasOtis: false, hasCargo: true,
    passCabY: 2.0, skyGrow: 0,
  };
  if (s.mode === "hook") {
    // Tense hook suspension at 5.8 m; rope stays intact while descending along rope until quick chop tease at f=152 (t=5.07s)
    const hookCutT = 5.05;
    const hAxe = t < hookCutT - 0.35 ? 0.12 : t < hookCutT - 0.08 ? 0.12 * (1 - smooth((t - (hookCutT - 0.35)) / 0.27)) : smooth((t - (hookCutT - 0.06)) / 0.08);
    const cut = t >= hookCutT;
    return {
      ...base, platY: 5.8 - (cut ? 0.55 * smooth((t - hookCutT) / 0.55) : 0),
      tension: cut ? 0 : 1, springBow: cut ? -0.25 : 1, catchLock: cut ? 1 : 0,
      ropeCut: cut, cutGap: cut ? Math.min(2.4, (t - hookCutT) * 3.5) : 0, axeK: hAxe, hasOtis: true,
    };
  }
  if (s.mode === "palace") {
    return { ...base, platY: 0.5 + 0.3 * smooth((t - 7.5) / 2.5), hasOtis: false };
  }
  if (s.mode === "unsafe") {
    // Beat 3: early freight hoist rises to 6.8 m -> rope snaps at 16.40 -> plunges straight down hitting ground at 18.76
    let py = lin([[10.8, 0.8], [13.5, 5.2], [16.4, 6.8]], t);
    const snapped = t >= DEMO_SNAP_T;
    if (t >= DEMO_DROP0) {
      const u = clamp01((t - DEMO_DROP0) / (DEMO_HIT_T - DEMO_DROP0));
      py = 6.8 - 6.45 * (u * u);
    }
    const dust = t >= DEMO_HIT_T ? smooth((t - DEMO_HIT_T) / 0.12) * (1 - smooth((t - (DEMO_HIT_T + 0.3)) / 0.6)) : 0;
    return {
      ...base, platY: Math.max(0.35, py), tension: snapped ? 0 : 1, ropeCut: snapped,
      cutGap: snapped ? Math.min(4.5, (t - DEMO_SNAP_T) * 2.5) : 0,
      crashDust: dust, hasSafety: false, hasOtis: false,
    };
  }
  if (s.mode === "mech") {
    // Beat 4: closeup on crosshead at fixed height ~3.0 m while demonstrating tension -> rope broke -> spring locks
    const py = 3.0 + (t < MECH_BREAK_T ? 0.15 * Math.sin(t * 2.2) : -0.32 * smooth((t - MECH_BREAK_T) / 0.45));
    const tension = t < 27.2 ? smooth((t - 25.0) / 1.8) : t < MECH_BREAK_T ? 1 : 0;
    const lockU = smooth((t - (MECH_BREAK_T + 0.55)) / 0.22); // crisp release at "spring released" ~32.65..33.0
    const dropBump = t >= MECH_LOCK_T ? 0 : py;
    return {
      ...base,
      platY: t >= MECH_LOCK_T ? 2.68 : dropBump,
      tension,
      springBow: tension > 0.5 ? tension : -0.35 * lockU,
      catchLock: lockU,
      ropeCut: t >= MECH_BREAK_T,
      cutGap: t >= MECH_BREAK_T ? Math.min(2.2, (t - MECH_BREAK_T) * 2.4) : 0,
      hasOtis: true, hasCargo: false,
    };
  }
  if (s.mode === "live") {
    // Beat 5: raises to 6.0 m (f1084..1160) -> assistant axe cuts at 40.26 -> slight drop (6.0 -> 4.95) -> sudden stop at 43.24
    let py = lin([[35.9, 0.7], [38.9, 6.0], [LIVE_DROP0, 6.0]], t);
    if (t >= LIVE_DROP0 && t < LIVE_STOP_T) {
      const u = clamp01((t - LIVE_DROP0) / 1.15); // drops over ~1.15 s ("The platform dropped slightly")
      py = 6.0 - 1.05 * Math.min(1, u * (2 - u));
    } else if (t >= LIVE_STOP_T) {
      py = 4.95;
    }
    const tension = t < AXE_CUT_T ? 1 : 0;
    const lockU = t < LIVE_DROP0 + 0.85 ? 0 : smooth((t - (LIVE_DROP0 + 0.85)) / 0.16);
    const springBow = tension > 0.5 ? 1 : 1 - 1.35 * clamp01((t - AXE_CUT_T) / 0.95);
    return {
      ...base, platY: py, tension, springBow, catchLock: t >= LIVE_STOP_T - 0.08 ? 1 : lockU,
      ropeCut: t >= AXE_CUT_T, cutGap: t >= AXE_CUT_T ? Math.min(4.2, (t - AXE_CUT_T) * 2.8) : 0,
      axeK: axeAt(t), hasOtis: true, hasCargo: true,
    };
  }
  if (s.mode === "passenger") {
    const py = 1.6 + 11.5 * smooth((t - 47.4) / 5.4);
    return { ...base, passCabY: py, skyGrow: 0 };
  }
  // Beat 7: skyline finishes rising by 55.6s ("into the sky") so final 4s crown Otis atop Manhattan!
  const grow = smooth((t - 53.1) / 2.5);
  return { ...base, passCabY: 16.0 + 38.0 * grow, skyGrow: grow, hasOtis: true };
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
const T = (f: number) => f / FPS;
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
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
  { rate = 0.002, punch = 0, punchFrames = 30, fov = 40, roll = 0 } = {},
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

// Shot 1 (Hook): front-right framing showing Assistant (+x screen left) swinging axe RIGHT into center rope (x=0)!
const S1a = (f: number) => dolly([1.15, 8.85, -6.5], [1.0, 8.45, -0.15], pushK(f, 0, 0.002), { fov: 44, roll: -0.025 });
const S1b = (f: number) => flyPath(
  [[1.15, 8.85, -6.5], [0.2, 7.8, -8.2], [-0.8, 6.9, -9.8]],
  [[1.0, 8.45, -0.15], [0.1, 7.1, 0], [-0.2, 6.4, 0]],
  f, 34, 125, { fovA: 44, fovB: 44, rollA: -0.025, rollB: 0.03 },
);
const S1c = (f: number) => dolly([-1.2, 4.6, -11.4], [0, 6.1, 0], pushK(f, 125, 0.003, 0.006, 35), { fov: 46, roll: 0.05 });

// Shot 2 (Crystal Palace): continuous crane descent from high iron glass skylight ribs down to the exhibition crowd
const S2a = (f: number) => flyPath(
  [[7.5, 13.0, -21.0], [4.5, 7.2, -18.5], [1.2, 2.4, -15.2]],
  [[0, 7.2, 4], [0, 4.2, 1], [0, 2.5, 0]],
  f, 186, 326, { fovA: 48, fovB: 44 },
);

// Shot 3 (Unsafe Freight Hoist): follow rising heavy load -> chase plunging platform straight down!
const S3_load = (f: number): V3 => [0, elevAt(3, T(f)).platY + 1.0, 0];
const S3a = (f: number) => chase(S3_load, f, 326, [5.4, 0.6, -7.8], { rate: 0.0022, fov: 40 });
const S3b = (f: number) => chase(S3_load, f, 480, [-4.2, 0.4, -6.5], { rate: 0.002, fov: 42, roll: -0.04 });

// Shot 4 (Safety Mechanism): Otis portrait -> full crosshead width (7.8m @ 42 deg = +-1.69m) showing BOTH rails + catches + spring
const S4a = (f: number) => dolly([-2.1, 4.3, -4.8], [-0.35, 4.25, 0.1], pushK(f, 576, 0.0025), { fov: 36 });
const S4b = (f: number) => {
  const py = elevAt(4, T(f)).platY;
  return dolly([0.0, py + 2.48, -7.8], [0, py + 2.42, 0], pushK(f, 695, 0.0012), { fov: 42 });
};
const S4c = (f: number) => {
  const py = elevAt(4, T(f)).platY;
  return dolly([0.0, py + 2.50, -7.6], [0, py + 2.40, 0], pushK(f, 825, 0.0012, 0.0025, 25), { fov: 42, roll: 0.02 });
};

// Shot 5 (Live 1854 Demo): chase rising Otis -> whip up to assistant axe cut -> chase falling platform -> hero wide reveal over spectators
const S5_otis = (f: number): V3 => {
  const py = elevAt(5, T(f)).platY;
  return [-0.25, py + 1.4, 0];
};
const S5a = (f: number) => chase(S5_otis, f, 1077, [-2.6, 0.25, -6.8], { rate: 0.002, fov: 42 });
const S5b = (f: number) => dolly([1.15, 8.85, -6.5], [1.0, 8.45, -0.15], pushK(f, 1170, 0.002, 0.004, 22), { fov: 44, roll: -0.025 });
const S5c = (f: number) => chase(S5_otis, f, 1218, [2.4, 0.2, -6.4], { rate: 0.0018, fov: 42, roll: 0.035 });
const S5d = (f: number) => flyPath(
  [[2.4, 5.2, -6.4], [0.5, 2.6, -12.0], [-0.8, 2.0, -16.8]],
  [[-0.2, 5.5, 0], [0, 3.8, 0], [0, 3.2, 0]],
  f, 1325, 1420, { fovA: 42, fovB: 48, rollA: 0.035, rollB: 0 },
);

// Shot 6 (Passenger Transformation): outdoor 1880s commercial facade, chase glass passenger cab ascending
const S6_cab = (f: number): V3 => [CITY_X, elevAt(6, T(f)).passCabY + 1.2, 0];
const S6a = (f: number) => chase(S6_cab, f, 1420, [4.5, 0.4, -17.0], { rate: 0.002, fov: 44 });

// Shot 7 (Skyscrapers Reaching Into the Sky): continuous golden pull-out crane ascending above the Manhattan skyline!
const S7a = (f: number) => {
  const g = elevAt(7, T(f)).skyGrow;
  const roofY = 16 + 38 * g;
  return flyPath(
    [[CITY_X + 4.5, 16.5, -17.0], [CITY_X + 14.0, 34.0, -34.0], [CITY_X + 7.5, roofY + 1.6, -18.5]],
    [[CITY_X, 16.0, 0], [CITY_X + 1, 32.0, 4], [CITY_X - 0.5, roofY + 2.6, 2]],
    f, 1594, TOTAL, { fovA: 44, fovB: 48, rollA: 0, rollB: -0.03 },
  );
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 34, dur: 91, s: S1b }, { f: 125, dur: 26, s: S1c }],
  2: [{ f: 186, s: S2a }],
  3: [{ f: 326, s: S3a }, { f: 480, dur: 22, s: S3b }],
  4: [{ f: 576, s: S4a }, { f: 685, dur: 26, s: S4b }, { f: 825, dur: 24, s: S4c }],
  5: [
    { f: 1077, s: S5a },
    { f: 1166, dur: 18, s: S5b }, // brisk whip pan from rising Otis up to assistant swinging axe (triggers WhipBlur cleanly)
    { f: 1216, dur: 14, s: S5c }, // snap whip down back onto Otis as rope severs & platform drops slightly
    { f: 1320, dur: 24, s: S5d },
  ],
  6: [{ f: 1420, s: S6a }],
  7: [{ f: 1594, s: S7a }],
};

// Impact flip-shakes (7 f decaying): Beat 3 ground slam, Beat 4 mechanism lock, Beat 5 axe cut & sudden rail catch
const KICKS: [number, number][] = [
  [DEMO_SNAP_T, 0.8],
  [DEMO_HIT_T, 1.7],
  [MECH_LOCK_T, 1.1],
  [AXE_CUT_T, 1.1],
  [LIVE_STOP_T, 1.6],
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
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};
export const isCutFrame = (id: number, f: number) => (CAMS[id] ?? []).some((k) => k.cut && k.f === Math.round(f));
export const keyEnd = (id: number, f: number) => {
  let e = 0;
  for (const k of CAMS[id]) if (f >= k.f) e = k.f + (k.cut ? 0 : k.dur ?? 24);
  return Math.max(f, e);
};

// ---------------- DOF + foreground framing ----------------
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0,    cInf: 13 }, // Hook axe & rope sharp, Crystal Palace vaulted ceiling soft
  { f: 186,  cInf: 0 },  // Establishing crane sharp across full exhibition hall
  { f: 326,  cInf: 8 },  // Freight hoist soft hall background
  { f: 576,  cInf: 14 }, // Otis portrait & crosshead spring close-ups strong bokeh
  { f: 1077, cInf: 9 },  // Live demo: Otis sharp, crowd/arches gently separated
  { f: 1166, cInf: 12 }, // Assistant axe cut close-up
  { f: 1216, cInf: 9 },  // Otis drop & sudden catch stop
  { f: 1325, cInf: 5 },  // Hero pull-back over cheering spectators
  { f: 1420, cInf: 7 },  // Outdoor passenger cab
  { f: 1594, cInf: 0 },  // Rising Manhattan skyscrapers crane wide sharp
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
