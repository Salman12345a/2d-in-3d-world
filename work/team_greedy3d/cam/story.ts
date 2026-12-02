// Continuous Cut-Free 3D Camera & Choreography for "The Farmer and the Golden Goose" (`greedy3d`).
// 1,430 frames @ 30 fps (47.67 s), synced word-for-word to voice/greedy/words_clean.json & audio/greedy/timeline.py.
// Zero hard cuts, zero static holds >= 4f, strict barn doorway clearance (x in [0.8, 3.2] => z in [-0.65, +0.65], y in [0.95, 2.25]).

export const FPS = 30;
export const TOTAL = 1430;

export type V3 = [number, number, number];
export type CamSample = { pos: V3; look: V3; roll: number; fov: number };
export type MoodWeights = { day: number; golden: number; twilight: number };
export type FarmerMode = "crouch" | "walk" | "carry" | "rest" | "count" | "scowl" | "reach" | "kneel";
export type GooseMode = "nest" | "flap" | "walk" | "cower";
export type ActorState = {
  pos: V3;
  dir: [number, number];
  mode: FarmerMode;
  expr: string;
  prop?: string;
  outfit: "poor" | "rich";
  walkPhase: number;
  blink: number;
  headTilt: number;
  tilt: number;
  wave: number;
};
export type GooseState = {
  pos: V3;
  dir: [number, number];
  mode: GooseMode;
  expr: string;
  flap: number;
  wingPhase: number;
  blink: number;
  visible: boolean;
};
export type EggState = {
  pos: V3;
  scale: number;
  glint: number;
  visible: boolean;
  inHand: boolean;
};

// ---------------- Math & Spline Helpers ----------------
export const clamp01 = (x: number): number => Math.max(0, Math.min(1, x));
export const smooth = (x: number): number => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};
export const glide = (u: number): number => {
  const x = clamp01(u);
  return x * x * x * (x * (6 * x - 15) + 10);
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

/** Time-aware C1 cubic Hermite spline with damped slopes to avoid corner overshoot near doorways. */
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
    // Weighted quadratic tangent with overshoot guard when segment speeds jump
    const raw = (d0 * h1 + d1 * h0) / (h0 + h1);
    if (d0 * d1 <= 0) return raw * 0.55;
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

// ---------------- Unified Farm Spatial Anchors (CONTRACT.md Section 2) ----------------
const NEST_POS: V3 = [6.4, 0.06, 0.6];
const TABLE_POS: V3 = [5.2, 0.06, -2.4];
const CLOTH_POS: V3 = [5.2, 0.90, -2.2];
const DOORWAY_CENTER: V3 = [2.0, 0.06, 0.0];
const BENCH_POS: V3 = [-5.88, 0.14, 6.0];
const MARKET_FARMER_POS: V3 = [0.4, 0.0, 16.8];
const MERCHANT_POS: V3 = [-1.6, 0.0, 18.0];
const MANOR_FOCUS: V3 = [-9.0, 2.2, -11.5];

/** Ground elevation across the unified farm yard; flat through courtyard & market lane, gentle bowl beyond r > 18 m. */
export function groundAt(x: number, z: number): number {
  // Keep south cobble road & market stall corridor completely flat for crisp contact grounding
  if (Math.abs(x) <= 5.2 && z >= -6.0 && z <= 25.5) return 0;
  // Keep manor & cottage & barn footprint zones cleanly grounded at y = 0
  if (x >= -15.5 && x <= 11.5 && z >= -17.5 && z <= 10.5) return 0;
  const r = Math.hypot(x, z);
  if (r <= 18.0) return 0;
  const d = r - 18.0;
  return Math.min(7.5, 0.022 * d * Math.pow(d, 0.35));
}

/** Walking floor height including the +0.06 m barn slab and timber threshold ramp (x = 1.4..2.1, |z| <= 1.5). */
function floorY(x: number, z: number): number {
  const g = groundAt(x, z);
  if (x >= 2.1 && x <= 9.0 && Math.abs(z) <= 4.0) return 0.06;
  if (x >= 1.4 && x < 2.1 && Math.abs(z) <= 1.55) return 0.06 * smooth((x - 1.4) / 0.7);
  return g;
}

// ---------------- Key Beat Anchors (frames @ 30fps) ----------------
export const F_EGG1 = 114;       // 3.80 s: "egg" discovery sparkle
export const F_SELL = 186;       // 6.20 s: "sells it"
export const F_FOOD = 212;       // 7.07 s: "buys food"
export const F_SLEEP = 250;      // 8.33 s: porch rest
export const F_EGG2 = 368;       // 12.27 s: "another golden egg appears"
export const F_WEALTH = 444;     // 14.80 s: courtyard wealth piles
export const F_HOUSE = 496;      // 16.53 s: manor growth begins
export const F_CLOTHES = 536;    // 17.87 s: outfit upgrade & festive manor
export const F_GREED = 600;      // 20.00 s: "eventually" greed snap
export const F_THOUGHT = 734;    // 24.47 s: mountain of gold thought bubble
export const F_KNIFE_DRAW = 868; // 28.93 s: draws cleaver
export const F_KNIFE_GLINT = 947;// 31.57 s: blade glint raise
export const F_AFTERMATH = 1004; // 33.47 s: tragic quiet aftermath
export const F_TEAR = 1112;      // 37.07 s: glinting tear drop
export const F_KNEEL = 1168;     // 38.93 s: kneeling in barn doorway
export const F_LESSON = 1260;    // 42.00 s: moral reflection
export const F_MORPH_POOR = 1290;// 43.00 s: manor fades back
export const F_OUTRO = 1345;     // 44.83 s: defeated walk back to empty barn

export const gooseAlive = (f: number): boolean => f < 996;

// ---------------- Lighting, Estate & VFX Progress ----------------
export function moodAt(f: number): MoodWeights {
  if (f <= 380) return { day: 1, golden: 0, twilight: 0 };
  if (f < 420) {
    const u = smooth((f - 380) / 40);
    return { day: 1 - u, golden: u, twilight: 0 };
  }
  if (f <= 990) return { day: 0, golden: 1, twilight: 0 };
  if (f < 1020) {
    const u = smooth((f - 990) / 30);
    return { day: 0, golden: 1 - u, twilight: u };
  }
  return { day: 0, golden: 0, twilight: 1 };
}

export function estateProgress(f: number): number {
  if (f <= 485) return 0;
  if (f < 580) return smooth((f - 495) / 85);
  return 1;
}

/** Fade-out / recede progress of the grand manor during the final moral ("became poor"): 0 while standing, 0->1 across f=1275..1355. */
export function manorFadeAt(f: number): number {
  if (f <= 1275) return 0;
  return smooth((f - 1275) / 80);
}

export function feathersAt(f: number): number {
  if (f < 965) return 0;
  if (f >= 1060) return 1;
  return smooth((f - 965) / 95);
}

export function goldStackCount(f: number): number {
  if (f < 385) return 0;
  if (f < 415) return 1;
  if (f < 445) return 2;
  if (f < 475) return 4;
  if (f < 515) return 6;
  if (f < 1275) return 8;
  if (f < 1315) return 4;
  if (f < 1345) return 1;
  return 0;
}

export function coinSparkleAt(f: number): number {
  const pulse = (f0: number, span: number) => {
    const d = Math.abs(f - f0) / span;
    return d >= 1 ? 0 : (1 - d) * (1 - d);
  };
  if (f >= 996) return 0;
  return Math.max(
    pulse(116, 22),
    pulse(192, 16),
    pulse(372, 20),
    f >= 420 && f <= 575 ? 0.45 + 0.55 * Math.max(0, Math.sin(f * 0.24)) : 0,
    f >= 725 && f <= 835 ? 0.6 + 0.4 * Math.sin(f * 0.32) : 0,
  );
}

// ---------------- Blinks & Micro-Motion Helpers ----------------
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
    s += Math.round(28 + 46 * hh(actorId * 31 + n, 13));
  }
  return 0;
};

// ---------------- Continuous Character Blocking ----------------
type FarmerKey = { f: number; x: number; z: number };
const FARMER_PATH: FarmerKey[] = [
  { f: 0, x: 4.85, z: -0.78 },
  { f: 42, x: 5.45, z: -0.68 },
  { f: 130, x: 5.45, z: -0.68 },   // B1 crouch cleanly LEFT of nest/goose
  { f: 144, x: 5.50, z: -0.15 },   // leans in to pick up golden egg
  { f: 154, x: 3.70, z: 0.02 },    // strides out with golden egg
  { f: 164, x: 2.00, z: 0.32 },    // clears barn doorway
  { f: 175, x: 1.05, z: 8.20 },    // down south cobble road
  { f: 188, x: 0.40, z: 16.80 },   // B2 market arrival
  { f: 224, x: 0.40, z: 16.80 },   // sells egg + buys food
  { f: 242, x: -2.90, z: 11.20 },  // walks home with food basket
  { f: 258, x: -5.88, z: 6.00 },   // sits cleanly at front of cottage porch bench
  { f: 312, x: -5.88, z: 6.00 },   // B2 peaceful rest
  { f: 332, x: -1.80, z: 2.60 },   // morning walk back toward barn
  { f: 350, x: 2.00, z: 0.05 },    // enters barn doorway
  { f: 365, x: 5.48, z: -0.58 },   // B3 morning 2nd egg (cleanly left of nest)
  { f: 394, x: 5.48, z: -0.58 },
  { f: 410, x: 2.00, z: -0.05 },   // exits barn with wealth
  { f: 438, x: -2.20, z: -2.60 },  // courtyard gold area
  { f: 472, x: -2.65, z: -3.85 },  // B3 growing wealthier clearly beside stone well
  { f: 575, x: -2.55, z: -3.80 },  // admires manor + orchard + clothes unblocked!
  { f: 602, x: -2.05, z: -2.45 },  // B4 scowling over single egg
  { f: 642, x: 0.90, z: -0.20 },   // marches toward barn
  { f: 662, x: 2.00, z: -0.05 },   // enters doorway
  { f: 682, x: 5.22, z: -0.82 },   // B4 glares across at goose on right
  { f: 825, x: 5.22, z: -0.82 },   // B4 mountain-of-gold thought unblocked!
  { f: 862, x: 5.20, z: -1.65 },   // steps to worktable & blade rack
  { f: 915, x: 5.50, z: -0.42 },   // stalks goose with cleaver
  { f: 985, x: 5.50, z: -0.42 },   // B5 strike
  { f: 1015, x: 5.22, z: -1.32 },  // steps back stunned beside worktable
  { f: 1135, x: 5.22, z: -1.32 },  // B6 tear drop & grief
  { f: 1168, x: 3.75, z: -0.08 },  // kneels inside doorway view
  { f: 1245, x: 3.75, z: -0.08 },
  { f: 1285, x: 0.85, z: 0.55 },   // steps into twilight courtyard
  { f: 1338, x: 0.65, z: 0.55 },   // moral beat
  { f: 1384, x: 2.15, z: -0.02 },  // defeated walk back through open doorway
  { f: 1412, x: 3.35, z: -0.05 },  // kneels solitary center-framed in doorway!
  { f: 1429, x: 3.35, z: -0.05 },
];

function evalLinearXZ(keys: FarmerKey[], f: number): { x: number; z: number; vx: number; vz: number } {
  if (f <= keys[0].f) return { x: keys[0].x, z: keys[0].z, vx: 0, vz: 0 };
  const last = keys[keys.length - 1];
  if (f >= last.f) return { x: last.x, z: last.z, vx: 0, vz: 0 };
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i].f) {
      const a = keys[i - 1], b = keys[i];
      const dt = Math.max(1, b.f - a.f);
      const u = (f - a.f) / dt;
      // Smooth acceleration/deceleration at ends of walking segments while keeping steady stride mid-walk
      const s = Math.hypot(b.x - a.x, b.z - a.z) > 0.05 ? u : u;
      return {
        x: lerp(a.x, b.x, s),
        z: lerp(a.z, b.z, s),
        vx: (b.x - a.x) / (dt / FPS),
        vz: (b.z - a.z) / (dt / FPS),
      };
    }
  }
  return { x: last.x, z: last.z, vx: 0, vz: 0 };
}

const FARMER_SWAPS = [110, 184, 236, 364, 533, 598, 725, 868, 1002, 1108, 1168, 1295];

export function farmerState(f: number): ActorState {
  const { x, z, vx, vz } = evalLinearXZ(FARMER_PATH, f);
  const speed = Math.hypot(vx, vz);
  const walking = speed > 0.18;
  const y = f >= 256 && f <= 314 ? BENCH_POS[1] : floorY(x, z);

  // Determine facing direction
  let dir: [number, number] = [0.92, 0.39];
  if (walking) {
    dir = norm2(vx, vz);
  } else if (f < 142) {
    dir = norm2(NEST_POS[0] - x, NEST_POS[2] - z);
  } else if (f >= 184 && f <= 228) {
    dir = norm2(MERCHANT_POS[0] - x, MERCHANT_POS[2] - z);
  } else if (f >= 256 && f <= 314) {
    dir = [0.85, 0.52]; // facing east/camera on porch bench
  } else if (f >= 362 && f <= 398) {
    dir = norm2(NEST_POS[0] - x, NEST_POS[2] - z);
  } else if (f >= 468 && f <= 578) {
    dir = norm2(-2.2 - x, 2.5 - z); // proud facing courtyard/camera
  } else if (f >= 578 && f <= 614) {
    dir = norm2(0.4 - x, -1.6 - z);
  } else if (f >= 680 && f <= 830) {
    dir = norm2(NEST_POS[0] - x, NEST_POS[2] - z);
  } else if (f >= 856 && f <= 876) {
    dir = norm2(TABLE_POS[0] - x, TABLE_POS[2] - z);
  } else if (f >= 910 && f <= 996) {
    dir = norm2(NEST_POS[0] - x, NEST_POS[2] - z);
  } else if (f >= 1012 && f <= 1140) {
    dir = norm2(CLOTH_POS[0] - x, CLOTH_POS[2] - z);
  } else if (f >= 1165 && f <= 1250) {
    dir = [-0.95, 0.30]; // kneeling facing west toward doorway/camera
  } else if (f >= 1335 && f <= 1345) {
    dir = [-0.45, 0.89];
  } else if (f >= 1416) {
    dir = norm2(NEST_POS[0] - x, NEST_POS[2] - z);
  }

  // Mode, expression, prop, outfit, posture
  let mode: FarmerMode = "walk";
  let expr = "neutral";
  let prop: string | undefined;
  const outfit: "poor" | "rich" = f >= 533 && f < 1295 ? "rich" : "poor";
  let headTilt = 0;
  let tilt = 0;
  let wave = 0;

  if (f < 42) {
    mode = "walk";
    expr = "curious";
    prop = "lantern";
    tilt = 3;
  } else if (f < 142) {
    mode = "crouch";
    expr = f < 110 ? "curious" : "amazed";
    prop = f >= 130 ? "golden_egg" : "pointing";
    headTilt = f < 110 ? 6 : -8;
    tilt = 12;
  } else if (f < 185) {
    mode = "carry";
    expr = "grin";
    prop = "golden_egg";
    tilt = -2;
  } else if (f < 205) {
    mode = "carry";
    expr = "grin";
    prop = "golden_egg";
    headTilt = -4;
  } else if (f < 226) {
    mode = "carry";
    expr = "smile";
    prop = "bread_basket";
  } else if (f < 256) {
    mode = "carry";
    expr = "smile_closed";
    prop = "bread_basket";
  } else if (f < 314) {
    mode = "rest";
    expr = "relief";
    prop = "bread_basket";
    // Subtle peaceful breathing nod during rest so character stays organic
    headTilt = 6 + 3.5 * Math.sin(f * 0.08);
    tilt = -4 + 1.2 * Math.sin(f * 0.08);
  } else if (f < 362) {
    mode = "walk";
    expr = "smile";
    prop = "egg_basket";
  } else if (f < 398) {
    mode = "crouch";
    expr = f < 366 ? "smile" : "grin";
    prop = "golden_egg";
    tilt = 10;
    headTilt = -6;
  } else if (f < 470) {
    mode = walking ? "carry" : "count";
    expr = "grin";
    prop = "coin_pouch";
  } else if (f < 580) {
    mode = "count";
    expr = f >= 533 ? "laugh" : "grin";
    prop = "coin_pouch";
    wave = f >= 533 && f <= 575 ? 0.5 + 0.5 * Math.sin((f - 533) * 0.35) : 0;
    headTilt = -4 + 2.5 * Math.sin(f * 0.12);
  } else if (f < 678) {
    mode = walking ? "walk" : "scowl";
    expr = "stern";
    prop = f < 660 ? "golden_egg" : undefined;
    headTilt = 5;
    tilt = 3;
  } else if (f < 840) {
    mode = "scowl";
    expr = f >= 725 ? "greedy" : "stern";
    prop = undefined;
    headTilt = f >= 725 ? -6 : 4;
    tilt = f >= 725 ? -2 : 4;
  } else if (f < 915) {
    mode = walking ? "walk" : "reach";
    expr = "stern";
    prop = f >= 868 ? "cleaver" : undefined;
    tilt = 6;
  } else if (f < 996) {
    mode = "reach";
    expr = "furious";
    prop = "cleaver";
    tilt = f >= 960 ? 14 : 6;
    headTilt = f >= 947 ? -6 : 4;
  } else if (f < 1140) {
    mode = walking ? "walk" : "scowl";
    expr = f < 1045 ? "shock" : "regretful";
    prop = undefined;
    headTilt = 10 + 2 * Math.sin(f * 0.09);
    tilt = 6;
  } else if (f < 1250) {
    mode = walking ? "walk" : "kneel";
    expr = "cry";
    prop = undefined;
    headTilt = 14 + 2.5 * Math.sin(f * 0.08);
    tilt = 12;
  } else if (f < 1345) {
    mode = walking ? "walk" : "scowl";
    expr = "regretful";
    headTilt = 10;
    tilt = 6;
  } else {
    mode = walking ? "walk" : "kneel";
    expr = "cry";
    headTilt = 16 + 2 * Math.sin(f * 0.07);
    tilt = 14;
  }

  const walkPhase = walking ? (((f * 0.075) % 1) + 1) % 1 : 0;

  return {
    pos: [x, y, z],
    dir,
    mode,
    expr,
    prop,
    outfit,
    walkPhase,
    blink: blinkAt(f, 1, FARMER_SWAPS),
    headTilt,
    tilt,
    wave,
  };
}

export function gooseState(f: number): GooseState {
  const visible = gooseAlive(f);
  const gx = NEST_POS[0];
  const gz = NEST_POS[2];
  const gy = floorY(gx, gz);

  // Goose pecks/waddles subtly around nest during peaceful scenes, flaps excitedly on eggs, cowers at cleaver
  let ox = 0;
  let oz = 0;
  let mode: GooseMode = "nest";
  let expr = "smile";
  let flap = 0;

  if (f >= 106 && f <= 155) {
    mode = "flap";
    expr = "grin";
    flap = smooth(1 - Math.abs(f - 126) / 28);
  } else if (f >= 358 && f <= 400) {
    mode = "flap";
    expr = "grin";
    flap = smooth(1 - Math.abs(f - 375) / 22);
  } else if (f >= 420 && f <= 660) {
    // Subtle organic neck/waddle sway on nest while farmer isn't staring at it
    ox = 0.08 * Math.sin(f * 0.05);
    oz = 0.06 * Math.cos(f * 0.04);
    mode = "nest";
    expr = "smile_closed";
  } else if (f >= 680 && f < 868) {
    mode = "nest";
    expr = f >= 740 ? "nervous" : "smile";
    flap = f >= 820 ? 0.25 : 0;
  } else if (f >= 868 && f < 996) {
    mode = f >= 925 ? "cower" : "flap";
    expr = f >= 925 ? "shock" : "nervous";
    flap = 0.75 + 0.25 * Math.sin(f * 0.8);
    ox = 0.12 * Math.sin(f * 0.45);
  }

  const farmer = farmerState(f);
  const dir = norm2(farmer.pos[0] - gx, farmer.pos[2] - gz);

  return {
    pos: [gx + ox, gy, gz + oz],
    dir,
    mode,
    expr,
    flap,
    wingPhase: (f * (0.28 + flap * 0.65)) % (Math.PI * 2),
    blink: blinkAt(f, 2, [110, 365, 868, 930]),
    visible,
  };
}

export function eggState(f: number): EggState {
  // Egg 1: clearly visible in front/left edge of nest f=0..130 -> farmer hand f=130..204 -> merchant counter
  if (f < 130) {
    const pop = f < 105 ? 0.92 : 0.92 + 0.14 * smooth((f - 105) / 14);
    return {
      pos: [NEST_POS[0] - 0.34, NEST_POS[1] + 0.16, NEST_POS[2] - 0.24],
      scale: pop,
      glint: f >= 95 ? Math.max(0.25, 1 - Math.abs(f - 116) / 18) : 0.25,
      visible: true,
      inHand: false,
    };
  }
  if (f < 204) {
    const fs = farmerState(f);
    return {
      pos: [fs.pos[0] + fs.dir[0] * 0.34, fs.pos[1] + 1.02, fs.pos[2] + fs.dir[1] * 0.34],
      scale: 1.0,
      glint: 0.65 + 0.35 * Math.sin(f * 0.3),
      visible: true,
      inHand: true,
    };
  }
  if (f < 236) {
    return {
      pos: [MERCHANT_POS[0] + 0.45, 0.94, MERCHANT_POS[2] - 0.35],
      scale: 0.95,
      glint: 0.4,
      visible: true,
      inHand: false,
    };
  }
  // Egg 2: morning nest f=322..405
  if (f >= 322 && f < 410) {
    const appear = smooth((f - 322) / 18);
    const inHand = f >= 384;
    const fs = farmerState(f);
    return {
      pos: inHand
        ? [fs.pos[0] + fs.dir[0] * 0.34, fs.pos[1] + 1.02, fs.pos[2] + fs.dir[1] * 0.34]
        : [NEST_POS[0] - 0.22, NEST_POS[1] + 0.14, NEST_POS[2] - 0.16],
      scale: appear,
      glint: f >= 352 ? Math.max(0.2, 1 - Math.abs(f - 370) / 20) : 0.2,
      visible: true,
      inHand,
    };
  }
  // Beat 4 greed: farmer holds one single egg indignantly ("one egg a day isn't enough") f=585..662
  if (f >= 585 && f < 662) {
    const fs = farmerState(f);
    return {
      pos: [fs.pos[0] + fs.dir[0] * 0.34, fs.pos[1] + 1.06, fs.pos[2] + fs.dir[1] * 0.34],
      scale: 0.95,
      glint: 0.45 + 0.3 * Math.sin(f * 0.25),
      visible: true,
      inHand: true,
    };
  }
  return { pos: [NEST_POS[0], NEST_POS[1] + 0.14, NEST_POS[2]], scale: 0, glint: 0, visible: false, inHand: false };
}

export function thoughtBubbleAt(f: number): { alpha: number; pos: V3; scale: number; u: number } {
  if (f < 710 || f > 856) return { alpha: 0, pos: [5.65, 2.22, -0.18], scale: 0, u: 0 };
  const fadeIn = smooth((f - 710) / 20);
  const fadeOut = 1 - smooth((f - 826) / 28);
  const alpha = fadeIn * fadeOut;
  const pop = f < 744 ? 0.25 + 0.82 * smooth((f - 710) / 22) - 0.07 * smooth((f - 732) / 12) : 1.0;
  const hover = 0.03 * Math.sin(f * 0.12);
  return {
    alpha,
    pos: [5.65, 2.22 + hover, -0.18],
    scale: pop,
    u: clamp01((f - 710) / 146),
  };
}

export function knifeDrawAt(f: number): { inRack: boolean; pos: V3; angle: number; glint: number } {
  if (f < F_KNIFE_DRAW || f >= 1004) {
    // Cleaver resting cleanly on the wooden worktable / blade rack
    return { inRack: true, pos: [TABLE_POS[0] - 0.08, 0.91, TABLE_POS[2] + 0.04], angle: 0, glint: 0 };
  }
  const fs = farmerState(f);
  const raise = smooth((f - F_KNIFE_DRAW) / 30);
  const peak = smooth((f - 932) / 18);
  const strike = f >= 962 ? smooth((f - 962) / 18) : 0;
  const angle = -0.35 + 1.35 * raise + 0.45 * peak - 1.9 * strike;
  const glint = Math.max(
    0.2,
    Math.exp(-(((f - F_KNIFE_GLINT) / 14) ** 2)),
  );
  return {
    inRack: false,
    pos: [fs.pos[0] + fs.dir[0] * 0.36, fs.pos[1] + 1.15 + 0.35 * peak - 0.4 * strike, fs.pos[2] + fs.dir[1] * 0.36],
    angle,
    glint,
  };
}

export function tearAt(f: number): { alpha: number; pos: V3; u: number } {
  if (f < 1100 || f > 1190) return { alpha: 0, pos: [5.2, 1.32, -1.45], u: 0 };
  const u = clamp01((f - 1100) / 90);
  const alpha = smooth((f - 1100) / 10) * (1 - smooth((f - 1170) / 20));
  const fs = farmerState(f);
  const drop = 0.22 * u;
  return {
    alpha,
    pos: [fs.pos[0] + fs.dir[0] * 0.08 - 0.12, fs.pos[1] + (fs.mode === "kneel" ? 0.96 : 1.34) - drop, fs.pos[2] + fs.dir[1] * 0.18],
    u,
  };
}

// ---------------- Continuous Single-Take Camera Spline ----------------
type CamKey = { f: number; pos: V3; look: V3; fov: number; roll: number };

const CAM_KEYS: CamKey[] = [
  // B1: Outside courtyard framing open barn doors -> smooth entry -> clean side-by-side Farmer + Egg + Goose!
  { f: 0,    pos: [-2.65, 1.52, -0.18], look: [4.80, 1.02, -0.04], fov: 48, roll: -0.015 },
  { f: 30,   pos: [-0.25, 1.38, -0.12], look: [5.35, 0.88, -0.02], fov: 45, roll: -0.01 },
  { f: 60,   pos: [1.85, 1.24, -0.05],  look: [5.80, 0.74, 0.02],  fov: 43, roll: 0.00 },
  { f: 90,   pos: [3.02, 1.04, 0.04],   look: [6.02, 0.68, -0.02], fov: 43, roll: 0.00 },
  { f: 116,  pos: [3.12, 1.00, 0.14],   look: [6.04, 0.64, -0.06], fov: 43, roll: 0.015 },
  { f: 142,  pos: [3.16, 1.06, 0.12],   look: [5.70, 0.74, -0.10], fov: 42, roll: 0.00 },
  // B2: Smooth exit through doorway -> south cobble lane -> Market Sale -> Cottage Porch Rest
  { f: 154,  pos: [2.00, 1.24, 0.16],   look: [3.80, 0.96, 1.80],  fov: 43, roll: -0.01 },
  { f: 164,  pos: [0.80, 1.34, 0.36],   look: [1.30, 1.08, 6.20],  fov: 43, roll: -0.015 },
  { f: 176,  pos: [1.35, 1.42, 7.20],   look: [0.25, 1.12, 13.80], fov: 42, roll: 0.00 },
  { f: 192,  pos: [1.85, 1.36, 13.40],  look: [-0.55, 1.08, 17.35],fov: 42, roll: 0.00 },
  { f: 214,  pos: [2.02, 1.34, 14.15],  look: [-0.45, 1.06, 17.30],fov: 41, roll: 0.01 },
  { f: 236,  pos: [-0.95, 1.44, 10.60], look: [-3.90, 1.10, 9.20], fov: 42, roll: 0.00 },
  { f: 258,  pos: [-3.18, 1.28, 7.65],  look: [-5.88, 0.94, 6.00], fov: 42, roll: 0.00 },
  { f: 288,  pos: [-3.46, 1.22, 7.05],  look: [-5.88, 0.95, 6.00], fov: 40.5, roll: -0.006 },
  { f: 314,  pos: [-3.74, 1.16, 6.45],  look: [-5.88, 0.96, 6.00], fov: 39, roll: -0.01 },
  // B3: Morning return into barn -> 2nd Egg -> Courtyard Gold -> Rising Manor & Golden Orchard
  { f: 338,  pos: [-0.35, 1.44, 1.95],  look: [3.60, 0.92, 0.40],  fov: 42, roll: 0.00 },
  { f: 352,  pos: [0.85, 1.32, 0.28],   look: [5.60, 0.72, 0.15],  fov: 42, roll: 0.00 },
  { f: 366,  pos: [2.00, 1.20, 0.20],   look: [5.88, 0.64, 0.08],  fov: 42, roll: 0.00 },
  { f: 382,  pos: [3.16, 1.04, 0.24],   look: [5.95, 0.60, 0.02],  fov: 43, roll: 0.015 },
  { f: 396,  pos: [3.18, 1.14, 0.20],   look: [4.20, 0.82, 0.05],  fov: 43, roll: 0.00 },
  { f: 408,  pos: [2.00, 1.28, 0.14],   look: [-1.10, 1.12, -2.05],fov: 43, roll: 0.00 },
  { f: 420,  pos: [0.80, 1.38, 0.32],   look: [-2.40, 1.15, -2.80],fov: 43, roll: 0.00 },
  { f: 444,  pos: [-0.55, 1.56, 1.85],  look: [-3.65, 1.18, -3.85],fov: 43, roll: 0.00 },
  { f: 478,  pos: [-2.45, 1.72, 2.65],  look: [-4.60, 1.24, -4.60],fov: 42, roll: -0.01 },
  { f: 516,  pos: [-0.85, 3.80, 4.90],  look: [-5.60, 2.15, -7.80],fov: 46, roll: 0.00 },
  { f: 548,  pos: [-0.95, 2.75, 2.85],  look: [-4.20, 1.50, -5.20],fov: 45, roll: 0.01 },
  { f: 576,  pos: [-2.10, 2.32, -0.85], look: [-9.50, 1.55, -2.00],fov: 46, roll: 0.00 },
  // B4: Greed takes hold -> CU on single egg -> Barn entry -> Clear Farmer + Goose + Elevated Thought Bubble
  { f: 602,  pos: [0.45, 1.48, -1.65],  look: [-2.10, 1.26, -2.45],fov: 40, roll: -0.02 },
  { f: 640,  pos: [0.80, 1.38, -0.26],  look: [3.40, 1.15, -0.15], fov: 41, roll: 0.00 },
  { f: 660,  pos: [2.00, 1.26, -0.14],  look: [5.40, 1.08, -0.05], fov: 42, roll: 0.00 },
  { f: 678,  pos: [2.65, 1.26, -0.04],  look: [5.68, 1.20, -0.26], fov: 45, roll: 0.00 },
  { f: 710,  pos: [2.62, 1.26, 0.04],   look: [5.72, 1.26, -0.28], fov: 46, roll: 0.005 },
  { f: 745,  pos: [2.60, 1.28, 0.10],   look: [5.75, 1.30, -0.26], fov: 47, roll: 0.01 },
  { f: 785,  pos: [2.85, 1.28, 0.14],   look: [5.78, 1.24, -0.24], fov: 45.5, roll: 0.012 },
  { f: 815,  pos: [3.15, 1.28, 0.12],   look: [5.78, 1.18, -0.20], fov: 44, roll: 0.015 },
  { f: 842,  pos: [3.45, 1.24, -0.75],  look: [5.45, 1.12, -1.05], fov: 42, roll: 0.00 },
  // B5: Cleaver draw & glint -> Fatal climax crane up into sunlit beams & 8 floating white feathers
  { f: 876,  pos: [3.55, 1.20, 1.40],   look: [5.50, 1.10, -0.75], fov: 42, roll: -0.02 },
  { f: 916,  pos: [3.55, 1.20, 1.50],   look: [5.64, 1.10, -0.42], fov: 41, roll: 0.015 },
  { f: 947,  pos: [3.55, 1.22, 1.55],   look: [5.72, 1.10, -0.18], fov: 41, roll: 0.035 },
  { f: 976,  pos: [3.22, 1.72, 0.65],   look: [5.65, 1.98, -0.10], fov: 44, roll: 0.015 },
  { f: 1004, pos: [3.08, 2.02, 0.42],   look: [5.65, 2.26, -0.08], fov: 46, roll: 0.00 },
  // B6: Twilight descent onto grief-stricken farmer -> Clear table/cloth/tear CU -> Doorway Kneel
  { f: 1040, pos: [3.35, 1.38, 0.35],   look: [5.22, 1.12, -1.35], fov: 43, roll: 0.00 },
  { f: 1076, pos: [3.35, 1.26, 0.22],   look: [5.20, 1.10, -1.35], fov: 43, roll: 0.00 },
  { f: 1112, pos: [3.36, 1.22, 0.16],   look: [5.18, 1.08, -1.34], fov: 43, roll: 0.00 },
  { f: 1148, pos: [3.15, 1.18, -0.02],  look: [4.35, 1.00, -0.50], fov: 42, roll: 0.00 },
  { f: 1166, pos: [2.45, 1.16, 0.04],   look: [3.75, 0.90, -0.08], fov: 42, roll: 0.00 },
  { f: 1184, pos: [1.85, 1.18, 0.08],   look: [3.70, 0.88, -0.05], fov: 42, roll: 0.00 },
  { f: 1208, pos: [0.80, 1.24, 0.18],   look: [3.62, 0.92, -0.04], fov: 43, roll: 0.00 },
  { f: 1236, pos: [-0.25, 1.34, 0.95],  look: [3.10, 0.98, -0.15], fov: 43.5, roll: 0.00 },
  // B7: Moral lesson -> Pan to courtyard/manor -> Straight-axis Doorway Pullback framing solitary kneeling Farmer!
  { f: 1262, pos: [-0.45, 1.40, 1.45],  look: [2.55, 1.04, -0.30], fov: 44, roll: 0.00 },
  { f: 1300, pos: [-0.20, 1.72, 3.60],  look: [-3.80, 1.55, -5.20],fov: 46, roll: 0.00 },
  { f: 1348, pos: [-1.15, 1.46, 0.55],  look: [2.65, 1.05, -0.05], fov: 44, roll: 0.00 },
  { f: 1390, pos: [-2.45, 1.85, 0.08],  look: [3.35, 0.95, -0.04], fov: 45, roll: 0.00 },
  { f: 1429, pos: [-3.85, 2.28, 0.12],  look: [3.35, 0.98, -0.04], fov: 46, roll: 0.00 },
];

const POS_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.pos }));
const LOOK_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.look }));
const FOV_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.fov }));
const ROLL_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.roll }));

// Beat-synced 7-frame alternating impact kicks (reference grammar: crisp micro-impulse, zero black frame edges)
const KICKS: [number, number][] = [
  [F_EGG1, 0.75],        // f=114 egg sparkle
  [F_GREED, 0.90],       // f=600 greed snap
  [F_KNIFE_GLINT, 1.05], // f=947 cleaver glint
  [F_TEAR, 0.55],        // f=1112 tear drop pulse
];

export function kickAt(t: number): number {
  let a = 0;
  for (const [f0, g] of KICKS) {
    const n = Math.floor(t * FPS - f0 + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * Math.pow(1 - n / 7, 1.5);
  }
  return a;
}

export function camAt(f: number): CamSample {
  const fc = Math.max(0, Math.min(TOTAL - 1, f));
  const pos = evalHermiteV3(POS_KEYS, fc);
  let look = evalHermiteV3(LOOK_KEYS, fc);
  const fov = evalHermite1D(FOV_KEYS, fc);
  let roll = evalHermite1D(ROLL_KEYS, fc);

  // Subtle continuous breathing push-in/orbit creep on top of spline so diff never stalls >= 4f
  // Kept tiny in Z/Y inside the barn doorway band so doorway clearance remains inviolable
  const inDoorBand = pos[0] >= 0.75 && pos[0] <= 3.25;
  if (!inDoorBand) {
    pos[1] += 0.008 * Math.sin(fc * 0.055);
  }

  const a = kickAt(fc / FPS);
  if (a !== 0) {
    const dx = look[0] - pos[0];
    const dy = look[1] - pos[1];
    const dz = look[2] - pos[2];
    const dist = Math.hypot(dx, dy, dz);
    const h = Math.hypot(dx, dz) || 1;
    const m = (3 / 640) * Math.tan((fov * Math.PI) / 360) * dist * a;
    look = [look[0] - (dz / h) * m, look[1] + 0.6 * m, look[2] + (dx / h) * m];
    roll += a * 0.004;
  }

  return { pos, look, roll, fov };
}

// ---------------- Thin-Lens Depth of Field (`dofAt`) ----------------
type DofKey = { f: number; dur: number; cInf: number; target: (f: number) => V3 };

const farmerEyes = (f: number): V3 => {
  const fs = farmerState(f);
  const eyeH = fs.mode === "crouch" ? 0.96 : fs.mode === "kneel" ? 0.92 : fs.mode === "rest" ? 0.98 : 1.42;
  return [fs.pos[0], fs.pos[1] + eyeH, fs.pos[2]];
};
const eggOrNest = (f: number): V3 => {
  const eg = eggState(f);
  return eg.visible ? eg.pos : [NEST_POS[0], NEST_POS[1] + 0.35, NEST_POS[2]];
};

const DOF_KEYS: DofKey[] = [
  { f: 0,    dur: 1,  cInf: 9,  target: farmerEyes }, // Opening doorway peek
  { f: 90,   dur: 12, cInf: 13, target: eggOrNest },  // B1 close-up on egg & goose
  { f: 152,  dur: 12, cInf: 8,  target: farmerEyes }, // Exit & cobble road FS
  { f: 186,  dur: 10, cInf: 9,  target: farmerEyes }, // Market sale MS
  { f: 252,  dur: 10, cInf: 13, target: farmerEyes }, // B2 porch rest CU
  { f: 332,  dur: 10, cInf: 8,  target: farmerEyes }, // Morning return FS
  { f: 365,  dur: 10, cInf: 13, target: eggOrNest },  // 2nd egg CU
  { f: 415,  dur: 12, cInf: 8,  target: farmerEyes }, // Courtyard wealth FS
  { f: 495,  dur: 14, cInf: 5,  target: () => MANOR_FOCUS }, // Manor growth WS crane
  { f: 540,  dur: 12, cInf: 9,  target: farmerEyes }, // Rich clothes MS
  { f: 568,  dur: 12, cInf: 6,  target: () => [-9.0, 1.5, -2.0] }, // Orchard WS
  { f: 595,  dur: 10, cInf: 13, target: farmerEyes }, // B4 greed snap CU
  { f: 640,  dur: 12, cInf: 9,  target: farmerEyes }, // Barn re-entry MS
  { f: 682,  dur: 10, cInf: 14, target: farmerEyes }, // B4 thought bubble & tense 2-shot CU
  { f: 868,  dur: 10, cInf: 13, target: farmerEyes }, // B5 cleaver draw & glint CU
  { f: 970,  dur: 14, cInf: 8,  target: () => [5.8, 2.5, -0.4] }, // Rafters & feathers
  { f: 1030, dur: 12, cInf: 13, target: farmerEyes }, // B6 aftermath & tear CU
  { f: 1175, dur: 12, cInf: 10, target: farmerEyes }, // Doorway kneel MS
  { f: 1265, dur: 14, cInf: 7,  target: () => [-3.5, 1.5, -4.5] }, // Lesson & manor fade
  { f: 1345, dur: 16, cInf: 6,  target: farmerEyes }, // Defeated outro crane pullback WS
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

// ---------------- Optional Sight-Ray Helper for `build.ts` / `world.ts` ----------------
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
