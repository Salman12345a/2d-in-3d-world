// Continuous Cut-Free 3D Camera & Choreography for "The Barren Field & The Roadside Inn" (`clever`).
// 1,428 frames @ 30 fps (47.60 s), synced word-for-word to voice/clever/words_clean.json.
// Zero hard cuts, zero static holds >= 4f, strict silence-only 6f whip windows, >= 0.85 m wall/portal clearance.

export const FPS = 30;
export const TOTAL = 1428;

export type V3 = [number, number, number];
export type CamSample = { pos: V3; look: V3; roll: number; fov: number };
export type MoodWeights = { day: number; golden: number; twilight: number };
export type CharState = {
  id: string;
  pos: V3;
  dir: [number, number];
  mode: string;
  expr: string;
  prop?: string;
  walkPhase: number;
  blink: number;
  headTilt: number;
  tilt: number;
  swing: number;
  visible: boolean;
};
export type CartState = {
  x: number;
  z: number;
  yaw: number;
  wheelSpin: number;
  visible: boolean;
};
export type WorldAnimState = {
  highwayProgress: number;
  furnitureScale: number;
  innProgress: number;
  crateSignMode: "sale" | "inn";
  cartPhase: number;
};

// ---------------- Math & Spline Helpers ----------------
export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
export const smooth = (x: number): number => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpV3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];
const norm2 = (dx: number, dz: number): [number, number] => {
  const l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
};

type ScalarKey = { f: number; v: number };
type VecKey = { f: number; v: V3 };

/** Time-aware C1 cubic Hermite spline with damped slopes to isolate 6f whips and prevent corner overshoot. */
function evalHermite1D(keys: ScalarKey[], f: number): number {
  const n = keys.length;
  if (f <= keys[0].f) return keys[0].v;
  if (f >= keys[n - 1].f) return keys[n - 1].v;

  let i = 0;
  while (i + 1 < n - 1 && f >= keys[i + 1].f) i++;

  const slopeAt = (k: number): number => {
    if (k <= 0) return (keys[1].v - keys[0].v) / Math.max(1, keys[1].f - keys[0].f);
    if (k >= n - 1) return (keys[n - 1].v - keys[n - 2].v) / Math.max(1, keys[n - 1].f - keys[n - 2].f);
    const h0 = Math.max(1, keys[k].f - keys[k - 1].f);
    const h1 = Math.max(1, keys[k + 1].f - keys[k].f);
    const d0 = (keys[k].v - keys[k - 1].v) / h0;
    const d1 = (keys[k + 1].v - keys[k].v) / h1;
    if (d0 * d1 <= 0) return 0;
    const raw = (d0 * h1 + d1 * h0) / (h0 + h1);
    const lim = 2.0 * Math.min(Math.abs(d0), Math.abs(d1));
    return Math.sign(raw) * Math.min(Math.abs(raw), lim);
  };

  const t0 = keys[i].f;
  const t1 = keys[i + 1].f;
  const h = Math.max(1, t1 - t0);
  const u = (f - t0) / h;
  const u2 = u * u;
  const u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;
  return h00 * keys[i].v + h10 * h * slopeAt(i) + h01 * keys[i + 1].v + h11 * h * slopeAt(i + 1);
}

function evalHermiteV3(keys: VecKey[], f: number): V3 {
  return [
    evalHermite1D(keys.map((k) => ({ f: k.f, v: k.v[0] })), f),
    evalHermite1D(keys.map((k) => ({ f: k.f, v: k.v[1] })), f),
    evalHermite1D(keys.map((k) => ({ f: k.f, v: k.v[2] })), f),
  ];
}

// ---------------- Unified Terrain & Spatial Anchors (CONTRACT.md Section 2) ----------------
export const groundAt = (_x: number, _z: number): number => 0;

// Zone Anchors:
// Zone A (Dry Barren Field): x in [-6..+8], z in [+4..+18] ("FOR SALE" post [3.6, 0, 12.2], tree [8.2, 0, 14.5])
// Zone B (Hero's Cottage): x in [-15.5..-8.2], z in [+0.5..+7.5], East Archway [-8.2, 0, +4.0] (w=3.0, h=3.2)
// Zone C (Road & Markets): z = -5.5, West Market [-20, 0, -8.5], East Market [+20, 0, -8.5]
// Zone D (Wayfarer's Inn): centered [2.5, 0, +9.5], front terrace z ~ +4.0..+6.4, parked wagons z = +1.5

const HERO_COTTAGE_ARCH: V3 = [-8.2, 1.55, 4.0];
const ROAD_Z = -5.5;
const INN_CENTER: V3 = [2.5, 0.0, 9.5];

// ---------------- Lighting Moods & World Animations ----------------
export function moodAt(f: number): MoodWeights {
  if (f <= 605) return { day: 1, golden: 0, twilight: 0 };
  if (f < 618) {
    const u = smooth((f - 605) / 13);
    return { day: 1 - 0.70 * u, golden: 0, twilight: 0.70 * u };
  }
  if (f <= 880) return { day: 0.30, golden: 0, twilight: 0.70 };
  if (f < 892) {
    const u = smooth((f - 880) / 12);
    return { day: 0.30 + 0.70 * u, golden: 0, twilight: 0.70 * (1 - u) };
  }
  if (f <= 1230) return { day: 1, golden: 0, twilight: 0 };
  if (f < 1244) {
    const u = smooth((f - 1230) / 14);
    return { day: 1 - u, golden: u, twilight: 0 };
  }
  return { day: 0, golden: 1, twilight: 0 };
}

export function worldAnimAt(f: number): WorldAnimState {
  const highwayProgress = f < 888 ? 0 : f < 1005 ? smooth((f - 888) / 117) : 1;
  const furnitureScale = f < 700 ? 1 : f < 765 ? 1 - smooth((f - 700) / 65) : 0;
  const innProgress = f < 1236 ? 0 : f < 1310 ? smooth((f - 1236) / 74) : 1;
  const crateSignMode: "sale" | "inn" = f < 1236 ? "sale" : "inn";
  const cartPhase = (f / FPS) * 0.45;
  return { highwayProgress, furnitureScale, innProgress, crateSignMode, cartPhase };
}

export function sparkleAt(f: number): Array<{ pos: V3; scale: number; rot: number }> {
  const out: Array<{ pos: V3; scale: number; rot: number }> = [];
  const pushGlint = (pos: V3, baseScale: number, phase: number, speed = 0.20) => {
    const s = Math.max(0, Math.sin(f * speed + phase));
    if (s > 0.15) out.push({ pos, scale: baseScale * s, rot: f * 0.06 + phase });
  };

  if (f <= 115) {
    pushGlint([0.05, 1.15, 10.25], 0.45, 0.3);
  }
  if (f >= 505 && f <= 585) {
    pushGlint([1.15, 1.12, 8.95], 0.56, 0.7, 0.24);
    pushGlint([0.95, 1.02, 9.05], 0.42, 2.2, 0.24);
  }
  if (f >= 1008 && f <= 1065) {
    const env = smooth((f - 1008) / 14) * (1 - smooth((f - 1045) / 20));
    if (env > 0.05) {
      out.push({ pos: [2.45, 1.72, 2.15], scale: 0.75 * env, rot: f * 0.10 });
      out.push({ pos: [2.15, 1.55, 2.25], scale: 0.55 * env, rot: -f * 0.08 + 1.2 });
    }
  }
  if (f >= 1238 && f <= 1325) {
    const env = smooth((f - 1238) / 16) * (1 - smooth((f - 1300) / 25));
    if (env > 0.05) {
      out.push({ pos: [INN_CENTER[0], 2.50, 7.6], scale: 1.05 * env, rot: f * 0.09 });
      out.push({ pos: [0.6, 1.85, 6.8], scale: 0.82 * env, rot: -f * 0.11 + 0.9 });
      out.push({ pos: [4.4, 1.95, 7.0], scale: 0.82 * env, rot: f * 0.12 + 2.1 });
    }
  }
  if (f >= 1325) {
    pushGlint([2.40, 1.48, 4.85], 0.62, 0.4, 0.22);
    pushGlint([1.20, 1.42, 4.65], 0.52, 1.8, 0.20);
    pushGlint([3.45, 1.44, 4.60], 0.52, 3.2, 0.21);
  }
  return out;
}

export function sweatAt(f: number): number {
  if (f >= 645 && f < 765) return 0.55 * smooth((f - 645) / 20);
  if (f >= 775 && f < 880) return 0.75 * smooth((f - 775) / 18);
  if (f >= 892 && f < 992) return 0.45 * smooth((f - 892) / 16);
  return 0;
}

// ---------------- Blinks & Linear XZ Path Helpers ----------------
const hh = (i: number, k = 1) => {
  const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const LID = [0.5, 1, 1, 0.5];
const blinkAt = (f: number, actorId: number, swaps: number[] = []): number => {
  const fi = Math.round(f);
  for (const sw of swaps) {
    const k = fi - (sw - 1);
    if (k >= 0 && k < 4) return LID[k];
  }
  let s = Math.round(-45 * hh(actorId, 9));
  for (let n = 0; s <= fi && n < 250; n++) {
    const k = fi - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(32 + 46 * hh(actorId * 31 + n, 13));
  }
  return 0;
};

type PathKey = { f: number; x: number; z: number };
function evalLinearXZ(keys: PathKey[], f: number): { x: number; z: number; vx: number; vz: number } {
  if (f <= keys[0].f) return { x: keys[0].x, z: keys[0].z, vx: 0, vz: 0 };
  const last = keys[keys.length - 1];
  if (f >= last.f) return { x: last.x, z: last.z, vx: 0, vz: 0 };
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i].f) {
      const a = keys[i - 1];
      const b = keys[i];
      const dt = Math.max(1, b.f - a.f);
      const u = (f - a.f) / dt;
      return {
        x: lerp(a.x, b.x, u),
        z: lerp(a.z, b.z, u),
        vx: (b.x - a.x) / (dt / FPS),
        vz: (b.z - a.z) / (dt / FPS),
      };
    }
  }
  return { x: last.x, z: last.z, vx: 0, vz: 0 };
}

// ---------------- Hero Blocking ----------------
// Kept cleanly clear of Zone B Archway (x=-8.2, z=2.5..5.5) during whip swaps by snapping cleanly at whip midpoints!
const HERO_PATH: PathKey[] = [
  { f: 0,    x: -0.05, z: 10.25 }, // B1: paying fortune for the barren field
  { f: 174,  x: -0.05, z: 10.25 },
  { f: 175,  x: 0.65,  z: 9.20 },  // Whip 1 midpoint: B2 neighbors refuse offer
  { f: 342,  x: 0.65,  z: 9.20 },
  { f: 390,  x: 2.05,  z: 7.95 },  // B2: natural walking pace along field edge counting carts
  { f: 445,  x: 3.60,  z: 6.75 },
  { f: 494,  x: 4.55,  z: 6.15 },
  { f: 495,  x: 2.00,  z: 8.70 },  // Whip 2 midpoint: B3 double offer refused
  { f: 610,  x: 2.00,  z: 8.70 },
  { f: 611,  x: -12.60, z: 3.85 }, // Whip 3 midpoint (before camera crosses archway at f=612): B4 Cottage interior
  { f: 760,  x: -12.60, z: 3.85 },
  { f: 778,  x: -11.80, z: 3.55 }, // B4: standing firm as brother begs
  { f: 885,  x: -11.80, z: 3.55 },
  { f: 886,  x: 2.40,  z: 2.20 },  // Whip 4 midpoint (after camera exits archway at f=884): B5 field edge
  { f: 1236, x: 2.40,  z: 2.20 },
  { f: 1237, x: 2.40,  z: 4.80 },  // Whip 5 midpoint: B6 Inn front terrace
  { f: 1427, x: 2.40,  z: 4.80 },
];

export function heroState(f: number): CharState {
  const { x, z, vx, vz } = evalLinearXZ(HERO_PATH, f);
  const speed = Math.hypot(vx, vz);
  const walking = speed > 0.15 && f >= 342 && f <= 490;
  const y = groundAt(x, z);

  let dir: [number, number] = [0.45, 0.89];
  if (f < 112) {
    dir = [0.55, 0.83];
  } else if (f < 175) {
    dir = [0.85, 0.52];
  } else if (f < 342) {
    dir = [-0.65, 0.76];
  } else if (f < 465) {
    dir = [0.84, -0.54];
  } else if (f < 495) {
    dir = [0.58, 0.81];
  } else if (f < 610) {
    dir = [-0.60, 0.80];
  } else if (f < 765) {
    dir = [0.68, 0.73];
  } else if (f < 885) {
    dir = [0.45, 0.89];
  } else if (f < 996) {
    dir = [-0.35, -0.94];
  } else if (f < 1140) {
    dir = [0.48, 0.88];
  } else if (f < 1236) {
    dir = [-0.15, -0.99];
  } else {
    dir = [-0.18, -0.98];
  }

  let mode = "stand";
  let expr = "smile";
  let prop: string | undefined;
  let headTilt = 0;
  let tilt = 0;
  let swing = 0.2 * Math.sin(f * 0.12);

  if (f < 112) {
    mode = "stand";
    expr = "smile";
    prop = "coinBag";
    tilt = 2;
    headTilt = -2 + 2 * Math.sin(f * 0.10);
  } else if (f < 175) {
    mode = "stand";
    expr = f < 145 ? "proud" : "calm";
    prop = undefined;
    headTilt = 2 * Math.sin(f * 0.11);
  } else if (f < 342) {
    mode = f < 285 ? "reach" : "stand";
    expr = f < 285 ? "hopeful" : "sad";
    prop = f > 315 ? "ledger" : undefined;
    tilt = f < 285 ? 4 : 3;
    swing = 0.45 * Math.sin(f * 0.18);
  } else if (f < 495) {
    mode = walking ? "walk" : "count";
    expr = "focused";
    prop = "ledger";
    tilt = walking ? 4 : 6;
    headTilt = -3 + 3 * Math.sin(f * 0.12);
    swing = walking ? 0.7 * Math.sin(f * 0.22) : 0.35 * Math.sin(f * 0.24);
  } else if (f < 575) {
    mode = "stand";
    expr = "calm";
    prop = "ledger";
    tilt = 0;
    headTilt = 1.5 * Math.sin(f * 0.10);
  } else if (f < 610) {
    mode = "refuse";
    expr = "determined";
    prop = undefined;
    tilt = -2;
    headTilt = -4 + 5 * Math.sin((f - 575) * 0.32);
    swing = 0.4 * Math.sin(f * 0.24);
  } else if (f < 655) {
    mode = "stand";
    expr = "sad";
    prop = undefined;
    tilt = 5;
    headTilt = 6;
  } else if (f < 705) {
    mode = "despair";
    expr = "sad";
    prop = "emptyPockets";
    tilt = 10;
    headTilt = 10 + 2 * Math.sin(f * 0.10);
  } else if (f < 775) {
    mode = "sitCrate";
    expr = "weary";
    prop = "loaf";
    tilt = 6;
    headTilt = 6 + 1.5 * Math.sin(f * 0.08);
  } else if (f < 885) {
    mode = "refuse";
    expr = "determined";
    prop = undefined;
    tilt = -2;
    headTilt = -3 + 5 * Math.sin((f - 785) * 0.24);
    swing = 0.35 * Math.sin(f * 0.20);
  } else if (f < 996) {
    mode = "stand";
    expr = "curious";
    prop = "ledger";
    headTilt = -4;
  } else if (f < 1236) {
    mode = "smartGrin";
    expr = "grin";
    prop = "ledger";
    tilt = -3;
    headTilt = -5 + 2 * Math.sin(f * 0.12);
    swing = 0.55 * Math.sin(f * 0.22);
  } else {
    mode = "innkeeper";
    expr = "grin";
    prop = f > 1320 ? "mug" : "coinBag";
    tilt = -2;
    headTilt = -4 + 2.5 * Math.sin(f * 0.14);
    swing = 0.65 * Math.sin(f * 0.20);
  }

  return {
    id: "hero",
    pos: [x, y, z],
    dir,
    mode,
    expr,
    prop,
    walkPhase: walking ? (((f * 0.08) % 1) + 1) % 1 : 0,
    blink: blinkAt(f, 1, [112, 345, 498, 614, 888, 1240]),
    headTilt,
    tilt,
    swing,
    visible: true,
  };
}

// ---------------- Supporting Cast Blocking ----------------
export function castStates(f: number): CharState[] {
  const out: CharState[] = [];

  // 1) Brother (B1 mocking laugh at [1.15, 0, 10.55], B4 pleading inside cottage at [-11.15, 0, 4.10])
  {
    const inB1 = f <= 185;
    const inB4 = f >= 608 && f <= 885;
    const pos: V3 = inB4 ? [-11.15, 0, 4.10] : [1.15, 0, 10.55];
    const dir: [number, number] = inB4 ? [-0.75, -0.66] : [-0.85, 0.52];
    const mode = inB4 ? (f < 775 ? "stand" : "beg") : f < 112 ? "stand" : "point";
    const expr = inB4 ? (f < 775 ? "worried" : "plead") : f < 112 ? "smug" : "laugh";
    const swing = inB4
      ? f >= 775 ? 0.65 * Math.sin(f * 0.25) : 0.15 * Math.sin(f * 0.12)
      : f >= 112 ? 0.9 * Math.sin(f * 0.34) : 0.15 * Math.sin(f * 0.10);
    out.push({
      id: "brother",
      pos,
      dir,
      mode,
      expr,
      prop: !inB4 && f >= 112 ? "pointing" : undefined,
      walkPhase: 0,
      blink: blinkAt(f, 2, [115, 775]),
      headTilt: inB4 ? 4 + 3 * Math.sin(f * 0.16) : -4 + 3 * Math.sin(f * 0.28),
      tilt: inB4 && f >= 775 ? 8 : -3,
      swing,
      visible: inB1 || inB4,
    });
  }

  // 2) Neighbors x2 (B2 refusing field, grouped nicely near Hero so all 3 fit in [22%, 78%] width)
  const neighborPos: Array<[number, number]> = [
    [-0.95, 9.55],
    [-0.15, 9.75],
  ];
  for (let i = 0; i < 2; i++) {
    const [nx, nz] = neighborPos[i];
    const refuse = f >= 270;
    out.push({
      id: `neighbor${i + 1}`,
      pos: [nx, 0, nz],
      dir: i === 0 ? [0.65, 0.76] : [0.35, 0.94],
      mode: refuse ? "refuse" : "scowl",
      expr: refuse ? "scowl" : "stern",
      walkPhase: 0,
      blink: blinkAt(f, 10 + i, [272]),
      headTilt: refuse ? 4 * Math.sin(f * 0.26 + i * 1.3) : 2 * Math.sin(f * 0.09 + i),
      tilt: 0,
      swing: refuse ? 0.4 * Math.sin(f * 0.22 + i) : 0.1 * Math.sin(f * 0.10),
      visible: f >= 170 && f <= 496,
    });
  }

  // 3) Rich Merchant (B3 offering double gold bags at field gate)
  out.push({
    id: "merchant",
    pos: [0.95, 0, 9.00],
    dir: [0.85, 0.52],
    mode: f < 578 ? "offer" : "stand",
    expr: f < 578 ? "eager" : "surprised",
    prop: "twoBags",
    walkPhase: 0,
    blink: blinkAt(f, 20, [578]),
    headTilt: f < 578 ? -2 : 4,
    tilt: f < 578 ? 5 : -2,
    swing: f < 578 ? 0.45 * Math.sin(f * 0.18) : 0.15 * Math.sin(f * 0.12),
    visible: f >= 490 && f <= 610,
  });

  // 4) Construction Workers x2 (B5 building King's Highway along z = -4.8..-5.0)
  const w1Path: PathKey[] = [
    { f: 880, x: -1.15, z: -4.8 },
    { f: 995, x: -1.55, z: -4.8 },
    { f: 1236, x: -1.80, z: -4.9 },
  ];
  const w2Path: PathKey[] = [
    { f: 880, x: -0.05, z: -5.0 },
    { f: 995, x: 0.25, z: -4.8 },
    { f: 1236, x: 0.45, z: -4.8 },
  ];
  [w1Path, w2Path].forEach((path, idx) => {
    const p = evalLinearXZ(path, f);
    const spd = Math.hypot(p.vx, p.vz);
    out.push({
      id: `worker${idx + 1}`,
      pos: [p.x, 0, p.z],
      dir: idx === 0 ? [0.75, 0.66] : [-0.65, 0.76],
      mode: "hammer",
      expr: "focused",
      prop: "pickaxe",
      walkPhase: spd > 0.12 ? (((f * 0.07 + idx * 0.3) % 1) + 1) % 1 : 0,
      blink: blinkAt(f, 30 + idx, [890]),
      headTilt: 4 + 2 * Math.sin(f * 0.20 + idx),
      tilt: 8,
      swing: Math.sin(f * 0.28 + idx * 1.4),
      visible: f >= 878 && f <= 1236,
    });
  });

  // 5) Inn Guests / Merchants x3 (B6 cheering on front terrace grouped cleanly with Hero in [22%, 78%])
  const guestPaths: Array<{ start: [number, number]; end: [number, number]; t0: number; t1: number; dir: [number, number] }> = [
    { start: [1.35, 2.2], end: [1.15, 4.65], t0: 1270, t1: 1326, dir: [0.82, -0.57] },
    { start: [3.35, 2.3], end: [3.45, 4.60], t0: 1276, t1: 1332, dir: [-0.80, -0.60] },
    { start: [1.85, 2.0], end: [1.75, 4.05], t0: 1284, t1: 1344, dir: [0.35, -0.94] },
  ];
  guestPaths.forEach((gp, idx) => {
    const u = f < gp.t0 ? 0 : f > gp.t1 ? 1 : smooth((f - gp.t0) / (gp.t1 - gp.t0));
    const gx = lerp(gp.start[0], gp.end[0], u);
    const gz = lerp(gp.start[1], gp.end[1], u);
    const walking = f >= gp.t0 && f <= gp.t1;
    out.push({
      id: `guest${idx + 1}`,
      pos: [gx, 0, gz],
      dir: walking ? norm2(gp.end[0] - gp.start[0], gp.end[1] - gp.start[1]) : gp.dir,
      mode: walking ? "walk" : "cheer",
      expr: walking ? "smile" : "grin",
      prop: walking ? undefined : "mug",
      walkPhase: walking ? (((f * 0.08 + idx * 0.2) % 1) + 1) % 1 : 0,
      blink: blinkAt(f, 40 + idx, [1326]),
      headTilt: -3 + 3 * Math.sin(f * 0.16 + idx * 1.1),
      tilt: walking ? 3 : -2,
      swing: walking ? 0.75 * Math.sin(f * 0.24) : 0.70 * Math.sin(f * 0.22 + idx),
      visible: f >= 1244,
    });
  });

  return out;
}

// ---------------- Merchant Carts Blocking (`4` Carts) ----------------
export function cartStates(f: number): CartState[] {
  const t = f / FPS;
  const spin = t * 2.4;

  if (f >= 1236) {
    const parkTargets: Array<{ x: number; z: number; yaw: number }> = [
      { x: -2.4, z: 1.5, yaw: 0.25 },
      { x: 0.1,  z: 1.5, yaw: 0.15 },
      { x: 5.2,  z: 1.5, yaw: -0.18 },
      { x: 7.6,  z: 1.5, yaw: -0.28 },
    ];
    return parkTargets.map((pt) => ({
      x: pt.x,
      z: pt.z,
      yaw: pt.yaw,
      wheelSpin: 0,
      visible: true,
    }));
  }

  // Steady stream of 4 carts driving z = -5.5 between West (-22) & East (+22) Markets;
  // phased so carts cross x in [-2..+4] right through B2 (f=360..485) and B5 (f=1145..1229)!
  const carts: Array<{ x0: number; speed: number; dir: 1 | -1; zOff: number }> = [
    { x0: -25.0, speed: 1.85, dir: 1,  zOff: -0.55 },
    { x0: 21.0,  speed: 1.65, dir: -1, zOff: 0.55 },
    { x0: -12.0, speed: 1.90, dir: 1,  zOff: -0.55 },
    { x0: 9.0,   speed: 1.75, dir: -1, zOff: 0.55 },
  ];
  const span = 48;
  return carts.map((c) => {
    const raw = c.x0 + c.dir * c.speed * t;
    const wrapped = ((((raw + span / 2) % span) + span) % span) - span / 2;
    return {
      x: wrapped,
      z: ROAD_Z + c.zOff,
      yaw: c.dir > 0 ? 0 : Math.PI,
      wheelSpin: c.dir * spin,
      visible: true,
    };
  });
}

// ---------------- Continuous Single-Take Camera Spline ----------------
// Strict silence-only 6f whip windows:
//   Whip 1: f = 172..178 (silence 166..189)
//   Whip 2: f = 492..498 (silence 487..505)
//   Whip 3: f = 608..614 (silence 601..630) -> straight through Zone B Cottage Archway [-8.2, 1.66, +4.0]
//   Whip 4: f = 882..888 (silence 879..892) -> straight out Zone B Cottage Archway [-8.2, 1.66, +4.0]
//   Whip 5: f = 1234..1240 (silence 1229..1246)
type CamKey = { f: number; pos: V3; look: V3; fov: number; roll: number };

const CAM_KEYS: CamKey[] = [
  // B1 Foolish Buy & Mockery (0..171): Peek past foreground sign/boulder -> frame Hero & Brother cleanly inside [22%, 78%]
  { f: 0,    pos: [3.35, 1.68, 16.50],  look: [0.55, 0.96, 10.40],  fov: 45.0, roll: -0.008 },
  { f: 55,   pos: [2.10, 1.62, 16.05],  look: [0.52, 0.98, 10.40],  fov: 44.5, roll: 0.000 },
  { f: 112,  pos: [1.05, 1.60, 15.85],  look: [0.58, 0.98, 10.40],  fov: 44.0, roll: 0.006 },
  { f: 168,  pos: [0.85, 1.62, 15.55],  look: [0.62, 0.98, 10.40],  fov: 43.8, roll: 0.004 },
  { f: 171,  pos: [0.82, 1.62, 15.50],  look: [0.63, 0.98, 10.40],  fov: 43.8, roll: 0.002 },

  // Whip 1 (172..178): Fast 6f low snap across rocky pasture & fence
  { f: 172,  pos: [0.80, 1.62, 15.48],  look: [0.63, 0.98, 10.40],  fov: 43.8, roll: 0.000 },
  { f: 175,  pos: [-2.40, 1.28, 15.80], look: [-0.25, 0.98, 10.05], fov: 45.0, roll: 0.000 },
  { f: 178,  pos: [-5.10, 1.05, 15.50], look: [-0.45, 0.98, 9.60],  fov: 47.0, roll: 0.000 },
  { f: 182,  pos: [-4.95, 1.08, 15.45], look: [-0.42, 0.98, 9.60],  fov: 46.8, roll: 0.000 },

  // B2 Dry Rocks, Refusing Neighbors & Counting Secret (183..491)
  { f: 225,  pos: [-3.95, 1.26, 15.85], look: [-0.25, 1.00, 9.50],  fov: 47.0, roll: -0.005 },
  { f: 280,  pos: [-2.15, 1.72, 16.25], look: [-0.20, 1.02, 9.50],  fov: 47.5, roll: 0.000 },
  { f: 342,  pos: [-1.05, 1.85, 15.95], look: [-0.15, 1.02, 9.45],  fov: 47.5, roll: 0.005 },
  { f: 385,  pos: [0.65, 1.88, 12.15],  look: [2.05, 1.00, 7.95],   fov: 44.5, roll: 0.000 },
  { f: 440,  pos: [2.45, 1.92, 10.85],  look: [3.60, 1.00, 6.75],   fov: 44.0, roll: -0.005 },
  { f: 486,  pos: [3.60, 1.96, 10.20],  look: [4.55, 1.02, 6.15],   fov: 43.2, roll: 0.000 },
  { f: 491,  pos: [3.68, 1.95, 10.15],  look: [4.58, 1.02, 6.15],   fov: 43.0, roll: 0.000 },

  // Whip 2 (492..498): Tight 6f whip onto Rich Merchant & Hero at field gate
  { f: 492,  pos: [3.70, 1.95, 10.12],  look: [4.58, 1.02, 6.15],   fov: 43.0, roll: 0.000 },
  { f: 495,  pos: [2.85, 1.80, 12.60],  look: [2.95, 1.02, 7.60],   fov: 44.0, roll: 0.000 },
  { f: 498,  pos: [1.95, 1.65, 14.35],  look: [1.45, 0.98, 8.85],   fov: 45.0, roll: 0.000 },
  { f: 502,  pos: [1.90, 1.64, 14.28],  look: [1.45, 0.98, 8.85],   fov: 44.8, roll: 0.000 },

  // B3 Double Offer Refused (503..607): 3/4 two-shot >= 5.0m away -> keep both inside [22%, 78%]
  { f: 545,  pos: [1.75, 1.60, 14.05],  look: [1.46, 0.98, 8.85],   fov: 44.5, roll: -0.005 },
  { f: 576,  pos: [1.65, 1.58, 13.95],  look: [1.48, 0.98, 8.82],   fov: 44.5, roll: 0.000 },
  { f: 604,  pos: [1.68, 1.56, 13.85],  look: [1.50, 1.00, 8.80],   fov: 44.5, roll: 0.004 },
  { f: 607,  pos: [1.70, 1.56, 13.82],  look: [1.50, 1.00, 8.80],   fov: 44.5, roll: 0.002 },

  // Whip 3 (608..614): 6f glide straight through Zone B Cottage East Archway [-8.2, 1.66, +4.0]
  { f: 608,  pos: [1.71, 1.56, 13.80],  look: [1.50, 1.00, 8.78],   fov: 44.5, roll: 0.000 },
  { f: 611,  pos: [-4.20, 1.66, 6.20],  look: [-10.20, 1.15, 4.10], fov: 46.0, roll: 0.000 },
  { f: 612,  pos: [HERO_COTTAGE_ARCH[0], 1.66, HERO_COTTAGE_ARCH[2]], look: [-12.20, 1.05, 3.95], fov: 47.5, roll: 0.000 },
  { f: 614,  pos: [-9.25, 1.66, 3.90],  look: [-12.55, 1.02, 3.85], fov: 48.0, roll: 0.000 },
  { f: 618,  pos: [-9.35, 1.65, 4.05],  look: [-12.55, 1.02, 3.85], fov: 48.0, roll: 0.000 },

  // B4 Broke & Selling Furniture (619..881): Inside Cottage (x <= -9.15, z in [1.4..6.6], >= 0.85m clearance)
  { f: 660,  pos: [-9.55, 1.62, 5.20],  look: [-12.55, 0.98, 3.85], fov: 48.0, roll: -0.006 },
  { f: 705,  pos: [-9.85, 1.62, 5.95],  look: [-12.55, 0.96, 3.85], fov: 48.0, roll: -0.004 },
  { f: 755,  pos: [-10.45, 1.64, 6.45], look: [-12.50, 0.96, 3.85], fov: 48.0, roll: 0.004 },
  { f: 795,  pos: [-14.55, 1.66, 6.50], look: [-11.50, 1.02, 3.80], fov: 48.0, roll: 0.006 },
  { f: 845,  pos: [-14.45, 1.66, 6.30], look: [-11.48, 1.02, 3.82], fov: 48.0, roll: 0.000 },
  { f: 876,  pos: [-14.20, 1.66, 5.85], look: [-11.40, 1.06, 3.88], fov: 47.8, roll: -0.004 },
  { f: 881,  pos: [-14.15, 1.66, 5.78], look: [-11.35, 1.08, 3.90], fov: 47.6, roll: -0.002 },

  // Whip 4 (882..888): 6f exit straight through Zone B Cottage East Archway [-8.2, 1.66, +4.0] out to Zone C Road!
  { f: 882,  pos: [-14.12, 1.66, 5.74], look: [-11.30, 1.08, 3.92], fov: 47.5, roll: 0.000 },
  { f: 884,  pos: [HERO_COTTAGE_ARCH[0], 1.66, HERO_COTTAGE_ARCH[2]], look: [-2.80, 1.15, -1.20], fov: 46.5, roll: 0.000 },
  { f: 888,  pos: [0.55, 1.82, 2.35],   look: [-0.65, 1.00, -4.90], fov: 46.5, roll: 0.000 },
  { f: 891,  pos: [0.48, 1.82, 2.32],   look: [-0.66, 1.00, -4.90], fov: 46.5, roll: 0.000 },

  // B5 Road Construction & Carts Reveal (892..1233)
  { f: 940,  pos: [-0.15, 1.80, 2.45],  look: [-0.68, 1.00, -4.90], fov: 46.5, roll: 0.006 },
  { f: 988,  pos: [-0.75, 1.76, 2.55],  look: [-0.68, 1.02, -4.85], fov: 46.0, roll: 0.004 },
  { f: 1025, pos: [3.60, 1.92, 6.25],   look: [2.35, 1.02, 2.15],   fov: 44.5, roll: 0.000 },
  { f: 1075, pos: [4.20, 2.04, 6.10],   look: [2.32, 1.04, 2.00],   fov: 44.0, roll: -0.006 },
  { f: 1126, pos: [4.45, 2.15, 5.85],   look: [2.15, 1.08, 1.40],   fov: 44.5, roll: -0.004 },
  { f: 1158, pos: [3.40, 2.85, 4.30],   look: [0.90, 1.10, -5.50],  fov: 47.0, roll: 0.000 },
  { f: 1195, pos: [1.50, 3.10, 3.90],   look: [1.20, 1.10, -5.50],  fov: 47.5, roll: 0.005 },
  { f: 1229, pos: [-1.25, 3.20, 3.60],  look: [1.50, 1.10, -5.50],  fov: 47.5, roll: 0.000 },
  { f: 1233, pos: [-1.50, 3.20, 3.55],  look: [1.55, 1.10, -5.50],  fov: 47.2, roll: 0.000 },

  // Whip 5 (1234..1240): Dramatic 6f golden sunset whip onto the Roadside Inn plot!
  { f: 1234, pos: [-1.55, 3.20, 3.52],  look: [1.58, 1.10, -5.50],  fov: 47.2, roll: 0.000 },
  { f: 1237, pos: [0.65, 2.75, -1.80],  look: [2.15, 1.20, 3.80],   fov: 47.5, roll: 0.000 },
  { f: 1240, pos: [2.40, 2.35, -5.40],  look: [2.35, 1.12, 5.20],   fov: 48.0, roll: 0.000 },
  { f: 1244, pos: [2.35, 2.34, -5.32],  look: [2.35, 1.12, 5.20],   fov: 48.0, roll: 0.000 },

  // B6 Roadside Inn Climax (1245..1427): Inn springs up -> push past wagons -> golden pullback framing all 4 inside [22%, 78%]!
  { f: 1282, pos: [2.25, 2.28, -5.15],  look: [2.35, 1.12, 5.15],   fov: 48.0, roll: -0.005 },
  { f: 1315, pos: [2.15, 2.22, -4.95],  look: [2.35, 1.08, 4.90],   fov: 48.0, roll: 0.000 },
  { f: 1352, pos: [2.05, 2.18, -4.85],  look: [2.32, 1.05, 4.70],   fov: 48.0, roll: 0.005 },
  { f: 1390, pos: [1.75, 2.68, -5.65],  look: [2.32, 1.12, 4.90],   fov: 48.0, roll: 0.000 },
  { f: 1427, pos: [1.35, 3.25, -6.55],  look: [2.35, 1.20, 5.20],   fov: 48.5, roll: 0.000 },
];

const POS_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.pos }));
const LOOK_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.look }));
const FOV_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.fov }));
const ROLL_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.roll }));

const KICKS: [number, number][] = [
  [1008, 0.55],
  [1246, 0.50],
];

function kickAt(t: number): number {
  let a = 0;
  for (const [f0, g] of KICKS) {
    const n = Math.floor(t * FPS - f0 + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * Math.pow(1 - n / 7, 1.5);
  }
  return a;
}

const whipEnvelope = (fc: number): number => {
  const windows: Array<[number, number]> = [
    [172, 178],
    [492, 498],
    [608, 614],
    [882, 888],
    [1234, 1240],
  ];
  let g = 1;
  for (const [a, b] of windows) {
    if (fc >= a - 4 && fc <= b + 4) {
      if (fc < a) g = Math.min(g, 1 - smooth((fc - (a - 4)) / 4));
      else if (fc > b) g = Math.min(g, smooth((fc - b) / 4));
      else g = 0;
    }
  }
  return g;
};

export function camAt(f: number): CamSample {
  const fc = Math.max(0, Math.min(TOTAL - 1, f));
  const pos = evalHermiteV3(POS_KEYS, fc);
  let look = evalHermiteV3(LOOK_KEYS, fc);
  const fov = evalHermite1D(FOV_KEYS, fc);
  let roll = evalHermite1D(ROLL_KEYS, fc);

  // Smooth distance-scaled circular micro-drift (~0.25-0.38 %/frame) so screen motion stays >= 2.0 px/f
  // right through all settle tails (0 holds >= 4f!), smoothly faded at whip boundaries & suppressed on pos inside archway.
  const driftG = whipEnvelope(fc);
  const inPortalBand = pos[0] >= -9.05 && pos[0] <= -7.35 && pos[2] >= 2.4 && pos[2] <= 5.6;
  if (driftG > 0.001) {
    const dist = Math.max(2.5, Math.hypot(look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]));
    const w = 0.42;
    if (!inPortalBand) {
      pos[0] += driftG * 0.022 * Math.cos(fc * 0.19);
      pos[1] += driftG * 0.014 * Math.sin(fc * 0.19);
    }
    look[0] += driftG * 0.009 * dist * Math.cos(fc * w);
    look[1] += driftG * 0.006 * dist * Math.sin(fc * w);
  }

  const a = kickAt(fc / FPS);
  if (a !== 0) {
    const dx = look[0] - pos[0];
    const dy = look[1] - pos[1];
    const dz = look[2] - pos[2];
    const dist = Math.hypot(dx, dy, dz);
    const h = Math.hypot(dx, dz) || 1;
    const m = (2.6 / 640) * Math.tan((fov * Math.PI) / 360) * dist * a;
    look = [look[0] - (dz / h) * m, look[1] + 0.6 * m, look[2] + (dx / h) * m];
    roll += a * 0.003;
  }

  return { pos, look, roll, fov };
}

// ---------------- Thin-Lens Depth of Field (`dofAt`) ----------------
type DofKey = { f: number; dur: number; cInf: number; target: (f: number) => V3 };

const heroHead = (f: number): V3 => {
  const h = heroState(f);
  const yOff = h.mode === "despair" ? 0.96 : h.mode === "sitCrate" ? 1.05 : 1.32;
  return [h.pos[0], h.pos[1] + yOff, h.pos[2]];
};

const DOF_KEYS: DofKey[] = [
  { f: 0,    dur: 1,  cInf: 10.0, target: heroHead },
  { f: 112,  dur: 12, cInf: 10.5, target: () => [0.60, 1.22, 10.40] },
  { f: 175,  dur: 6,  cInf: 9.0,  target: () => [-0.40, 1.15, 9.55] },
  { f: 342,  dur: 16, cInf: 9.5,  target: heroHead },
  { f: 495,  dur: 6,  cInf: 11.0, target: () => [1.40, 1.22, 8.85] },
  { f: 576,  dur: 14, cInf: 11.5, target: heroHead },
  { f: 612,  dur: 6,  cInf: 9.5,  target: heroHead },
  { f: 775,  dur: 20, cInf: 9.0,  target: () => [-11.9, 1.18, 3.80] },
  { f: 886,  dur: 6,  cInf: 9.5,  target: () => [-0.75, 1.18, -4.90] },
  { f: 1005, dur: 18, cInf: 10.5, target: heroHead },
  { f: 1142, dur: 20, cInf: 7.0,  target: () => [1.20, 1.20, -5.50] },
  { f: 1238, dur: 6,  cInf: 8.5,  target: () => [2.35, 1.35, 5.20] },
  { f: 1325, dur: 22, cInf: 7.5,  target: () => [2.32, 1.28, 4.70] },
];

export function dofAt(f: number): { focus: V3; cInf: number } {
  const fc = Math.max(0, Math.min(TOTAL - 1, f));
  let i = 0;
  while (i + 1 < DOF_KEYS.length && fc >= DOF_KEYS[i + 1].f) i++;
  const cur = DOF_KEYS[i];
  const prev = DOF_KEYS[Math.max(0, i - 1)];
  const k = cur.dur > 1 ? smooth((fc - cur.f) / cur.dur) : 1;
  return {
    cInf: lerp(prev.cInf, cur.cInf, k),
    focus: lerpV3(prev.target(fc), cur.target(fc), k),
  };
}

// ---------------- Sight-Ray Audit Helper ----------------
export type ShotDef = { id: number; a: number; b: number };
export const SHOTS: ShotDef[] = [{ id: 1, a: 0, b: TOTAL }];

export function sightRays(step = 8): { o: V3; d: V3; len: number; core: boolean }[] {
  const out: { o: V3; d: V3; len: number; core: boolean }[] = [];
  for (let f = 0; f < TOTAL; f += step) {
    const c = camAt(f);
    const dx = c.look[0] - c.pos[0];
    const dy = c.look[1] - c.pos[1];
    const dz = c.look[2] - c.pos[2];
    const len = Math.hypot(dx, dy, dz) || 1;
    out.push({ o: c.pos, d: [dx / len, dy / len, dz / len], len, core: true });
  }
  return out;
}
