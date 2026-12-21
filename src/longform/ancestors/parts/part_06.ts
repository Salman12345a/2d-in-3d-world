/**
 * Part 06 (`04:40..05:32`, 1556f) — Perforated Seashells, Torchlit Ivory Flute Cavern & Starry Climax (`w6_cave`).
 * 100% continuous seamless handoff from `PART_05_END` (`0` cuts across dig pit -> carved steps -> cave -> stars!).
 */
import { ARCHAEOLOGIST, TRIBAL_HERO } from "../shared/toon";
import {
  PartSpec, CamKey, DofKey, MoodKey, PathKey,
  evalCamKeys, evalDofKeys, evalMoodKeys, evalPathXZ,
} from "../shared/types";
import { PART_05_END } from "./part_05";

export const PART_06_FRAMES = 1556;

const CAM_KEYS: CamKey[] = [
  // Exact match to PART_05_END (`0` seam POP!)
  [0,    PART_05_END.camPos, PART_05_END.camLook, 38],
  [210,  [ 2.05, 1.52,  8.75], [-0.05, 0.78,  6.15], 38], // uncropped archaeologist + emerging shells!
  [440,  [ 2.15, 1.58,  8.55], [ 0.05, 1.05,  6.05], 39], // ornament necklace lifted cleanly
  [685,  [ 1.75, 2.05,  3.80], [ 0.00, 1.45, -3.50], 40], // unbroken glide onto torchlit cavern mouth
  [850,  [ 2.15, 1.85,-10.20], [ 0.00, 1.25,-15.80], 40], // clear view of pedestal & mammoth-ivory flute!
  [1045, [-1.95, 1.80,-11.80], [ 0.00, 1.35,-16.00], 39], // circular orbit as artisan plays ivory flute
  [1240, [-1.60, 2.05,-10.20], [ 0.00, 1.45,-16.80], 40],
  [1435, [ 0.45, 3.25, -4.50], [ 0.00, 1.65,-17.50], 42], // soaring crane pull-back through arch toward stars!
  [1555, [ 0.85, 3.65, -2.80], [ 0.00, 1.75,-18.00], 42],
];

const ARCH_PATH: PathKey[] = [
  [0,   PART_05_END.archXZ[0], PART_05_END.archXZ[1], PART_05_END.crouch01],
  [420, -0.45, 6.05, 0.30], // rises holding perforated shell ornament
  [690, -1.65, 2.80, 0.00],
  [900, -1.75,-12.5, 0.00], // accompanies viewer into cave holding lantern/observing flute
  [1555,-1.85,-13.2, 0.00],
];

const DOF_KEYS: DofKey[] = [
  [0,    [ 0.00, 0.50,  6.10], 10],
  [210,  [ 0.05, 0.75,  6.15],  9],
  [440,  [ 0.10, 1.05,  6.05],  9],
  [850,  [ 0.00, 1.20,-16.00],  9],
  [1150, [ 0.20, 1.40,-16.00],  8],
  [1555, [ 0.00, 1.55,-17.50],  6],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.75, 0.25, 0.00],
  [520,  0.40, 0.50, 0.10],
  [760,  0.00, 0.65, 0.35], // warm torchlit ochre cave
  [1180, 0.00, 0.42, 0.58], // magical starry cavern finale
  [1555, 0.00, 0.38, 0.62],
];

export const PART_06_SPEC: PartSpec = {
  id: "part_06",
  totalFrames: PART_06_FRAMES,
  initialWorld: "w6_cave",
  whips: [],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  concaveGainAt: (pos) => (pos[2] < -4 ? 0.20 : 0.66),
  actorsAt: (f) => {
    const arch = evalPathXZ(ARCH_PATH, f);
    return [
      {
        id: "archaeologist",
        world: "w6_cave",
        outfit: ARCHAEOLOGIST,
        pos: [arch.x, 0.06, arch.z],
        yaw: arch.walking ? arch.yaw : 0.7,
        mode: arch.walking ? "walk" : f < 425 ? "work" : f < 690 ? "offer" : "survey",
        crouch01: arch.crouch01,
        prop: f < 415 ? "brush" : f < 700 ? "shell" : "lantern",
        phase: f * 0.11,
        expr: "smile",
        swing: Math.sin(f * 0.14) * 0.55,
        seed: 90,
      },
      // Ancient artisan carving & playing the mammoth-ivory flute inside the cavern (`f >= 680`)
      ...(f >= 680 ? [{
        id: "cave_artisan",
        world: "w6_cave" as const,
        outfit: TRIBAL_HERO,
        pos: [1.15, 0.06, -16.1] as [number, number, number],
        yaw: -0.65,
        mode: f >= 1060 ? ("stand" as const) : ("work" as const),
        prop: "flute" as const,
        phase: f * 0.09,
        expr: "smile",
        headTilt: f >= 1060 ? 0.14 * Math.sin(f * 0.10) : 0,
        seed: 99,
      }] : []),
    ];
  },
  fxAt: (f) => {
    if (f >= 180 && f < 415) return [{ kind: "sparkle", world: "w6_cave", pos: [0.55, 0.52, 6.25], t01: ((f - 180) % 24) / 24, scale: 0.65 }];
    if (f >= 840 && f < 1360) return [{ kind: "sparkle", world: "w6_cave", pos: [0.00, 1.55, -16.0], t01: ((f - 840) % 28) / 28, scale: 0.85 }];
    return [];
  },
};
