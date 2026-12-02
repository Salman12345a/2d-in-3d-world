// Timeline of the 1940 Tacoma Narrows Bridge ("Galloping Gertie") short, timed to voice/words.json (68.62 s, 2059 frames).
// Story physics: vertical wave bounce (July-Oct 1940), 45-degree torsional aeroelastic flutter (Nov 7, 1940),
// hanger snap & center-span collapse into Puget Sound, fan+paper flutter analogy, and open-truss rebuild.
export const FPS = 30;
export const TOTAL = 2059;
export const D0 = 8.0; // bank top + deck height above Puget Sound (m)
export const HALF = 30; // steel towers at z = +-30, main span 60 m, side anchorages at +-44
export const PARK: V3 = [70, D0, -75]; // park lawn for the fan + paper flutter demo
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

// ---------------- story physics (tau = story time in seconds) ----------------
// 13.4s..26.1s: vertical bouncing waves ("Galloping Gertie")
// 26.2s..37.4s: 45-deg torsional flutter (0.785 rad)
// SNAP = 37.38 ("rips from its cables"), DROP0 = 37.90, DROP1 = 38.94 ("plunges into Puget Sound")
export const SNAP = 37.38, DROP0 = 37.85, DROP1 = 38.60;
export const DROP_H = 9.2;

export const bounceAmp = (tau: number) =>
  lin([[13.2, 0], [14.8, 0.35], [16.5, 0.95], [21.5, 1.1], [26.2, 1.15], [28.6, 0.25], [30.0, 0.15], [SNAP, 0.15], [SNAP + 0.3, 0]], tau);

export const twistAmp = (tau: number) =>
  lin([[26.0, 0], [28.6, 0.12], [29.8, 0.58], [31.0, 0.785], [36.5, 0.80], [SNAP, 0.80], [SNAP + 0.3, 0.15]], tau);

/** vertical wave shape along span: 1.5 wavelengths across the main span so cars vanish into dips */
export const waveShape = (z: number, tau: number) => {
  if (Math.abs(z) >= HALF) return 0;
  const env = Math.sin((Math.PI * (z + HALF)) / (2 * HALF));
  return env * Math.sin((3 * Math.PI * z) / (2 * HALF) - tau * 3.8) * bounceAmp(tau);
};

/** torsional flutter mode: antisymmetric twist (peak at +-HALF/2, node at 0 & towers), +-45 deg (0.785 rad) */
export const twistAt = (z: number, b: BridgeState) => {
  if (Math.abs(z) >= HALF) return 0;
  const mode = Math.sin((Math.PI * z) / HALF); // 2-node torsional wave like the 1940 film
  return b.twist * mode * Math.sin(b.tPhase);
};

/** center span drops cleanly between z = -22 and +22 while side spans stay standing */
export const dropW = (z: number) => {
  const a = Math.abs(z);
  if (a >= 24) return 0;
  return smooth((24 - a) / 5);
};
export const dropU = (tau: number) => (tau < DROP0 ? 0 : Math.min(1, ((tau - DROP0) / (DROP1 - DROP0)) ** 2));

export type BridgeState = {
  bounce: number; twist: number; tPhase: number; wPhase: number;
  drop: number; snap: number; collapsed: boolean; truss: boolean;
};

export const deckY = (z: number, b: BridgeState) => {
  if (b.truss) return D0;
  const env = Math.abs(z) < HALF ? Math.sin((Math.PI * (z + HALF)) / (2 * HALF)) : 0;
  const w = env * Math.sin((3 * Math.PI * z) / (2 * HALF) - b.wPhase) * b.bounce;
  return D0 + w - b.drop * DROP_H * dropW(z);
};

export const deckSurfaceY = (x: number, z: number, b: BridgeState) =>
  deckY(z, b) + x * Math.sin(twistAt(z, b));

// ---------------- shots ----------------
export type Light = "day" | "golden";
export type Crowd =
  | "hook"
  | "setting"
  | "engineer"
  | "waves"
  | "seasick"
  | "thrill"
  | "flutter"
  | "leonard"
  | "collapse"
  | "bank_safe"
  | "professor"
  | "flutter_golden"
  | "fan_demo"
  | "wing_plate"
  | "truss_rule"
  | "rebuilt_final";

export type ShotDef = {
  id: number; a: number; b: number; light: Light; crowd: Crowd;
  tau: (t: number) => number; towns?: boolean; truss?: boolean; wind?: number;
};

export const SHOTS: ShotDef[] = [
  { id: 1,  a: 0,    b: 111,  light: "day",    crowd: "hook",           tau: (t) => 33.8 + t, wind: 1.0 },
  { id: 2,  a: 111,  b: 263,  light: "day",    crowd: "setting",        tau: (t) => t, towns: true, wind: 0.15 },
  { id: 3,  a: 263,  b: 403,  light: "day",    crowd: "engineer",       tau: (t) => t, wind: 0.15 },
  { id: 4,  a: 403,  b: 525,  light: "day",    crowd: "waves",          tau: (t) => t, wind: 0.45 },
  { id: 5,  a: 525,  b: 647,  light: "day",    crowd: "seasick",        tau: (t) => t, wind: 0.5 },
  { id: 6,  a: 647,  b: 784,  light: "day",    crowd: "thrill",         tau: (t) => t, wind: 0.55 },
  { id: 7,  a: 784,  b: 952,  light: "day",    crowd: "flutter",        tau: (t) => t, wind: 1.0 },
  { id: 8,  a: 952,  b: 1085, light: "day",    crowd: "leonard",        tau: (t) => t, wind: 1.0 },
  { id: 9,  a: 1085, b: 1195, light: "day",    crowd: "collapse",       tau: (t) => t, wind: 1.0 },
  { id: 10, a: 1195, b: 1276, light: "day",    crowd: "bank_safe",      tau: (t) => t, wind: 0.4 },
  { id: 11, a: 1276, b: 1430, light: "day",    crowd: "professor",      tau: (t) => t, wind: 0.4 },
  { id: 12, a: 1430, b: 1532, light: "golden", crowd: "flutter_golden", tau: (t) => t - 14.5, wind: 0.85 },
  { id: 13, a: 1532, b: 1700, light: "golden", crowd: "fan_demo",       tau: (t) => t, wind: 0.6 },
  { id: 14, a: 1700, b: 1806, light: "golden", crowd: "wing_plate",     tau: (t) => t - 24.0, wind: 0.95 },
  { id: 15, a: 1806, b: 1941, light: "day",    crowd: "truss_rule",     tau: (t) => t, truss: true, wind: 0.1 },
  { id: 16, a: 1941, b: TOTAL,light: "day",    crowd: "rebuilt_final",  tau: (t) => t, towns: true, truss: true, wind: 0.1 },
];

export const XFADE: Record<number, number> = { 10: 6, 12: 8, 13: 8, 14: 8, 15: 8 };
export const FLASH_AT = 111;

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2)
      return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};

export const bridgeState = (id: number, t: number): BridgeState => {
  const s = SHOTS[id - 1];
  const tau = s.tau(t);
  if (s.truss) return { bounce: 0, twist: 0, tPhase: 0, wPhase: 0, drop: 0, snap: 0, collapsed: false, truss: true };
  if (id === 10 || id === 11) return { bounce: 0, twist: 0, tPhase: 0, wPhase: 0, drop: 1, snap: 1, collapsed: true, truss: false };
  if (id === 12 || id === 14) {
    return { bounce: 0.15, twist: 0.72, tPhase: t * 3.6, wPhase: t * 3.8, drop: 0, snap: 0, collapsed: false, truss: false };
  }
  if (id === 13) return { bounce: 0, twist: 0, tPhase: 0, wPhase: 0, drop: 0, snap: 0, collapsed: false, truss: false };
  const drop = id === 9 ? dropU(tau) : 0;
  const snap = id === 9 ? clamp01((tau - SNAP) / 0.55) : 0;
  return {
    bounce: bounceAmp(tau),
    twist: twistAmp(tau),
    tPhase: tau * 3.6,
    wPhase: tau * 3.8,
    drop,
    snap,
    collapsed: id === 9 && tau >= DROP1,
    truss: false,
  };
};

// ---------------- camera ----------------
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
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 30) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rolled = (s: (f: number) => Shot, roll: number) => (f: number): Shot => ({ ...s(f), roll });

// Shot 1: Hook — twisting 3/4 view -> close on twisting plate girder -> snap punch
const S1a = (f: number) => dolly([13, D0 + 4.5, -24], [0, D0 + 0.8, 8], pushK(f, 0, 0.0025), { fov: 44, roll: -0.05 });
const S1b = (f: number) => dolly([7.8, D0 + 2.2, -16], [0, D0 + 0.5, 4], pushK(f, 28, 0.003, 0.006, 25), { fov: 38, roll: 0.06 });

// Shot 2: July 1940 aerial establishing Tacoma Narrows Bridge & cheering crowd
const S2a = (f: number) => zoom([22, D0 + 11, -56], [0, D0 + 2, 4], 44, pushK(f, 111, 0.002));
const S2b = (f: number) => zoom([14, D0 + 7.5, -44], [0, D0 + 1.5, 10], 42, pushK(f, 175, 0.002, 0.005, 30));

// Shot 3: Leon Moisseiff with blueprint on bank -> low close-up on skinny 8-ft solid side plate
const S3a = (f: number) => dolly([-4.4, D0 + 1.65, -40.2], [-5.4, D0 + 1.35, -34.5], pushK(f, 263, 0.0025), { fov: 38 });
const S3b = (f: number) => dolly([6.8, D0 - 0.5, -18], [2.4, D0 - 0.6, -4], pushK(f, 330, 0.003, 0.006, 30), { fov: 36 });

// Shot 4: Side view of deck rippling into ocean waves
const S4a = (f: number) => dolly([22, D0 + 3.2, 2], [0, D0 + 0.5, 2], pushK(f, 403, 0.002), { fov: 42 });
const S4b = (f: number) => dolly([14.5, D0 + 1.8, -6], [0, D0 + 0.3, -2], pushK(f, 462, 0.002, 0.005, 30), { fov: 38, roll: -0.03 });

// Shot 5: Low roadway — cars vanishing into dips & seasick driver close-up
const S5a = (f: number) => dolly([1.4, D0 + 1.4, -22], [0, D0 + 0.8, 12], pushK(f, 525, 0.0025), { fov: 38 });
const S5b = (f: number) => dolly([3.6, D0 + 1.65, -14.5], [0.8, D0 + 1.25, -10.5], pushK(f, 568, 0.0025), { fov: 34, roll: 0.04 });

// Shot 6: Thrill-seekers at toll approach & waving on the undulating roller-coaster deck
const S6a = (f: number) => dolly([-3.2, D0 + 1.75, -39.5], [-1.2, D0 + 1.45, -33.0], pushK(f, 647, 0.0025), { fov: 38 });
const S6b = (f: number) => dolly([2.2, D0 + 2.3, -22], [0, D0 + 1.1, 4], pushK(f, 705, 0.0025, 0.005, 28), { fov: 42, roll: -0.05 });

// Shot 7: Nov 7th 42-mph gale — switches from vertical bounce to 45-deg torsional twist
const S7a = (f: number) => dolly([14, D0 + 3.8, -28], [0, D0 + 0.8, 2], pushK(f, 784, 0.0025), { fov: 42, roll: -0.04 });
const S7b = (f: number) => dolly([2.4, D0 + 3.1, -28.0], [0, D0 + 0.7, 6], pushK(f, 862, 0.0025, 0.005, 28), { fov: 42, roll: 0.07 });

// Shot 8: Reporter Leonard Coatsworth crawling off past his tilted car
const S8a = (f: number) => dolly([-1.6, D0 + 1.75, -24.5], [-0.2, D0 + 0.85, -16.5], pushK(f, 952, 0.002), { fov: 42, roll: -0.04 });
const S8b = (f: number) => dolly([1.4, D0 + 1.45, -25.8], [-0.4, D0 + 0.75, -18.5], pushK(f, 1010, 0.0025), { fov: 40, roll: 0.04 });

// Shot 9: Hanger snap -> wide aerial rip -> water impact splash
const S9a = (f: number) => dolly([5.2, D0 + 4.4, -14.5], [3.0, D0 + 3.8, -10.5], pushK(f, 1085, 0.003, 0.006, 20), { fov: 34 });
const S9b = (f: number) => dolly([18, D0 + 10, -34], [0, D0 - 1.5, -2], pushK(f, 1118, 0.002), { fov: 44, roll: -0.04 });
const S9c = (f: number) => dolly([16, 4.2, -26], [0, 1.8, -4], pushK(f, 1152, 0.0025), { fov: 44 });

// Shot 10: Relieved drivers + Leonard safe on the bank
const S10a = (f: number) => dolly([-2.5, D0 + 1.55, -40.8], [-4.2, D0 + 1.15, -34.0], pushK(f, 1190, 0.0025), { fov: 38 });

// Shot 11: Prof. Farquharson filming with 16mm camera + holding wind-tunnel study
const S11a = (f: number) => dolly([7.8, D0 + 1.75, -40.2], [5.8, D0 + 1.35, -33.2], pushK(f, 1276, 0.002), { fov: 40 });
const S11b = (f: number) => dolly([7.0, D0 + 1.65, -38.2], [5.8, D0 + 1.45, -33.2], pushK(f, 1345, 0.0025), { fov: 36 });

// Shot 12: Golden hour backlit torsional flutter ("aeroelastic flutter")
const S12a = (f: number) => zoom([16, D0 + 4.8, -38], [0, D0 + 1.2, 4], 42, pushK(f, 1424, 0.002));

// Shot 13: Golden hour park — character holding fluttering strip of paper in front of spinning fan
const S13a = (f: number) => dolly([PARK[0] + 0.12, D0 + 1.95, PARK[2] - 6.6], [PARK[0] + 0.12, D0 + 1.35, PARK[2]], pushK(f, 1526, 0.002), { fov: 44 });
const S13b = (f: number) => dolly([PARK[0] + 0.12, D0 + 1.75, PARK[2] - 5.7], [PARK[0] + 0.12, D0 + 1.35, PARK[2]], pushK(f, 1608, 0.002, 0.004, 25), { fov: 44, roll: 0.02 });

// Shot 14: Golden hour low close-up on solid plate girder acting like a wing
const S14a = (f: number) => dolly([7.2, D0 - 0.8, -16], [2.2, D0 - 0.4, -3], pushK(f, 1694, 0.003), { fov: 36, roll: -0.05 });

// Shot 15: Day — Wind-tunnel & open-truss sign + engineer, then glide onto bulky open-truss bridge
const S15a = (f: number) => dolly([2.7, D0 + 1.65, -39.2], [2.7, D0 + 1.42, -31.8], pushK(f, 1800, 0.002), { fov: 42 });
const S15b = (f: number) => dolly([11.5, D0 + 0.4, -22], [0, D0 - 1.3, -2], pushK(f, 1872, 0.0025), { fov: 40 });

// Shot 16: Rebuilt steady open-truss bridge with cars + crane pull-out to the end
const S16a = (f: number) => dolly([2.5, D0 + 2.2, -22], [0, D0 + 1.2, 4], pushK(f, 1941, 0.002), { fov: 40 });
const CRANE: V3[] = [[4, D0 + 7, -30], [22, D0 + 13, -52], [0, D0 + 1.5, 4]];
const S16b = (f: number): Shot => {
  const a = S16a(1985), s = glide((f - 1985) / (TOTAL - 1985)), r = 1 - s, [C, B, L] = CRANE;
  return {
    pos: [0, 1, 2].map((i) => r * r * a.pos[i] + 2 * s * r * C[i] + s * s * B[i]) as V3,
    look: [0, 1, 2].map((i) => a.look[i] + (L[i] - a.look[i]) * s) as V3,
    fov: (a.fov ?? 40) + (44 - (a.fov ?? 40)) * s,
    roll: 0,
  };
};

const CAMS: Record<number, Key[]> = {
  1: [{ f: 0, s: S1a }, { f: 28, dur: 24, s: S1b }],
  2: [{ f: 111, s: S2a }, { f: 175, dur: 24, s: S2b }],
  3: [{ f: 263, s: S3a }, { f: 330, cut: true, s: S3b }],
  4: [{ f: 403, s: S4a }, { f: 462, dur: 24, s: S4b }],
  5: [{ f: 525, s: S5a }, { f: 568, cut: true, s: S5b }, { f: 605, dur: 20, s: rolled(S5b, -0.03) }],
  6: [{ f: 647, s: S6a }, { f: 705, cut: true, s: S6b }],
  7: [{ f: 784, s: S7a }, { f: 862, cut: true, s: S7b }],
  8: [{ f: 952, s: S8a }, { f: 1010, dur: 22, s: S8b }],
  9: [{ f: 1085, s: S9a }, { f: 1118, cut: true, s: S9b }, { f: 1152, cut: true, s: S9c }],
  10: [{ f: 1190, s: S10a }],
  11: [{ f: 1276, s: S11a }, { f: 1345, dur: 22, s: S11b }],
  12: [{ f: 1424, s: S12a }],
  13: [{ f: 1526, s: S13a }, { f: 1608, dur: 22, s: S13b }],
  14: [{ f: 1694, s: S14a }],
  15: [{ f: 1800, s: S15a }, { f: 1872, cut: true, s: S15b }],
  16: [{ f: 1941, s: S16a }, { f: 1985, dur: 28, s: S16b }],
};

// Impact kicks (7-frame decaying flip-shakes)
const KICKS: [number, number][] = [[SNAP, 1.3], [DROP1, 1.8], [2.90, 0.9]];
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

export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 6 },
  { f: 111, cInf: 0 },     // July 1940 aerial: sharp
  { f: 263, cInf: 12 },    // Moisseiff MS
  { f: 330, cInf: 8 },     // 8-ft plate close-up
  { f: 403, cInf: 0 },     // wave wide
  { f: 525, cInf: 8 },     // cars dipping
  { f: 568, cInf: 13 },    // seasick driver CU
  { f: 647, cInf: 10 },    // toll thrill-seekers
  { f: 705, cInf: 0 },     // roller coaster ride
  { f: 784, cInf: 0 },     // Nov 7 torsional flutter
  { f: 952, cInf: 10 },    // Leonard crawling
  { f: 1085, cInf: 12 },   // hanger snap
  { f: 1118, cInf: 0 },    // collapse + splash wide
  { f: 1195, cInf: 12 },   // safe on bank
  { f: 1276, cInf: 12 },   // Prof Farquharson
  { f: 1430, cInf: 5 },    // golden flutter
  { f: 1532, cInf: 8 },    // fan + paper in park
  { f: 1700, cInf: 8 },    // solid plate wing
  { f: 1806, cInf: 10 },   // wind-tunnel sign
  { f: 1872, cInf: 0 },    // open truss + crane out
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};

export type Fg = { a: number; b: number; kit: string; pos: V3; s?: number; yaw?: number };
export const FOREGROUND: Fg[] = [
  { a: 1532, b: 1700, kit: "plant_bushDetailed", pos: [PARK[0] + 1.5, D0, PARK[2] - 3.3], s: 1.0, yaw: 0.3 },
];
