// Continuous Cut-Free 3D Camera & Choreography for "Two Men: Buckets vs Pipeline" (`pipeline`).
// 1,742 frames @ 30 fps (58.07 s), synced word-for-word to voice/pipeline/words_clean.json.
// Zero hard cuts, zero static holds >= 4f, silence-only 6f whip windows, >= 0.85 m wall/portal clearance.

export const FPS = 30;
export const TOTAL = 1742;

export type V3 = [number, number, number];
export type CamSample = { pos: V3; look: V3; roll: number; fov: number };
export type MoodWeights = { day: number; golden: number; twilight: number };
export type WorkerState = {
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
export type VillagerState = {
  pos: V3;
  dir: [number, number];
  expr: string;
  walkPhase: number;
  laugh: number;
  blink: number;
};
export type PipeState = {
  buildProgress: number;
  valveSpin: number;
  pipeShake: number;
  burstIntensity: number;
  repairCollar: number;
  flowProgress: number;
  cisternLevel: number;
  manBHandsBlistered: boolean;
};
export type CoinState = {
  bucketStacks: number;
  passiveCoins: number;
  fallingCoinPhase: number;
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
export const groundAt = (_x: number, z: number): number => {
  const uSlope = Math.max(0, Math.min(1, (14 - z) / 26));
  const smoothU = uSlope * uSlope * (3 - 2 * uSlope);
  return smoothU * 2.80;
};

const TRAIL_X = -3.8;
const PIPE_X = 3.6;
const VALVE_POS: V3 = [3.6, 1.84, 2.0];
const CISTERN_POS: V3 = [3.6, 2.80, -14.2];
const COIN_HOPPER_POS: V3 = [5.2, 2.80, -13.0];
const TABLE_A_POS: V3 = [-4.4, 2.80, -14.5];
const BED_POS: V3 = [14.2, 2.80, -16.5];
const CHEST_POS: V3 = [14.10, 2.80, -14.40];

// ---------------- Lighting Moods & World Progress ----------------
export function moodAt(f: number): MoodWeights {
  if (f <= 432) return { day: 1, golden: 0, twilight: 0 };
  if (f < 454) {
    const u = smooth((f - 432) / 22);
    return { day: 1 - u, golden: u, twilight: 0 };
  }
  if (f <= 736) return { day: 0, golden: 1, twilight: 0 };
  if (f < 752) {
    const u = smooth((f - 736) / 16);
    return { day: 0, golden: 1 - u, twilight: u };
  }
  if (f <= 1150) return { day: 0, golden: 0, twilight: 1 };
  if (f < 1255) {
    const u = smooth((f - 1150) / 105);
    return { day: u, golden: 0, twilight: 1 - u };
  }
  if (f < 1365) {
    const u = smooth((f - 1255) / 110);
    return { day: 1 - 0.85 * u, golden: 0.85 * u, twilight: 0 };
  }
  if (f < 1480) {
    const u = smooth((f - 1365) / 115);
    return { day: 0.15 * (1 - u), golden: 0.85 + 0.15 * u, twilight: 0 };
  }
  return { day: 0, golden: 1, twilight: 0 };
}

export function pipeState(f: number): PipeState {
  // B1 hook shows mid-build pipe (0.38); Whip 1 rewinds to start of story (0.10 -> 0.48 -> 1.0)
  let buildProgress = 0.38;
  if (f >= 192 && f < 200) {
    buildProgress = lerp(0.38, 0.10, smooth((f - 192) / 8));
  } else if (f >= 200 && f < 436) {
    buildProgress = lerp(0.10, 0.48, smooth((f - 200) / 236));
  } else if (f >= 436 && f < 738) {
    buildProgress = lerp(0.48, 1.0, smooth((f - 436) / 302));
  } else if (f >= 738) {
    buildProgress = 1.0;
  }

  let valveSpin = 0;
  if (f >= 780 && f < 872) {
    valveSpin = 4 * smooth((f - 780) / 92);
  } else if (f >= 872 && f < 1228) {
    valveSpin = 4;
  } else if (f >= 1228 && f < 1264) {
    valveSpin = 4 + 4 * smooth((f - 1228) / 36);
  } else if (f >= 1264) {
    valveSpin = 8;
  }

  let pipeShake = 0;
  if (f >= 862 && f < 883) {
    pipeShake = 0.75 * smooth((f - 862) / 21);
  } else if (f >= 883 && f < 955) {
    pipeShake = 1.0 - 0.25 * smooth((f - 883) / 72);
  } else if (f >= 955 && f < 1005) {
    pipeShake = 0.75 * (1 - smooth((f - 955) / 50));
  }

  let burstIntensity = 0;
  if (f >= 880 && f < 888) {
    burstIntensity = smooth((f - 880) / 8);
  } else if (f >= 888 && f <= 1020) {
    burstIntensity = 1.0;
  } else if (f > 1020 && f < 1060) {
    burstIntensity = 1.0 - 0.82 * smooth((f - 1020) / 40);
  } else if (f >= 1060 && f < 1165) {
    burstIntensity = 0.18 * (1 - smooth((f - 1060) / 105));
  }

  const repairCollar = f < 1195 ? 0 : f < 1235 ? smooth((f - 1195) / 40) : 1;
  const flowProgress = f < 1255 ? 0 : f < 1330 ? smooth((f - 1255) / 75) : 1;
  const cisternLevel =
    f < 1315
      ? 0
      : f < 1400
      ? 0.85 * smooth((f - 1315) / 85)
      : 0.85 + 0.15 * smooth((f - 1400) / 341);

  return {
    buildProgress,
    valveSpin,
    pipeShake,
    burstIntensity,
    repairCollar,
    flowProgress,
    cisternLevel,
    manBHandsBlistered: f >= 440 && f < 1255,
  };
}

export function coinState(f: number): CoinState {
  let bucketStacks = 2;
  if (f >= 195 && f < 440) {
    bucketStacks = 1 + smooth((f - 195) / 245);
  } else if (f >= 440 && f < 540) {
    bucketStacks = 2 + 5 * smooth((f - 440) / 100);
  } else if (f >= 540 && f < 1355) {
    bucketStacks = 7;
  } else if (f >= 1355) {
    bucketStacks = 7 + smooth((f - 1355) / 300);
  }

  let passiveCoins = 0;
  if (f >= 1335 && f < 1468) {
    passiveCoins = 4 * smooth((f - 1335) / 133);
  } else if (f >= 1468) {
    passiveCoins = 4 + 10 * smooth((f - 1468) / 260);
  }

  const fallingCoinPhase = f >= 1335 ? ((f - 1335) * 0.085) % 1 : 0;
  return { bucketStacks, passiveCoins, fallingCoinPhase };
}

export function sparkleAt(f: number): Array<{ pos: V3; scale: number; rot: number }> {
  const out: Array<{ pos: V3; scale: number; rot: number }> = [];
  const pushGlint = (pos: V3, baseScale: number, phase: number, speed = 0.18) => {
    const s = Math.max(0, Math.sin(f * speed + phase));
    if (s > 0.15) {
      out.push({ pos, scale: baseScale * s, rot: f * 0.06 + phase });
    }
  };

  // B1 hook brass flange glints
  if (f <= 190) {
    pushGlint([PIPE_X + 0.1, groundAt(PIPE_X, 5.2) + 0.95, 5.2], 0.55, 0.2);
    pushGlint([PIPE_X - 0.15, groundAt(PIPE_X, 5.2) + 0.65, 4.9], 0.42, 1.8);
  }
  // B3 Man A coin stacks
  if (f >= 445 && f <= 575) {
    pushGlint([TABLE_A_POS[0] + 0.15, 3.72, TABLE_A_POS[2] + 0.1], 0.60, 0.5, 0.24);
    pushGlint([TABLE_A_POS[0] - 0.2, 3.65, TABLE_A_POS[2] - 0.1], 0.48, 2.3, 0.24);
  }
  // B5 Repair collar lock-on sparkle burst
  if (f >= 1200 && f <= 1255) {
    const env = smooth((f - 1200) / 14) * (1 - smooth((f - 1236) / 19));
    if (env > 0.05) {
      out.push({ pos: [VALVE_POS[0] - 0.18, VALVE_POS[1] + 0.35, VALVE_POS[2] + 0.2], scale: 0.95 * env, rot: f * 0.11 });
      out.push({ pos: [VALVE_POS[0] + 0.25, VALVE_POS[1] + 0.18, VALVE_POS[2] - 0.15], scale: 0.78 * env, rot: -f * 0.09 + 1.1 });
      out.push({ pos: [VALVE_POS[0], VALVE_POS[1] - 0.12, VALVE_POS[2] + 0.32], scale: 0.68 * env, rot: f * 0.14 + 2.2 });
    }
  }
  // B5/B6 Cistern hopper & Cottage passive coin chest glints
  if (f >= 1325) {
    pushGlint([COIN_HOPPER_POS[0], 3.70, COIN_HOPPER_POS[2]], 0.70, 0.4, 0.20);
    pushGlint([CISTERN_POS[0], 4.25, CISTERN_POS[2] + 0.3], 0.62, 1.9, 0.18);
  }
  if (f >= 1465) {
    pushGlint([CHEST_POS[0] + 0.12, 3.68, CHEST_POS[2] - 0.1], 0.78, 0.7, 0.22);
    pushGlint([CHEST_POS[0] - 0.18, 3.55, CHEST_POS[2] + 0.15], 0.64, 2.5, 0.22);
    pushGlint([CHEST_POS[0] + 0.02, 3.85, CHEST_POS[2] + 0.05], 0.56, 4.1, 0.25);
  }
  return out;
}

export const tearAt = (f: number): number => {
  if (f < 1055 || f > 1148) return 0;
  return smooth((f - 1055) / 20) * (1 - smooth((f - 1124) / 24));
};

export const sweatAt = (f: number): { a: number; b: number } => {
  let a = 0;
  if (f < 194) a = 0.85;
  else if (f >= 265 && f < 438) a = 0.80 * smooth((f - 265) / 24);
  else if (f >= 1356 && f < 1580) a = 1.0;
  else if (f >= 1580) a = 1.0 - 0.65 * smooth((f - 1580) / 80);

  let b = 0;
  if (f < 194) b = 0.35;
  else if (f >= 315 && f < 438) b = 0.65 * smooth((f - 315) / 24);
  else if (f >= 442 && f < 738) b = 0.85;
  else if (f >= 1156 && f < 1245) b = 0.55;

  return { a, b };
};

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

type PathKey = { f: number; x: number; z: number };
function evalLinearXZ(keys: PathKey[], f: number): { x: number; z: number; vx: number; vz: number } {
  if (f <= keys[0].f) return { x: keys[0].x, z: keys[0].z, vx: 0, vz: 0 };
  const last = keys[keys.length - 1];
  if (f >= last.f) return { x: last.x, z: last.z, vx: 0, vz: 0 };
  for (let i = 1; i < keys.length; i++) {
    if (f <= keys[i].f) {
      const a = keys[i - 1], b = keys[i];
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

// ---------------- Man A (Bucket Carrier) Blocking ----------------
const WORKER_A_PATH: PathKey[] = [
  { f: 0,    x: TRAIL_X, z: 9.2 },   // B1 hook: trudging uphill
  { f: 191,  x: TRAIL_X, z: 3.4 },
  { f: 198,  x: -1.6,    z: 17.0 },  // Whip 1 -> River Spring pier
  { f: 264,  x: -1.6,    z: 17.0 },  // Dipping buckets
  { f: 325,  x: TRAIL_X, z: 13.0 },  // Starts climbing dirt trail
  { f: 435,  x: TRAIL_X, z: 3.0 },
  { f: 442,  x: -4.4,    z: -13.7 }, // Whip 2 -> Village Counting Table
  { f: 1351, x: -4.4,    z: -13.7 },
  { f: 1358, x: TRAIL_X, z: 7.4 },   // Whip 4 -> Struggling uphill again
  { f: 1470, x: TRAIL_X, z: -2.2 },
  { f: 1595, x: TRAIL_X, z: -10.8 }, // Reaches plateau edge in shock at fountain
  { f: 1741, x: TRAIL_X, z: -10.8 },
];

export function workerAState(f: number): WorkerState {
  const { x, z, vx, vz } = evalLinearXZ(WORKER_A_PATH, f);
  const speed = Math.hypot(vx, vz);
  const walking = speed > 0.15;
  const y = groundAt(x, z);

  let dir: [number, number] = [0, -1];
  if (f >= 198 && f < 264) {
    dir = [0.25, 0.97]; // Facing spring water (+Z)
  } else if (f >= 442 && f < 1352) {
    dir = [0.38, 0.92]; // Facing camera & counting table
  } else if (f >= 1595) {
    dir = norm2(CISTERN_POS[0] - x, CISTERN_POS[2] - z); // Looking across at gushing cistern
  } else if (walking) {
    dir = norm2(vx, vz);
  }

  let mode = "lugUphill";
  let expr = "strained";
  let prop: string | undefined = "yokeBuckets";
  let headTilt = 8;
  let tilt = 12;
  let swing = Math.sin(f * 0.16);

  if (f < 194) {
    mode = "lugUphill";
    expr = "strained";
    prop = "yokeBuckets";
    tilt = 13;
    headTilt = 8 + 2 * Math.sin(f * 0.14);
  } else if (f < 264) {
    mode = "dip";
    expr = "focused";
    prop = "yokeBuckets";
    tilt = 10 + 4 * Math.sin(f * 0.12);
    headTilt = 6;
    swing = 0.5 * Math.sin(f * 0.12);
  } else if (f < 438) {
    mode = f < 325 ? "walkCarry" : "lugUphill";
    expr = f < 325 ? "focused" : "strained";
    prop = "yokeBuckets";
    tilt = f < 325 ? 6 : 13;
    headTilt = f < 325 ? 2 : 8;
  } else if (f < 530) {
    mode = "count";
    expr = "grin";
    prop = "coinBag";
    tilt = 4;
    headTilt = -4 + 2.5 * Math.sin(f * 0.12);
    swing = 0.6 * Math.sin(f * 0.25);
  } else if (f < 1354) {
    mode = "smug";
    expr = f < 740 ? "laugh" : "grin";
    prop = "coinBag";
    tilt = -2;
    headTilt = -5 + 2 * Math.sin(f * 0.08);
    swing = 0.25 * Math.sin(f * 0.14);
  } else if (f < 1595) {
    mode = "lugUphill";
    expr = "exhausted";
    prop = "yokeBuckets";
    tilt = 16;
    headTilt = 11 + 2.5 * Math.sin(f * 0.18);
    swing = 1.15 * Math.sin(f * 0.18);
  } else {
    mode = "shock";
    expr = "shock";
    prop = "yokeBuckets";
    tilt = -3;
    headTilt = -6;
    swing = 0.1 * Math.sin(f * 0.08);
  }

  return {
    pos: [x, y, z],
    dir,
    mode,
    expr,
    prop,
    walkPhase: walking ? (((f * 0.07) % 1) + 1) % 1 : 0,
    blink: blinkAt(f, 1, [264, 442, 1358, 1595]),
    headTilt,
    tilt,
    swing,
    visible: true,
  };
}

// ---------------- Man B (Pipeline Builder) Blocking ----------------
const WORKER_B_PATH: PathKey[] = [
  { f: 0,    x: 2.95, z: 5.2 },   // B1 hook: tightening pipe flange
  { f: 191,  x: 2.95, z: 5.2 },
  { f: 198,  x: 2.05, z: 17.4 },  // Whip 1 -> Spring intake dock
  { f: 325,  x: 2.05, z: 17.4 },  // Surveying spring intake
  { f: 356,  x: 2.95, z: 8.6 },   // Moves up pipe route
  { f: 435,  x: 2.95, z: 6.2 },
  { f: 442,  x: 2.85, z: -11.6 }, // Whip 2 -> Upper trench beside village square
  { f: 737,  x: 2.85, z: -11.6 },
  { f: 744,  x: 2.85, z: 2.0 },   // Whip 3 -> Gate Valve Manifold
  { f: 878,  x: 2.85, z: 2.0 },
  { f: 896,  x: 2.45, z: 2.35 },  // Recoils slightly from burst spray
  { f: 1146, x: 2.45, z: 2.35 },
  { f: 1166, x: 2.85, z: 2.0 },   // Steps back in to repair joint
  { f: 1265, x: 2.85, z: 2.0 },
  { f: 1352, x: 2.85, z: 2.0 },
  { f: 1358, x: BED_POS[0], z: BED_POS[2] }, // Whip 4 -> Asleep in Cottage Quilt Bed
  { f: 1741, x: BED_POS[0], z: BED_POS[2] },
];

export function workerBState(f: number): WorkerState {
  const { x, z, vx, vz } = evalLinearXZ(WORKER_B_PATH, f);
  const speed = Math.hypot(vx, vz);
  const walking = speed > 0.15;
  const y = groundAt(x, z);

  let dir: [number, number] = [0.95, 0.31];
  if (f >= 198 && f < 325) {
    dir = [0.65, 0.76]; // Facing intake strainer at [3.6, 17.8]
  } else if (f >= 442 && f < 738) {
    dir = [0.82, 0.57]; // Facing pipe trench & visible to camera on left
  } else if (f >= 744 && f < 1040) {
    dir = [0.94, -0.34]; // Facing gate valve [3.6, 2.0]
  } else if (f >= 1040 && f < 1148) {
    dir = [-0.62, 0.78]; // Slumped facing camera during despair CU
  } else if (f >= 1148 && f < 1265) {
    dir = [0.94, -0.34]; // Facing joint & valve for repair
  } else if (f >= 1265 && f < 1352) {
    dir = [0.15, -0.99]; // Cheering up pipeline toward village
  } else if (f >= 1358) {
    dir = [-0.96, 0.28]; // Sleeping peacefully facing cottage doorway
  } else if (walking) {
    dir = norm2(vx, vz);
  }

  let mode = "hammer";
  let expr = "focused";
  let prop: string | undefined = "wrench";
  let headTilt = 0;
  let tilt = 4;
  let swing = Math.sin(f * 0.22);

  if (f < 194) {
    mode = "hammer";
    expr = "focused";
    prop = "wrench";
    swing = Math.sin(f * 0.22);
  } else if (f < 325) {
    mode = "survey";
    expr = "curious";
    prop = "blueprint";
    headTilt = -4 + 2 * Math.sin(f * 0.08);
    tilt = 2;
    swing = 0.2 * Math.sin(f * 0.1);
  } else if (f < 438) {
    mode = walking ? "walkCarry" : "hammer";
    expr = "focused";
    prop = "wrench";
    tilt = walking ? 4 : 6;
    swing = Math.sin(f * 0.25);
  } else if (f < 525) {
    mode = "hammer";
    expr = "strained";
    prop = "wrench";
    tilt = 8;
    swing = Math.sin(f * 0.24);
  } else if (f < 738) {
    mode = "blister";
    expr = f < 610 ? "weary" : "sad";
    prop = undefined;
    tilt = 8;
    headTilt = 8 + 2 * Math.sin(f * 0.09);
    swing = 0.4 * Math.sin(f * 0.12);
  } else if (f < 878) {
    mode = "valve";
    expr = f < 780 ? "hopeful" : "focused";
    prop = undefined;
    tilt = 6;
    swing = f >= 780 ? Math.sin((f - 780) * 0.28) : 0.15 * Math.sin(f * 0.1);
  } else if (f < 975) {
    mode = "shock";
    expr = "shock";
    prop = undefined;
    tilt = -8;
    headTilt = -8;
    swing = 0.3 * Math.sin(f * 0.45);
  } else if (f < 1148) {
    mode = "despair";
    expr = f < 1045 ? "sad" : "cry";
    prop = f >= 1040 ? "emptyPockets" : undefined;
    tilt = 14;
    headTilt = 14 + 2 * Math.sin(f * 0.08);
    swing = 0.15 * Math.sin(f * 0.08);
  } else if (f < 1236) {
    mode = "hammer";
    expr = "determined";
    prop = "wrench";
    tilt = 8;
    headTilt = -2;
    swing = Math.sin(f * 0.30);
  } else if (f < 1264) {
    mode = "valve";
    expr = "hopeful";
    prop = undefined;
    tilt = 5;
    swing = Math.sin((f - 1236) * 0.32);
  } else if (f < 1354) {
    mode = "cheer";
    expr = "grin";
    prop = undefined;
    tilt = -4;
    headTilt = -6;
    swing = 0.8 * Math.sin(f * 0.25);
  } else {
    mode = "sleep";
    expr = "sleep";
    prop = undefined;
    tilt = 0;
    headTilt = 4 + 2 * Math.sin(f * 0.06);
    swing = 0;
  }

  return {
    pos: [x, y, z],
    dir,
    mode,
    expr,
    prop,
    walkPhase: walking ? (((f * 0.075) % 1) + 1) % 1 : 0,
    blink: mode === "sleep" ? 1 : blinkAt(f, 2, [325, 525, 882, 1045, 1195]),
    headTilt,
    tilt,
    swing,
    visible: true,
  };
}

// ---------------- 4 Villagers Crowd Blocking ----------------
const VILLAGER_BASE_PLAZA: Array<[number, number]> = [
  [-1.6, -15.6],
  [-0.5, -16.4],
  [0.6, -16.2],
  [1.7, -15.4],
];
const VILLAGER_RIDGE_OVERLOOK: Array<[number, number]> = [
  [-1.2, -12.6],
  [-0.1, -12.2],
  [1.0, -12.5],
  [2.0, -12.9],
];
const VILLAGER_CISTERN_WATCH: Array<[number, number]> = [
  [-0.8, -14.8],
  [0.4, -15.4],
  [1.4, -14.6],
  [1.8, -15.8],
];

export function villagersState(f: number): VillagerState[] {
  const bPos = workerBState(f).pos;
  return VILLAGER_BASE_PLAZA.map(([px, pz], idx) => {
    let x = px;
    let z = pz;
    let expr = "smile";
    let laugh = 0;
    let walkPhase = 0;

    if (f >= 738 && f < 1150) {
      const [rx, rz] = VILLAGER_RIDGE_OVERLOOK[idx];
      const u = f < 746 ? smooth((f - 738) / 8) : 1;
      x = lerp(px, rx, u);
      z = lerp(pz, rz, u);
    } else if (f >= 1150) {
      const [rx, rz] = VILLAGER_RIDGE_OVERLOOK[idx];
      const [cx, cz] = VILLAGER_CISTERN_WATCH[idx];
      const u = f < 1265 ? smooth((f - 1150) / 115) : 1;
      x = lerp(rx, cx, u);
      z = lerp(rz, cz, u);
      if (f < 1265) walkPhase = (((f * 0.06 + idx * 0.25) % 1) + 1) % 1;
    }

    if (f >= 580 && f < 738) {
      expr = "laugh";
      laugh = 0.65 + 0.35 * Math.sin(f * 0.32 + idx * 1.1);
    } else if (f >= 895 && f < 1140) {
      expr = "laugh";
      laugh = 0.75 + 0.25 * Math.sin(f * 0.38 + idx * 1.4);
    } else if (f >= 1315 && f < 1410) {
      expr = "shock";
      laugh = 0;
    } else if (f >= 1410) {
      expr = "amazed";
      laugh = 0;
    }

    const lookTarget: [number, number] =
      f >= 1300 ? [CISTERN_POS[0], CISTERN_POS[2]] : [bPos[0], bPos[2]];
    const dir = norm2(lookTarget[0] - x, lookTarget[1] - z);

    return {
      pos: [x, groundAt(x, z), z],
      dir,
      expr,
      walkPhase,
      laugh,
      blink: blinkAt(f, 10 + idx, [585, 900, 1318]),
    };
  });
}

// ---------------- Continuous Single-Take Camera Spline ----------------
// Strict silence-only whip windows:
//   Whip 1: f=192..198 (B1 -> B2 Zone A River Spring)
//   Whip 2: f=436..442 (B2 -> B3 Golden Village Square)
//   Whip 3: f=738..744 (B3 -> B4 Zone B Valve Manifold)
//   Whip 4: f=1352..1358 (B5 -> B6 Uphill Man A)
// Portal clearance: West Archway [9.8, 2.80, -16.5], w=3.0 (z in [-18,-15]), h=3.2 (y in [2.8,6.0]).
// Every frame inside x in [8.8, 10.8] stays cleanly within z in [-17.1, -15.9] and y in [3.75, 5.05].
type CamKey = { f: number; pos: V3; look: V3; fov: number; roll: number };

const CAM_KEYS: CamKey[] = [
  // B1 Hook (0..188): Peek past foreground bucket edge onto Man B bolting pipe -> smooth dolly-pan left onto uphill Man A
  { f: 0,    pos: [1.35, 2.75, 11.40],  look: [2.95, 2.02, 5.20],   fov: 45,   roll: -0.01 },
  { f: 45,   pos: [0.65, 2.62, 10.90],  look: [2.20, 2.02, 5.30],   fov: 44,   roll: 0.00 },
  { f: 95,   pos: [-0.65, 2.48, 10.30], look: [-0.30, 2.04, 5.60],  fov: 44,   roll: 0.005 },
  { f: 145,  pos: [-1.85, 2.46, 9.45],  look: [-3.20, 2.16, 4.90],  fov: 43,   roll: 0.01 },
  { f: 190,  pos: [-2.15, 2.55, 8.65],  look: [-3.80, 2.32, 3.60],  fov: 42,   roll: 0.00 },

  // Whip 1 (192..198): Tight 6f snap down trail -> Zone A River Spring (facing north -Z across spring pier!)
  { f: 192,  pos: [-2.16, 2.55, 8.62],  look: [-3.80, 2.32, 3.58],  fov: 42,   roll: 0.00 },
  { f: 198,  pos: [-0.25, 2.05, 22.80], look: [-1.45, 1.05, 17.05], fov: 45,   roll: 0.00 },
  { f: 202,  pos: [-0.20, 2.04, 22.75], look: [-1.42, 1.05, 17.05], fov: 45,   roll: 0.00 },

  // B2 Premise (211..431): South pier looking north -Z across dipping Man A & surveying Man B -> chase Man A uphill past copper pipe!
  { f: 248,  pos: [0.25, 1.98, 22.40],  look: [-1.25, 1.05, 17.05], fov: 45,   roll: 0.00 },
  { f: 288,  pos: [1.15, 1.96, 22.00],  look: [1.65, 1.06, 17.35],  fov: 45,   roll: -0.008 },
  { f: 354,  pos: [-0.95, 2.14, 18.40], look: [-2.45, 1.35, 12.20], fov: 45,   roll: 0.00 },
  { f: 388,  pos: [-1.35, 2.35, 14.50], look: [-3.20, 1.85, 8.20],  fov: 45,   roll: 0.006 },
  { f: 432,  pos: [0.15, 2.58, 11.20],  look: [1.20, 1.92, 6.20],   fov: 44,   roll: 0.00 },

  // Whip 2 (436..442): Tight 6f whip into golden Zone C Village Square!
  { f: 436,  pos: [0.28, 2.60, 10.90],  look: [1.55, 1.93, 6.15],   fov: 44,   roll: 0.00 },
  { f: 439,  pos: [-1.05, 4.15, 0.20],  look: [-1.20, 3.10, -4.00], fov: 43,   roll: 0.00 },
  { f: 442,  pos: [-2.40, 4.35, -10.40],look: [-4.35, 3.72, -13.85],fov: 41,   roll: 0.00 },
  { f: 446,  pos: [-2.46, 4.33, -10.48],look: [-4.36, 3.72, -13.85],fov: 40.8, roll: 0.00 },

  // B3 Evening & Mockery (454..733): 3/4 CU on Man A gold -> reach Man B blistered hands by f=544 -> all 4 Villagers inside [22%,78%]!
  { f: 500,  pos: [-2.70, 4.22, -10.85],look: [-4.40, 3.76, -13.90],fov: 40,   roll: -0.008 },
  { f: 544,  pos: [1.50, 4.18, -7.80],  look: [2.95, 3.92, -11.60], fov: 41.5, roll: 0.006 },
  { f: 598,  pos: [1.75, 4.12, -8.15],  look: [2.95, 3.90, -11.60], fov: 41,   roll: 0.004 },
  { f: 626,  pos: [0.22, 3.95, -6.85],  look: [0.05, 3.84, -15.80], fov: 48,   roll: 0.00 },
  { f: 654,  pos: [0.15, 3.92, -6.95],  look: [0.05, 3.84, -15.85], fov: 48,   roll: -0.004 },
  { f: 734,  pos: [0.05, 3.82, -8.20],  look: [0.00, 3.84, -15.95], fov: 46,   roll: -0.010 },

  // Whip 3 (738..744): Tight 6f whip onto Zone B Valve Manifold [3.6, 1.84, 2.0]!
  { f: 738,  pos: [0.05, 3.82, -8.24],  look: [0.00, 3.84, -15.95], fov: 46,   roll: -0.01 },
  { f: 741,  pos: [0.45, 3.55, -3.40],  look: [1.60, 2.95, -7.00],  fov: 42,   roll: 0.00 },
  { f: 744,  pos: [0.85, 2.38, 4.95],   look: [2.98, 2.26, 2.00],   fov: 41,   roll: 0.00 },
  { f: 748,  pos: [0.88, 2.36, 4.88],   look: [3.00, 2.26, 2.00],   fov: 40.8, roll: 0.00 },

  // B4 Pipe Burst Disaster (753..1139): Push onto valve -> burst recoil (centered [22%,78%]) -> ridge villagers -> sad empty pockets CU
  { f: 805,  pos: [1.22, 2.32, 4.25],   look: [3.02, 2.28, 2.00],   fov: 39,   roll: 0.01 },
  { f: 862,  pos: [1.55, 2.26, 3.65],   look: [3.12, 2.22, 2.00],   fov: 38,   roll: 0.018 },
  { f: 886,  pos: [0.25, 2.40, 5.75],   look: [2.85, 2.15, 2.10],   fov: 45,   roll: -0.020 },
  { f: 918,  pos: [0.20, 2.52, 5.95],   look: [2.80, 2.18, 2.15],   fov: 44,   roll: 0.008 },
  { f: 992,  pos: [0.80, 2.68, 5.30],   look: [0.40, 3.82, -12.50], fov: 35,   roll: 0.00 },
  { f: 1016, pos: [0.82, 2.68, 5.15],   look: [0.35, 3.82, -12.55], fov: 34.5, roll: 0.00 },
  { f: 1060, pos: [0.35, 2.38, 5.25],   look: [2.45, 2.02, 2.35],   fov: 43,   roll: 0.00 },
  { f: 1098, pos: [0.42, 2.32, 5.05],   look: [2.45, 2.00, 2.35],   fov: 42,   roll: -0.004 },
  { f: 1142, pos: [0.55, 2.28, 4.80],   look: [2.48, 2.00, 2.35],   fov: 41,   roll: -0.008 },

  // B5 Repair & Flow (1156..1349): Centered repair collar CU -> chase glide up rushing pipeline to Cistern!
  { f: 1168, pos: [0.35, 2.62, 5.05],   look: [2.75, 2.36, 2.02],   fov: 43.5, roll: 0.00 },
  { f: 1218, pos: [0.40, 2.68, 4.65],   look: [2.78, 2.38, 2.00],   fov: 43.5, roll: 0.008 },
  { f: 1266, pos: [1.85, 2.62, 3.85],   look: [3.35, 2.22, -2.50],  fov: 43,   roll: 0.00 },
  { f: 1298, pos: [2.15, 3.05, -1.60],  look: [3.45, 2.82, -8.80],  fov: 44,   roll: -0.006 },
  { f: 1324, pos: [2.00, 3.68, -7.40],  look: [3.45, 3.45, -13.20], fov: 44.5, roll: 0.006 },
  { f: 1348, pos: [1.35, 3.98, -10.65], look: [3.25, 3.70, -14.30], fov: 43,   roll: 0.00 },

  // Whip 4 (1352..1358): Tight 6f whip onto uphill Man A!
  { f: 1352, pos: [1.32, 3.98, -10.70], look: [3.25, 3.70, -14.30], fov: 43,   roll: 0.00 },
  { f: 1355, pos: [-2.10, 3.55, -0.80], look: [-1.50, 2.85, -4.00], fov: 42,   roll: 0.00 },
  { f: 1358, pos: [-5.35, 2.45, 9.50],  look: [-3.70, 1.68, 6.80],  fov: 42,   roll: 0.00 },
  { f: 1362, pos: [-5.32, 2.48, 9.25],  look: [-3.68, 1.72, 6.50],  fov: 42,   roll: 0.00 },

  // B6 System While Sleeping (1363..1741):
  //   1363..1453: Follow Man A from south-west (looking NNE across Man A + Pipe + Village) -> smooth diagonal glide into Cottage!
  { f: 1408, pos: [-4.85, 3.08, 4.90],  look: [-3.10, 2.35, 1.60],  fov: 43,   roll: 0.006 },
  { f: 1446, pos: [-2.55, 3.92, -2.40], look: [1.80, 3.58, -8.50],  fov: 44,   roll: 0.00 },
  { f: 1484, pos: [2.60, 4.35, -10.80], look: [9.80, 3.78, -15.60], fov: 44.5, roll: 0.00 },
  { f: 1516, pos: [8.85, 4.38, -16.85], look: [14.15, 3.45, -15.55],fov: 51,   roll: 0.00 },
  { f: 1536, pos: [9.25, 4.36, -16.78], look: [14.15, 3.45, -15.50],fov: 51,   roll: 0.00 },
  { f: 1556, pos: [9.55, 4.34, -16.68], look: [14.15, 3.45, -15.45],fov: 51,   roll: 0.00 },
  //   1556..1628: Smooth exit back through West Archway keeping look ahead onto Cottage/Cistern!
  { f: 1588, pos: [9.80, 4.35, -16.50], look: [12.60, 3.52, -15.55],fov: 45,   roll: 0.00 },
  { f: 1626, pos: [6.80, 4.88, -14.50], look: [9.40, 3.64, -14.65], fov: 46,   roll: 0.00 },
  //   1622..1741: Graceful elevated 3/4 pullback over sunlit Village Cistern & Pipe Trail (0.22%/f lift, zero hold)
  { f: 1666, pos: [3.40, 6.20, -8.80],  look: [5.00, 3.55, -13.90], fov: 47,   roll: 0.00 },
  { f: 1705, pos: [0.80, 7.60, -3.20],  look: [2.00, 3.45, -13.50], fov: 47.5, roll: 0.00 },
  { f: 1741, pos: [-0.80, 8.70, 0.80],  look: [0.40, 3.40, -13.20], fov: 48,   roll: 0.00 },
];

const POS_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.pos }));
const LOOK_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.look }));
const FOV_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.fov }));
const ROLL_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.roll }));

// Beat-synced 7-frame alternating impact kicks
const KICKS: [number, number][] = [
  [883, 1.15],  // Pipe joint explosive burst!
  [1215, 0.70], // Repair collar snaps tight
  [1326, 0.65], // Cistern lion spout surge
];

function kickAt(t: number): number {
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

  // Subtle organic lateral/vertical creep so frame difference never stalls >= 4f,
  // suppressed inside the Cottage West Archway (x in [8.7, 10.9]) to preserve >= 0.85 m portal clearance.
  const inPortalBand = pos[0] >= 8.7 && pos[0] <= 10.9 && pos[2] <= -13.0;
  if (!inPortalBand) {
    pos[0] += 0.008 * Math.cos(fc * 0.048);
    pos[1] += 0.007 * Math.sin(fc * 0.061);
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

const workerHead = (fn: (f: number) => WorkerState): ((f: number) => V3) => (f) => {
  const w = fn(f);
  const h = w.mode === "despair" || w.mode === "sleep" ? 0.92 : w.mode === "dip" ? 1.08 : 1.38;
  return [w.pos[0], w.pos[1] + h, w.pos[2]];
};

const DOF_KEYS: DofKey[] = [
  { f: 0,    dur: 1,  cInf: 10,   target: workerHead(workerBState) }, // B1 pipe flange MS
  { f: 95,   dur: 14, cInf: 12,   target: workerHead(workerAState) }, // B1 uphill struggle CU
  { f: 196,  dur: 6,  cInf: 9,    target: workerHead(workerAState) }, // B2 river spring dock
  { f: 270,  dur: 16, cInf: 9.5,  target: workerHead(workerBState) }, // B2 intake survey
  { f: 340,  dur: 18, cInf: 8.5,  target: workerHead(workerAState) }, // B2 uphill bucket climb
  { f: 440,  dur: 8,  cInf: 13,   target: workerHead(workerAState) }, // B3 Man A coin counting CU
  { f: 535,  dur: 24, cInf: 12,   target: workerHead(workerBState) }, // B3 Man B blistered hands CU
  { f: 620,  dur: 20, cInf: 9,    target: () => [0.2, 4.1, -16.0] },  // B3 4 villagers laughing MS
  { f: 742,  dur: 6,  cInf: 13,   target: () => [VALVE_POS[0] - 0.3, VALVE_POS[1] + 0.15, VALVE_POS[2]] }, // B4 valve CU
  { f: 883,  dur: 8,  cInf: 11,   target: () => [VALVE_POS[0] - 0.3, VALVE_POS[1] + 0.25, VALVE_POS[2]] }, // B4 burst impact
  { f: 960,  dur: 24, cInf: 8,    target: () => [0.4, 4.1, -12.5] },  // B4 villagers on ridge MS
  { f: 1050, dur: 40, cInf: 13.5, target: workerHead(workerBState) }, // B4 empty pockets despair CU
  { f: 1156, dur: 14, cInf: 12.5, target: () => [VALVE_POS[0] - 0.2, VALVE_POS[1] + 0.15, VALVE_POS[2]] }, // B5 repair collar CU
  { f: 1245, dur: 24, cInf: 8.5,  target: (f) => lerpV3([PIPE_X, 2.3, -2.0], [CISTERN_POS[0], 3.7, CISTERN_POS[2]], smooth((f - 1245) / 95)) }, // B5 pipeline chase
  { f: 1356, dur: 6,  cInf: 10.5, target: workerHead(workerAState) }, // B6 Man A uphill struggle CU/MS
  { f: 1396, dur: 60, cInf: 10,   target: () => [9.8, 3.8, -15.6] },   // B6 transition smoothly ahead toward Cottage Archway
  { f: 1475, dur: 24, cInf: 11.5, target: () => [13.3, 3.65, -15.4] }, // B6 cottage sleeping + chest CU/MS
  { f: 1632, dur: 60, cInf: 5.5,  target: () => [2.4, 3.5, -13.6] },   // B6 elevated finale pullback WS (only after portal exit!)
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
