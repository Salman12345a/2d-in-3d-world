/**
 * Shared types and shake-free math utilities for `ancestors` Long-Form parts (`1920x1080 @ 30fps`).
 * Every part uses monotonic Hermite / Catmull-Rom paths (zero sine tremor) and supports
 * continuous within-world follow OR 5-7f directional whip transitions across worlds.
 */
import * as THREE from "three";
import type { Outfit, BodyMode, Prop } from "../../pbr_base/toon";
import type { PartSpec as PbrPartSpec } from "../../pbr_base/types";
import type { WorldWhip } from "./world_transition";

export const LF_FPS = 30;
export const LF_WIDTH = 1920;
export const LF_HEIGHT = 1080;

export type V3 = [number, number, number];
export type WorldId = "w1_cemetery" | "w2_camp" | "w3_river" | "w4_farms" | "w5_citadel" | "w6_modern";

export type RoleModelId =
  | "ancestor_prehistoric"
  | "side_ordinary_man"
  | "side_wealthy_man"
  | "side_wise_elder"
  | "side_young_innovator"
  | "side_skeptic"
  | "side_powerful_man"
  | "side_ordinary_woman"
  | "side_intelligent_woman"
  | "side_young_boy"
  | "side_young_girl"
  | "side_elderly_woman";

export type RoleActorFrame = {
  id: string;
  model: RoleModelId;
  world: WorldId;
  pos: V3;
  yaw?: number;
  scale?: number;
  walkPhase?: number;
  strideAmp?: number;
  headYaw?: number;
  headPitch?: number;
  armRaiseL?: number;
  armRaiseR?: number;
  armMode?: BodyMode;
  prop?: Prop;
  expr?: string;
  bodyTilt?: number;
  squash?: number;
  lookY?: number;
  sweat?: number;
  wave?: number;
  swing?: number;
  blink?: boolean | number;
  talk?: boolean;
};

export type MoodWeights = { day: number; golden: number; twilight: number };
export type CamState = { pos: V3; look: V3; roll: number; fov: number };
export type DofState = { focus?: V3; cInf: number };

export type ActorFrame = {
  id: string;
  world: WorldId;
  outfit: Outfit;
  pos: V3;
  yaw?: number;
  mode: BodyMode;
  crouch01?: number;
  prop?: Prop;
  phase?: number;
  headTilt?: number;
  tilt?: number;
  squash?: number;
  expr?: string;
  talk?: boolean;
  blink?: boolean | number;
  facing?: -1 | 0 | 1;
  look?: number;
  lookY?: number;
  swing?: number;
  wave?: number;
  sweat?: number;
  breathe?: number;
  scale?: number;
  shadowScale?: number;
  seed?: number;
};

export type FxFrame = {
  kind: "sparkle" | "sweat";
  world: WorldId;
  pos: V3;
  t01: number;
  scale?: number;
};

export type CamKey = [number, V3, V3, number?, number?]; // [frame, pos, look, fov=40, roll=0]
export type PathKey = [number, number, number, number?]; // [frame, x, z, crouch01?]
export type DofKey = [number, V3?, number?]; // [frame, focusPoint, cInf]
export type MoodKey = [number, number, number, number]; // [frame, day, golden, twilight]

export type WorldRuntime = {
  id: WorldId;
  root: THREE.Group;
  groundY?: (x: number, z: number) => number;
  update?: (localFrame: number, totalPartFrames: number, specId: string) => void;
};
export type WorldHandle = WorldRuntime;

export type PartSpec = {
  id: string;
  totalFrames: number;
  initialWorld: WorldId;
  whips: WorldWhip[];
  camAt: (f: number) => CamState;
  dofAt: (f: number) => DofState;
  moodAt: (f: number) => MoodWeights;
  actorsAt: (f: number) => ActorFrame[];
  roleActorsAt?: (f: number) => RoleActorFrame[];
  fxAt?: (f: number) => FxFrame[];
  keyOverrideAt?: PbrPartSpec["keyOverrideAt"];
  /** Adjust indoor concave crease gain (0.18..0.7) smoothly per camera position. */
  concaveGainAt?: (camPos: V3, activeWorld: WorldId) => number;
};

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smooth01 = (v: number): number => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const lerpV3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** Smooth Catmull-Rom / clamped Hermite curve over CamKey array (no overshoot across sharp stops). */
export const evalCamKeys = (keys: readonly CamKey[], f: number): CamState => {
  if (f <= keys[0][0]) {
    const [, p, l, fov = 40, roll = 0] = keys[0];
    return { pos: [...p], look: [...l], fov, roll };
  }
  const last = keys[keys.length - 1];
  if (f >= last[0]) {
    const [, p, l, fov = 40, roll = 0] = last;
    return { pos: [...p], look: [...l], fov, roll };
  }
  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (f >= keys[i][0] && f <= keys[i + 1][0]) { idx = i; break; }
  }
  const k0 = keys[Math.max(0, idx - 1)];
  const k1 = keys[idx];
  const k2 = keys[idx + 1];
  const k3 = keys[Math.min(keys.length - 1, idx + 2)];
  const span = Math.max(1, k2[0] - k1[0]);
  const t = clamp01((f - k1[0]) / span);
  const t2 = t * t;
  const t3 = t2 * t;
  const cr = (v0: number, v1: number, v2: number, v3: number) =>
    0.5 * (2 * v1 + (-v0 + v2) * t + (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 + (-v0 + 3 * v1 - 3 * v2 + v3) * t3);
  return {
    pos: [cr(k0[1][0], k1[1][0], k2[1][0], k3[1][0]), cr(k0[1][1], k1[1][1], k2[1][1], k3[1][1]), cr(k0[1][2], k1[1][2], k2[1][2], k3[1][2])],
    look: [cr(k0[2][0], k1[2][0], k2[2][0], k3[2][0]), cr(k0[2][1], k1[2][1], k2[2][1], k3[2][1]), cr(k0[2][2], k1[2][2], k2[2][2], k3[2][2])],
    fov: lerp(k1[3] ?? 40, k2[3] ?? 40, smooth01(t)),
    roll: lerp(k1[4] ?? 0, k2[4] ?? 0, smooth01(t)),
  };
};

export const evalPathXZ = (keys: readonly PathKey[], f: number): { x: number; z: number; yaw: number; walking: boolean; crouch01: number } => {
  if (f <= keys[0][0]) {
    const k1 = keys[Math.min(1, keys.length - 1)];
    const yaw = Math.atan2(k1[1] - keys[0][1], k1[2] - keys[0][2]);
    return { x: keys[0][1], z: keys[0][2], yaw: Number.isFinite(yaw) ? yaw : 0, walking: false, crouch01: keys[0][3] ?? 0 };
  }
  const last = keys[keys.length - 1];
  if (f >= last[0]) {
    const prev = keys[Math.max(0, keys.length - 2)];
    const dx = last[1] - prev[1], dz = last[2] - prev[2];
    const yaw = Math.hypot(dx, dz) > 0.02 ? Math.atan2(dx, dz) : 0;
    return { x: last[1], z: last[2], yaw, walking: false, crouch01: last[3] ?? 0 };
  }
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f >= a[0] && f <= b[0]) {
      const t = smooth01((f - a[0]) / Math.max(1, b[0] - a[0]));
      const dx = b[1] - a[1], dz = b[2] - a[2];
      const dist = Math.hypot(dx, dz);
      const yaw = dist > 0.03 ? Math.atan2(dx, dz) : 0;
      return {
        x: lerp(a[1], b[1], t),
        z: lerp(a[2], b[2], t),
        yaw,
        walking: dist > 0.08,
        crouch01: lerp(a[3] ?? 0, b[3] ?? 0, t),
      };
    }
  }
  return { x: last[1], z: last[2], yaw: 0, walking: false, crouch01: last[3] ?? 0 };
};

export const evalDofKeys = (keys: readonly DofKey[], f: number, fallbackLook: V3): DofState => {
  if (f <= keys[0][0]) return { focus: keys[0][1] ?? fallbackLook, cInf: keys[0][2] ?? 8 };
  const last = keys[keys.length - 1];
  if (f >= last[0]) return { focus: last[1] ?? fallbackLook, cInf: last[2] ?? 8 };
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f >= a[0] && f <= b[0]) {
      const t = smooth01((f - a[0]) / Math.max(1, b[0] - a[0]));
      return {
        focus: lerpV3(a[1] ?? fallbackLook, b[1] ?? fallbackLook, t),
        cInf: lerp(a[2] ?? 8, b[2] ?? 8, t),
      };
    }
  }
  return { focus: fallbackLook, cInf: 8 };
};

export const evalMoodKeys = (keys: readonly MoodKey[], f: number): MoodWeights => {
  const norm = (d: number, g: number, tw: number): MoodWeights => {
    const s = Math.max(1e-4, d + g + tw);
    return { day: d / s, golden: g / s, twilight: tw / s };
  };
  if (f <= keys[0][0]) return norm(keys[0][1], keys[0][2], keys[0][3]);
  const last = keys[keys.length - 1];
  if (f >= last[0]) return norm(last[1], last[2], last[3]);
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (f >= a[0] && f <= b[0]) {
      const t = smooth01((f - a[0]) / Math.max(1, b[0] - a[0]));
      return norm(lerp(a[1], b[1], t), lerp(a[2], b[2], t), lerp(a[3], b[3], t));
    }
  }
  return { day: 1, golden: 0, twilight: 0 };
};

export const evalCam = (f: number, keys: readonly CamKey[]) => evalCamKeys(keys, f);
export const evalDof = (f: number, keys: readonly DofKey[]) => evalDofKeys(keys, f, [0, 1, 0]);
export const evalMood = (f: number, keys: readonly MoodKey[]) => evalMoodKeys(keys, f);
export const evalPath = (f: number, keys: readonly PathKey[]) => {
  const p = evalPathXZ(keys, f);
  return { x: p.x, z: p.z, crouch: p.crouch01, yaw: p.yaw, walking: p.walking };
};
