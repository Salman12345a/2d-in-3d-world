import type { ActorFrame, V3 } from "./types";
import { evalIntentPath, lerp, smooth01 } from "./types";

export const CARD_UNIT = 0.00216; // world metres per design pixel at scale 1
export const PROFILE_STEP = 230; // one stance, half a cycle, in design pixels

/** Define once outside actorsAt. Sparse channels keep independent timing.
 * Each key controls the interval leading INTO it. No render-order state. */
export function track(...keys: [number, number, ("ease" | "linear" | "hold")?][]) {
  if (!keys.length || keys.some(([t, v], i) =>
    !Number.isFinite(t) || !Number.isFinite(v) || (i > 0 && t <= keys[i - 1][0]))) {
    throw new Error("Track needs finite keys in strictly increasing frame order");
  }
  return (f: number): number => {
    if (f <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [b, end, easing] = keys[i];
      if (f >= b) continue;
      const [a, start] = keys[i - 1], t = (f - a) / (b - a);
      return lerp(start, end, easing === "hold" ? 0 : easing === "linear" ? t : smooth01(t));
    }
    return keys[keys.length - 1][1];
  };
}

/** Phase follows travelled distance. Match a side-on stance to the profile rig.
 * Carry uses leg animation too, so switch it off when the root stops. */
export function gaitAt(keys: Parameters<typeof evalIntentPath>[0], f: number, scale = 1, loaded = false) {
  if (!keys.length || !(scale > 0)) throw new Error("Gait needs a path and positive scale");
  const path = evalIntentPath(keys, f);
  const mode = path.walking ? (loaded ? "carry" : "walk") : "stand";
  const phase = path.distance / (2 * PROFILE_STEP * CARD_UNIT * scale);
  return { x: path.x, z: path.z, yaw: path.yaw, mode, phase, scale } as const;
}

type Word = { s: number; e: number };
/** Supply ONLY this speaker's aligned words. A rhythmic starting point, not phoneme analysis.
 * Hand-key closures and accents with ActorFrame.mouth when the face fills the screen. */
export function dialogueAt(f: number, words: readonly Word[], fps = 30): Pick<ActorFrame, "talk" | "mouth"> {
  const t = f / fps;
  const word = words.find(w => w.s <= t && t < w.e);
  if (!word) return { talk: false, mouth: "dash" };
  const duration = word.e - word.s;
  const pulse = ((t - word.s) / duration * Math.max(1, Math.round(duration * 4))) % 1;
  return { talk: true, mouth: pulse < 0.16 ? "dash" : pulse < 0.55 ? "O" : pulse < 0.85 ? "o" : "teeth" };
}

/** Intersect the camera-to-grip ray with the vertical billboard. This also works
 * with a pitched/rolled camera. Input origin is the resolved foot anchor.
 * A grip outside the card needs restaging, never clamping away from the prop. */
export function cardPoint(point: V3, origin: V3, camera: V3, scale: number, flip = false): [number, number] {
  const dx = camera[0] - origin[0], dz = camera[2] - origin[2];
  const dist = Math.hypot(dx, dz);
  const x = point[0] - origin[0], z = point[2] - origin[2];
  const depth = dist - (x * dx + z * dz) / dist;
  if (!(dist > 1e-5 && depth > 1e-5 && scale > 0)) throw new Error("Invalid grip depth or actor scale");
  const ratio = dist / depth;
  const side = (x * dz - z * dx) / dist;
  const y = camera[1] - origin[1] + (point[1] - camera[1]) * ratio;
  const unit = CARD_UNIT * scale;
  return [300 + (flip ? -1 : 1) * side * ratio / unit, 975 - y / unit];
}
