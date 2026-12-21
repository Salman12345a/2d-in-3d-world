/**
 * Shot-Cut & Continuous Motion Timeline Helpers (`src/channels/blocky/engine/timeline.ts`).
 */
import type { CamEase, ScoutKey, ShotCam, ShotSpec, V3 } from "./types";

export const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

export function applyEase(u: number, ease: CamEase = "linear"): number {
  const t = clamp01(u);
  if (ease === "smooth") return t * t * (3 - 2 * t);
  if (ease === "easeIn") return t * t;
  if (ease === "easeOut") return 1 - (1 - t) * (1 - t);
  return t;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const lerpV3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

export function findActiveShot(shots: readonly ShotSpec[], frame: number): {
  shot: ShotSpec;
  localFrame: number;
  progress: number;
} {
  for (const s of shots) {
    if (frame >= s.startFrame && frame < s.endFrame) {
      const len = Math.max(1, s.endFrame - s.startFrame);
      const localFrame = frame - s.startFrame;
      return { shot: s, localFrame, progress: localFrame / Math.max(1, len - 1) };
    }
  }
  const last = shots[shots.length - 1];
  const localFrame = Math.max(0, last.endFrame - last.startFrame - 1);
  return { shot: last, localFrame, progress: 1 };
}

export function evalShotCam(cam: ShotCam, localFrame: number, progress: number): {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
} {
  const t = applyEase(progress, cam.ease ?? "linear");
  const pos = cam.toPos ? lerpV3(cam.fromPos, cam.toPos, t) : ([...cam.fromPos] as V3);
  const look = cam.toLook ? lerpV3(cam.fromLook, cam.toLook, t) : ([...cam.fromLook] as V3);
  const fov = lerp(cam.fromFov ?? 42, cam.toFov ?? cam.fromFov ?? 42, t);
  let roll = cam.roll ?? 0;

  if (cam.shakeAmp && cam.shakeAmp > 0) {
    const freq = cam.shakeFreq ?? 1.4;
    const sx = Math.sin(localFrame * freq * 1.37) * cam.shakeAmp;
    const sy = Math.cos(localFrame * freq * 1.91) * cam.shakeAmp * 0.75;
    pos[0] += sx;
    pos[1] += sy;
    look[0] += sx * 0.5;
    look[1] += sy * 0.5;
    roll += Math.sin(localFrame * freq * 2.1) * cam.shakeAmp * 0.15;
  }

  return { pos, look, fov, roll };
}

/** Smooth Catmull-Rom continuous camera & aim rail for single-take world scouts (SKILL.md). */
export function evalScoutRail(keys: readonly ScoutKey[], frame: number): {
  pos: V3;
  look: V3;
  fov: number;
  roll: number;
} {
  if (frame <= keys[0].frame) {
    const k = keys[0];
    return { pos: [...k.pos], look: [...k.look], fov: k.fov ?? 44, roll: k.roll ?? 0 };
  }
  const last = keys[keys.length - 1];
  if (frame >= last.frame) {
    return { pos: [...last.pos], look: [...last.look], fov: last.fov ?? 44, roll: last.roll ?? 0 };
  }
  let idx = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (frame >= keys[i].frame && frame <= keys[i + 1].frame) {
      idx = i;
      break;
    }
  }
  const k0 = keys[Math.max(0, idx - 1)];
  const k1 = keys[idx];
  const k2 = keys[idx + 1];
  const k3 = keys[Math.min(keys.length - 1, idx + 2)];
  const span = Math.max(1, k2.frame - k1.frame);
  const t = (frame - k1.frame) / span;
  const t2 = t * t;
  const t3 = t2 * t;

  const cr = (p0: number, p1: number, p2: number, p3: number) =>
    0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);

  return {
    pos: [
      cr(k0.pos[0], k1.pos[0], k2.pos[0], k3.pos[0]),
      cr(k0.pos[1], k1.pos[1], k2.pos[1], k3.pos[1]),
      cr(k0.pos[2], k1.pos[2], k2.pos[2], k3.pos[2]),
    ],
    look: [
      cr(k0.look[0], k1.look[0], k2.look[0], k3.look[0]),
      cr(k0.look[1], k1.look[1], k2.look[1], k3.look[1]),
      cr(k0.look[2], k1.look[2], k2.look[2], k3.look[2]),
    ],
    fov: lerp(k1.fov ?? 44, k2.fov ?? 44, t),
    roll: lerp(k1.roll ?? 0, k2.roll ?? 0, t),
  };
}

/** Deterministic blink helper (blinks for 3 frames every ~78 frames, staggered by actor seed). */
export function isBlinking(frame: number, seed = 0): boolean {
  const m = (frame + seed * 19) % 82;
  return m >= 0 && m <= 2;
}

/** Smooth syllabic mouth open (0..1) during speaking beats. */
export function talkEnvelope(frame: number, speaking = true): number {
  if (!speaking) return 0;
  return 0.5 + 0.5 * Math.sin(frame * 0.75) * Math.cos(frame * 0.31);
}
