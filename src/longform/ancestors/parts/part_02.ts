/**
 * Part 02 (`00:52..01:50`, 1737f) — World Without Money (`w2_camp`).
 * Incoming whip finishes smoothly (`f=0..3`), followed by 100% Continuous Hero-Follow across camp & forest creek!
 * Exports `PART_02_END` for zero-cut handoff into Part 03.
 */
import {
  TRIBAL_HERO, TRIBAL_GATHERER, TRIBAL_HUNTER, TRIBAL_ELDER, TRIBAL_KID,
} from "../shared/toon";
import {
  PartSpec, CamKey, DofKey, MoodKey, PathKey,
  evalCamKeys, evalDofKeys, evalMoodKeys, evalPathXZ,
} from "../shared/types";

export const PART_02_FRAMES = 1737;

const CAM_KEYS: CamKey[] = [
  [0,    [-1.75, 1.55,  6.20], [-3.40, 1.15,  2.75], 40], // clear unobstructed view at open shelter mouth!
  [155,  [-1.65, 1.82,  5.25], [-1.85, 1.25,  0.65], 40], // fire tending + kids playing!
  [355,  [ 0.85, 1.95,  4.60], [-0.45, 1.35, -0.60], 40], // artisan basket/tools + discussion
  [650,  [-1.65, 1.85, -0.90], [-0.25, 1.35, -5.20], 40], // hero joins foraging group!
  [920,  [-2.10, 1.95, -9.20], [-0.30, 1.30, -14.0], 40], // berry bushes & edible plants
  [1240, [ 2.25, 2.05,-18.50], [ 0.35, 1.15, -24.5], 40], // shrinking river & water clue!
  [1415, [-2.40, 1.95,-11.50], [-0.40, 1.35, -6.50], 40], // returning down trail afternoon
  [1590, [-2.65, 1.92,  4.45], [-0.50, 1.30,  0.40], 40], // peaceful camp prep & free hours!
  [1736, [-2.35, 1.88,  4.95], [-0.70, 1.32,  0.65], 40],
];

const HERO_PATH: PathKey[] = [
  [0,   -3.85,  2.60, 0.45], // sitting clearly visible inside open branch-and-hide shelter!
  [155, -3.15,  2.20, 0.12], // stands smoothly (`8f+` crouch rise)
  [360, -1.85,  0.90, 0.00], // approaches fire & basket weavers
  [655, -0.40, -3.20, 0.00], // joins foraging band heading north along trail
  [930, -0.50,-13.50, 0.00], // examines berry bushes & ground tracks
  [1245, 0.45,-24.00, 0.25], // crouches beside shrinking crystal creek
  [1415,-0.25,-12.50, 0.00], // returns smoothly toward camp
  [1585,-1.20,  1.25, 0.00], // tends meal/water by campfire
  [1736,-1.35,  1.35, 0.08],
];

const DOF_KEYS: DofKey[] = [
  [0,   [-4.15, 1.05,  2.15], 10],
  [220, [-0.15, 1.25,  0.25],  8],
  [655, [-0.40, 1.40, -3.20],  8],
  [1245,[ 0.45, 1.10,-24.00],  9],
  [1600,[-1.20, 1.35,  1.25],  7],
  [1736,[-1.00, 1.35,  1.10],  7],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.72, 0.10, 0.18], // crisp cold morning dawn
  [450,  0.92, 0.08, 0.00], // clean morning daylight
  [1350, 0.78, 0.22, 0.00], // warm afternoon return
  [1736, 0.75, 0.25, 0.00],
];

export const PART_02_END = {
  world: "w2_camp" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  heroXZ: [-1.35, 1.35] as [number, number],
  crouch01: 0.08,
  mood: MOOD_KEYS[MOOD_KEYS.length - 1],
};

export const PART_02_SPEC: PartSpec = {
  id: "part_02",
  totalFrames: PART_02_FRAMES,
  initialWorld: "w2_camp",
  // Completes incoming 4f of the 8f whip across Part 01 -> Part 02 boundary (`f=0..3`), then 0 whips for full 57s!
  whips: [{ startFrame: -4, durationFrames: 8, fromWorld: "w1_modern", toWorld: "w2_camp", dir: "right", strength: 0.17 }],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  actorsAt: (f) => {
    const h = evalPathXZ(HERO_PATH, f);
    const guideA = evalPathXZ([[620, 0.9, -4.0], [930, 1.1, -14.2], [1245, -1.1, -24.5], [1460, 0.8, -5.0], [1736, 1.8, 0.8]], f);
    const k1X = 1.6 + Math.sin(f * 0.07) * 1.4;
    const k1Z = -1.6 + Math.cos(f * 0.07) * 1.1;
    const k2X = 1.6 + Math.sin(f * 0.07 - 1.1) * 1.4;
    const k2Z = -1.6 + Math.cos(f * 0.07 - 1.1) * 1.1;

    return [
      {
        id: "hero",
        world: "w2_camp",
        outfit: TRIBAL_HERO,
        pos: [h.x, 0, h.z],
        yaw: h.walking ? h.yaw : 0.4,
        mode: h.walking ? "walk" : f < 130 ? "rest" : f >= 1220 && f < 1320 ? "crouch" : f >= 1580 ? "stand" : "stand",
        crouch01: h.crouch01,
        prop: f >= 1450 && f < 1620 ? "basket" : f >= 860 && f < 1100 ? "spear" : null,
        phase: h.walking ? (f * 0.14) : f * 0.05,
        expr: f >= 1610 ? "smile" : undefined,
        blink: f % 112 >= 2 && f % 112 <= 5,
        seed: 10,
      },
      {
        id: "camp_elder",
        world: "w2_camp",
        outfit: TRIBAL_ELDER,
        pos: [2.2, 0, -0.5],
        yaw: -0.9,
        mode: f >= 460 && f < 640 ? "point" : "work",
        crouch01: 0.35,
        prop: "basket",
        phase: f * 0.08,
        talk: f >= 570 && f < 645,
        seed: 22,
      },
      {
        id: "forage_guide",
        world: "w2_camp",
        outfit: TRIBAL_GATHERER,
        pos: [guideA.x, 0, guideA.z],
        yaw: guideA.walking ? guideA.yaw : -0.4,
        mode: guideA.walking ? "walk" : "point",
        prop: "basket",
        phase: f * 0.14,
        talk: f >= 1060 && f < 1265,
        seed: 33,
      },
      {
        id: "hunter_ally",
        world: "w2_camp",
        outfit: TRIBAL_HUNTER,
        pos: [-2.3, 0, -1.8],
        yaw: 0.7,
        mode: "work",
        prop: "spear",
        phase: f * 0.07,
        seed: 44,
      },
      {
        id: "kid_a",
        world: "w2_camp",
        outfit: TRIBAL_KID,
        pos: [k1X, 0, k1Z],
        yaw: Math.atan2(Math.cos(f * 0.07), -Math.sin(f * 0.07)),
        mode: "walk",
        phase: f * 0.24,
        scale: 0.78,
        seed: 55,
      },
      {
        id: "kid_b",
        world: "w2_camp",
        outfit: TRIBAL_KID,
        pos: [k2X, 0, k2Z],
        yaw: Math.atan2(Math.cos(f * 0.07 - 1.1), -Math.sin(f * 0.07 - 1.1)),
        mode: "walk",
        phase: f * 0.24 + 1.5,
        scale: 0.76,
        seed: 56,
      },
    ];
  },
};
