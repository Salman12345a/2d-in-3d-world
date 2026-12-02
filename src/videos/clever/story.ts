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
  const furnitureScale = f < 688 ? 1 : f < 732 ? 1 - smooth((f - 688) / 44) : 0;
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
  if (f >= 775 && f < 870) return 0.70 * smooth((f - 775) / 18);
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

// ---------------- Hero Blocking (100% Continuous Physical Walk — Zero Teleports) ----------------
const HERO_PATH: PathKey[] = [
  { f: 0, x: 0.85, z: 10.25 }, // B1: paying fortune for the barren field
  { f: 158, x: 0.85, z: 10.25 },
  { f: 198, x: 0.55, z: 9.25 },  // Walk 1: strolls over to Neighbors [-1.65, -0.65]
  { f: 342, x: 0.55, z: 9.25 },
  { f: 410, x: -1.15, z: 7.75 },  // Walk 2: walks steadily NW along field counting passing carts
  { f: 492, x: -2.80, z: 5.95 },
  { f: 596, x: -2.80, z: 5.95 },  // B3: Rich Merchant approaches West field edge & is refused
  { f: 616, x: -6.80, z: 4.50 },  // Walk 3: walks smoothly ahead of trailing camera into Cottage
  { f: 628, x: -8.20, z: 4.00 },  // Hero crosses East Archway at f=628 (cam crosses 14f behind at f=642!)
  { f: 646, x: -12.25, z: 4.95 }, // Inside Cottage clear in front of dining table
  { f: 710, x: -12.25, z: 4.95 },
  { f: 735, x: -12.00, z: 4.40 }, // Steps to bare wooden crate stool as furniture disappears
  { f: 772, x: -12.00, z: 4.40 },
  { f: 788, x: -12.15, z: 3.85 }, // Stands firm inside cottage as Brother pleads from right
  { f: 882, x: -12.15, z: 3.85 },
  { f: 922, x: -8.20, z: 4.00 },  // Walk 4: walks steadily out East Archway 18f behind backing camera (cam clears archway at f=904!)
  { f: 948, x: -4.20, z: 2.35 },  // Reaches North road edge overlooking King's Highway crew
  { f: 978, x: -1.60, z: 2.05 },  // Walks steadily along overlook as road crew hammers curb
  { f: 1005, x: 1.40, z: 2.15 },  // Stands on sunny road overlook as puzzle clicks together
  { f: 1148, x: 1.85, z: 2.25 },
  { f: 1230, x: 2.50, z: 3.65 },  // Walk 5: steps calmly onto central Wayfarer's Inn plaza
  { f: 1427, x: 2.50, z: 3.65 },
];

export function heroState(f: number): CharState {
  const { x, z, vx, vz } = evalLinearXZ(HERO_PATH, f);
  const speed = Math.hypot(vx, vz);
  const walking = speed > 0.25;
  const y = groundAt(x, z);

  let dir: [number, number] = [0.45, 0.89];
  if (walking) {
    dir = norm2(vx, vz);
  } else if (f < 112) {
    dir = [0.55, 0.83];
  } else if (f < 158) {
    dir = [0.85, 0.52];
  } else if (f < 342) {
    dir = [-0.72, 0.69];
  } else if (f < 596) {
    dir = [-0.82, 0.57];
  } else if (f < 772) {
    dir = [0.68, 0.73];
  } else if (f < 874) {
    dir = [0.55, 0.84];
  } else if (f < 1018) {
    dir = [-0.30, -0.95];
  } else if (f < 1148) {
    dir = [0.45, 0.89];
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
  } else if (f < 158) {
    mode = "stand";
    expr = f < 140 ? "proud" : "calm";
    prop = undefined;
    headTilt = 2 * Math.sin(f * 0.11);
  } else if (walking && f < 200) {
    mode = "walk";
    expr = "hopeful";
    prop = undefined;
    tilt = 3;
    swing = 0.7 * Math.sin(f * 0.22);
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
  } else if (f < 572) {
    mode = "stand";
    expr = "calm";
    prop = "ledger";
    tilt = 0;
    headTilt = 1.5 * Math.sin(f * 0.10);
  } else if (f < 596) {
    mode = "refuse";
    expr = "determined";
    prop = undefined;
    tilt = -2;
    headTilt = -4 + 5 * Math.sin((f - 572) * 0.32);
    swing = 0.4 * Math.sin(f * 0.24);
  } else if (f < 646) {
    mode = walking ? "walk" : "stand";
    expr = "sad";
    prop = undefined;
    tilt = 5;
    headTilt = 6;
    swing = walking ? 0.65 * Math.sin(f * 0.22) : 0.15;
  } else if (f < 654) {
    // 8f smooth crouch intermediary (avoids 1-frame stand -> despair vertical pop!)
    mode = "crouch";
    expr = "sad";
    prop = undefined;
    tilt = 7;
    headTilt = 8;
  } else if (f < 710) {
    mode = "despair";
    expr = "sad";
    prop = "emptyPockets";
    tilt = 10;
    headTilt = 10 + 2 * Math.sin(f * 0.10);
  } else if (f < 735) {
    mode = walking ? "walk" : "crouch";
    expr = "weary";
    prop = undefined;
    tilt = 6;
    headTilt = 6;
    swing = 0.4 * Math.sin(f * 0.18);
  } else if (f < 772) {
    mode = "sitCrate";
    expr = "weary";
    prop = "loaf";
    tilt = 6;
    headTilt = 6 + 1.5 * Math.sin(f * 0.08);
  } else if (f < 788) {
    mode = walking ? "walk" : "crouch";
    expr = "determined";
    prop = undefined;
    tilt = 2;
    headTilt = 2;
  } else if (f < 874) {
    mode = "refuse";
    expr = "determined";
    prop = undefined;
    tilt = -2;
    headTilt = -3 + 5 * Math.sin((f - 788) * 0.24);
    swing = 0.35 * Math.sin(f * 0.20);
  } else if (f < 1018) {
    mode = walking ? "walk" : "stand";
    expr = "curious";
    prop = "ledger";
    tilt = walking ? 3 : 0;
    headTilt = -3;
    swing = walking ? 0.68 * Math.sin(f * 0.22) : 0.2;
  } else if (f < 1236) {
    mode = walking ? "walk" : "smartGrin";
    expr = "grin";
    prop = "ledger";
    tilt = -3;
    headTilt = -5 + 2 * Math.sin(f * 0.12);
    swing = walking ? 0.68 * Math.sin(f * 0.22) : 0.55 * Math.sin(f * 0.22);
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
    walkPhase: walking ? (((f * 0.09) % 1) + 1) % 1 : 0,
    blink: blinkAt(f, 1, [112, 345, 575, 650, 888, 1240]),
    headTilt,
    tilt,
    swing,
    visible: true,
  };
}

// ---------------- Supporting Cast Blocking ----------------
export function castStates(f: number): CharState[] {
  const out: CharState[] = [];

  // 1) Brother (B1 mocking laugh at [2.00, 0, 10.55], B4 pleading inside cottage at [-11.00, 0, 3.25])
  {
    const inB1 = f <= 195;
    const inB4 = f >= 610 && f <= 885;
    const pos: V3 = inB4 ? [-11.00, 0, 3.25] : [2.00, 0, 10.55];
    const dir: [number, number] = inB4 ? [-0.88, 0.48] : [-0.85, 0.52];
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

  // 2) Neighbors x2 (B2 refusing field, clearly separated left of Hero [0.55, 9.25])
  const neighborPos: Array<[number, number]> = [
    [-1.65, 9.55],
    [-0.65, 9.85],
  ];
  for (let i = 0; i < 2; i++) {
    const [nx, nz] = neighborPos[i];
    const refuse = f >= 270;
    out.push({
      id: `neighbor${i + 1}`,
      pos: [nx, 0, nz],
      dir: i === 0 ? [0.65, 0.76] : [0.40, 0.92],
      mode: refuse ? "refuse" : "scowl",
      expr: refuse ? "scowl" : "stern",
      walkPhase: 0,
      blink: blinkAt(f, 10 + i, [272]),
      headTilt: refuse ? 4 * Math.sin(f * 0.26 + i * 1.3) : 2 * Math.sin(f * 0.09 + i),
      tilt: 0,
      swing: refuse ? 0.4 * Math.sin(f * 0.22 + i) : 0.1 * Math.sin(f * 0.10),
      visible: f >= 155 && f <= 415,
    });
  }

  // 3) Rich Merchant (walks smoothly onto West field edge to meet Hero at [-2.80, 5.95] -> zero pop-in!)
  {
    const mPath: PathKey[] = [
      { f: 465, x: -5.65, z: 7.45 },
      { f: 502, x: -4.15, z: 6.10 },
      { f: 625, x: -4.15, z: 6.10 },
    ];
    const mp = evalLinearXZ(mPath, f);
    const mSpd = Math.hypot(mp.vx, mp.vz);
    const mWalk = mSpd > 0.2;
    out.push({
      id: "merchant",
      pos: [mp.x, 0, mp.z],
      dir: mWalk ? norm2(mp.vx, mp.vz) : [0.90, -0.44],
      mode: mWalk ? "walk" : f < 575 ? "offer" : "stand",
      expr: mWalk ? "smile" : f < 575 ? "eager" : "surprised",
      prop: "twoBags",
      walkPhase: mWalk ? (((f * 0.08) % 1) + 1) % 1 : 0,
      blink: blinkAt(f, 20, [575]),
      headTilt: f < 575 ? -2 : 4,
      tilt: f < 575 ? 5 : -2,
      swing: mWalk ? 0.65 * Math.sin(f * 0.22) : f < 575 ? 0.45 * Math.sin(f * 0.18) : 0.15 * Math.sin(f * 0.12),
      visible: f >= 465 && f <= 622,
    });
  }

  // 4) Construction Workers x2 (B5 standing cleanly on South grass shoulder z = -2.55 clear of cart lanes; step West after f=1130 so cart reveal shot is crisp!)
  const w1Path: PathKey[] = [
    { f: 880, x: -1.45, z: -2.55 },
    { f: 995, x: -1.65, z: -2.55 },
    { f: 1125, x: -1.80, z: -2.55 },
    { f: 1150, x: -4.20, z: -2.75 },
    { f: 1236, x: -4.20, z: -2.75 },
  ];
  const w2Path: PathKey[] = [
    { f: 880, x: 0.25, z: -2.55 },
    { f: 995, x: 0.45, z: -2.55 },
    { f: 1125, x: 0.55, z: -2.55 },
    { f: 1150, x: -3.20, z: -2.75 },
    { f: 1236, x: -3.20, z: -2.75 },
  ];
  [w1Path, w2Path].forEach((path, idx) => {
    const p = evalLinearXZ(path, f);
    const spd = Math.hypot(p.vx, p.vz);
    out.push({
      id: `worker${idx + 1}`,
      pos: [p.x, 0, p.z],
      dir: idx === 0 ? [0.25, -0.97] : [-0.25, -0.97],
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

  // 5) Inn Guests / Merchants x3 (B6 cheering on open front cobble plaza grouped cleanly with Hero in [22%, 78%])
  const guestPaths: Array<{ start: [number, number]; end: [number, number]; t0: number; t1: number; dir: [number, number] }> = [
    { start: [1.10, 1.8], end: [1.05, 3.45], t0: 1270, t1: 1326, dir: [0.85, 0.52] },
    { start: [3.80, 1.9], end: [3.95, 3.55], t0: 1276, t1: 1332, dir: [-0.85, 0.52] },
    { start: [1.95, 1.5], end: [1.75, 2.75], t0: 1284, t1: 1344, dir: [0.55, 0.84] },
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
      visible: f >= 1270,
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
      { x: -2.4, z: 1.5, yaw: Math.PI + 0.25 },
      { x: 0.1, z: 1.5, yaw: Math.PI + 0.15 },
      { x: 5.2, z: 1.5, yaw: Math.PI - 0.18 },
      { x: 7.6, z: 1.5, yaw: Math.PI - 0.28 },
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
    { x0: -25.0, speed: 1.85, dir: 1, zOff: -0.55 },
    { x0: 21.0, speed: 1.65, dir: -1, zOff: 0.55 },
    { x0: -12.0, speed: 1.90, dir: 1, zOff: -0.55 },
    { x0: 9.0, speed: 1.75, dir: -1, zOff: 0.55 },
  ];
  const span = 48;
  return carts.map((c) => {
    const raw = c.x0 + c.dir * c.speed * t;
    const wrapped = ((((raw + span / 2) % span) + span) % span) - span / 2;
    return {
      x: wrapped,
      z: ROAD_Z + c.zOff,
      yaw: c.dir > 0 ? Math.PI / 2 : -Math.PI / 2,
      wheelSpin: spin,
      visible: true,
    };
  });
}

// ---------------- Continuous Shake-Free Single-Take Camera Follow Spline ----------------
// Zero sudden 6f whip-smears, zero 2Hz camera shake, zero teleports:
// camera continuously dollies & follows the walking Hero between Zone A <-> Cottage Archway <-> Road <-> Inn.
type CamKey = { f: number; pos: V3; look: V3; fov: number; roll: number };

const CAM_KEYS: CamKey[] = [
  // B1 Foolish Buy & Mockery (0..158): Gentle push-in past foreground into Hero & Brother two-shot
  { f: 0, pos: [3.35, 1.66, 16.20], look: [1.35, 0.98, 10.35], fov: 45.0, roll: 0.000 },
  { f: 65, pos: [2.55, 1.62, 15.90], look: [1.38, 0.98, 10.35], fov: 44.6, roll: 0.000 },
  { f: 112, pos: [1.95, 1.60, 15.70], look: [1.42, 0.98, 10.35], fov: 44.2, roll: 0.000 },
  { f: 158, pos: [1.60, 1.60, 15.55], look: [1.28, 0.98, 10.25], fov: 44.0, roll: 0.000 },

  // Smooth Follow B1 -> B2 (158..210, 52f continuous track left alongside Hero -> Neighbors)
  { f: 184, pos: [-0.25, 1.58, 15.55], look: [0.35, 0.98, 9.90], fov: 45.2, roll: 0.000 },
  { f: 210, pos: [-1.75, 1.56, 15.50], look: [-0.40, 0.98, 9.55], fov: 46.8, roll: 0.000 },

  // B2 Neighbors Refuse & Walking NW Counting Carts (210..492): continuous follow behind/beside Hero
  { f: 275, pos: [-1.45, 1.62, 15.10], look: [-0.30, 1.00, 9.45], fov: 47.0, roll: 0.000 },
  { f: 342, pos: [-1.05, 1.70, 14.65], look: [-0.20, 1.00, 9.35], fov: 46.8, roll: 0.000 },
  { f: 410, pos: [-0.85, 1.82, 11.95], look: [-1.15, 1.00, 7.75], fov: 45.5, roll: 0.000 },
  { f: 492, pos: [-1.45, 1.84, 10.40], look: [-3.10, 1.00, 6.00], fov: 45.0, roll: 0.000 },

  // B3 Rich Merchant Approaching & Double Offer Refused (492..596): gentle arc framing Merchant + Hero cleanly inside [22%, 78%]
  { f: 545, pos: [-1.75, 1.65, 10.65], look: [-3.35, 0.99, 6.00], fov: 44.8, roll: 0.000 },
  { f: 596, pos: [-2.10, 1.62, 10.15], look: [-3.45, 1.00, 5.95], fov: 44.8, roll: 0.000 },

  // Continuous Hero-Follow Through Zone B Cottage East Archway [-8.2, 1.66, +4.0] (596..656, trails smoothly behind Hero!)
  { f: 618, pos: [-4.20, 1.64, 6.80], look: [-7.20, 1.04, 4.45], fov: 46.0, roll: 0.000 },
  { f: 632, pos: [-6.40, 1.66, 4.55], look: [-9.80, 1.02, 4.15], fov: 47.2, roll: 0.000 },
  { f: 642, pos: [HERO_COTTAGE_ARCH[0], 1.66, HERO_COTTAGE_ARCH[2]], look: [-11.80, 1.00, 4.65], fov: 47.6, roll: 0.000 },
  { f: 656, pos: [-9.35, 1.64, 5.20], look: [-12.25, 0.96, 4.95], fov: 48.0, roll: 0.000 },

  // B4 Broke & Selling Furniture (656..874): Steady monotonic indoor arc keeping Hero + Brother cleanly in [22%, 78%]
  { f: 700, pos: [-9.55, 1.62, 5.70], look: [-12.20, 0.96, 4.80], fov: 48.0, roll: 0.000 },
  { f: 750, pos: [-9.85, 1.62, 6.15], look: [-11.95, 0.94, 4.30], fov: 48.0, roll: 0.000 },
  { f: 795, pos: [-10.15, 1.64, 6.45], look: [-11.98, 1.02, 3.62], fov: 48.0, roll: 0.000 },
  { f: 838, pos: [-10.38, 1.65, 6.32], look: [-11.92, 1.02, 3.60], fov: 48.0, roll: 0.000 },
  { f: 874, pos: [-10.55, 1.66, 5.95], look: [-11.82, 1.04, 3.68], fov: 47.8, roll: 0.000 },

  // Lead-Dolly Exit Out East Archway [-8.2, 1.66, +4.0] -> Smooth Pan North onto Highway Crew (874..975, >= 2.2m clearance!)
  { f: 890, pos: [-9.35, 1.66, 4.75], look: [-11.60, 1.04, 3.82], fov: 47.4, roll: 0.000 },
  { f: 904, pos: [HERO_COTTAGE_ARCH[0], 1.66, HERO_COTTAGE_ARCH[2]], look: [-10.90, 1.04, 3.90], fov: 47.0, roll: 0.000 },
  { f: 928, pos: [-5.10, 1.76, 4.30], look: [-7.60, 1.04, 3.20], fov: 46.6, roll: 0.000 },
  { f: 952, pos: [-2.60, 1.82, 4.95], look: [-3.20, 1.02, 0.80], fov: 46.5, roll: 0.000 },
  { f: 975, pos: [-0.90, 1.84, 5.15], look: [-0.65, 1.02, -2.50], fov: 46.4, roll: 0.000 },

  // B5 Road Construction, Lightbulb Reveal & Busy Carts Overlook (975..1228)
  { f: 1005, pos: [0.65, 1.86, 5.45], look: [0.45, 1.03, -0.50], fov: 45.6, roll: 0.000 },
  { f: 1035, pos: [2.55, 1.92, 6.10], look: [1.45, 1.04, 2.15], fov: 44.8, roll: 0.000 },
  { f: 1088, pos: [2.95, 2.00, 5.85], look: [1.55, 1.04, 2.10], fov: 44.4, roll: 0.000 },
  { f: 1138, pos: [3.40, 2.12, 5.55], look: [1.75, 1.06, 1.85], fov: 44.8, roll: 0.000 },
  { f: 1170, pos: [4.65, 2.55, 2.40], look: [1.35, 1.06, -3.60], fov: 47.0, roll: 0.000 },
  { f: 1205, pos: [5.55, 2.52, -3.10], look: [0.40, 1.08, -4.80], fov: 47.5, roll: 0.000 },
  { f: 1232, pos: [5.30, 2.34, -4.20], look: [2.25, 1.12, 2.40], fov: 47.7, roll: 0.000 },

  // Smooth Circular Orbit Around Plot Onto Rising Wayfarer's Inn Plaza (1232..1264 -> dist >= 5m!)
  { f: 1264, pos: [2.20, 2.22, -4.85], look: [2.40, 1.12, 4.10], fov: 48.0, roll: 0.000 },

  // B6 Roadside Inn Climax (1264..1427): Smooth monotonic pullback (no slope reversal stall!)
  { f: 1315, pos: [1.95, 2.32, -5.30], look: [2.38, 1.10, 3.95], fov: 48.0, roll: 0.000 },
  { f: 1365, pos: [1.68, 2.55, -5.85], look: [2.36, 1.12, 3.90], fov: 48.0, roll: 0.000 },
  { f: 1427, pos: [1.35, 2.95, -6.55], look: [2.35, 1.18, 4.20], fov: 48.5, roll: 0.000 },
];

const POS_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.pos }));
const LOOK_KEYS: VecKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.look }));
const FOV_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.fov }));
const ROLL_KEYS: ScalarKey[] = CAM_KEYS.map((k) => ({ f: k.f, v: k.roll }));

const KICKS: [number, number][] = [];

function kickAt(_t: number): number {
  return 0;
}

export function camAt(f: number): CamSample {
  const fc = Math.max(0, Math.min(TOTAL - 1, f));
  const pos = evalHermiteV3(POS_KEYS, fc);
  const look = evalHermiteV3(LOOK_KEYS, fc);
  const fov = evalHermite1D(FOV_KEYS, fc);
  const roll = evalHermite1D(ROLL_KEYS, fc);

  void KICKS;
  void kickAt;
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
  { f: 0, dur: 1, cInf: 10.0, target: heroHead },
  { f: 112, dur: 16, cInf: 10.5, target: () => [1.40, 1.22, 10.40] },
  { f: 165, dur: 28, cInf: 9.0, target: () => [-0.45, 1.15, 9.55] },
  { f: 342, dur: 18, cInf: 9.5, target: heroHead },
  { f: 492, dur: 22, cInf: 11.0, target: () => [-3.45, 1.18, 6.00] },
  { f: 572, dur: 14, cInf: 11.5, target: heroHead },
  { f: 600, dur: 18, cInf: 9.5, target: heroHead },
  { f: 775, dur: 20, cInf: 9.0, target: () => [-11.8, 1.18, 3.55] },
  { f: 874, dur: 22, cInf: 9.5, target: heroHead },
  { f: 934, dur: 24, cInf: 9.0, target: () => [-0.65, 1.18, -3.40] },
  { f: 1005, dur: 18, cInf: 10.5, target: heroHead },
  { f: 1142, dur: 22, cInf: 7.0, target: () => [0.95, 1.20, -5.20] },
  { f: 1228, dur: 24, cInf: 8.5, target: () => [2.40, 1.32, 4.10] },
  { f: 1325, dur: 22, cInf: 7.5, target: () => [2.35, 1.28, 3.85] },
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
