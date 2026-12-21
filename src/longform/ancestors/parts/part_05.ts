/**
 * Part 05 (`03:45..04:40`, 1669f) — Daily Responsibilities, Agta Farming Paradox & The Dig Clue.
 *   - f=0..492: `w4_study` (continuous handoff from `PART_04_END`: meals, shelters, tools, kids)
 *   - f=493..499: 6f WHIP PAN (`w4_study -> w5_agta`) during 0.72s silence
 *   - f=499..1282: `w5_agta` (continuous terraced uphill chores vs forest leisure -> less leisure, especially women!)
 *   - f=1283..1289: 6f WHIP PAN (`w5_agta -> w6_cave`) during 0.78s silence
 *   - f=1289..1668: `w6_cave` (archaeologist crouching & gently brushing earth -> hands off seamlessly to Part 06!)
 */
import {
  TRIBAL_HERO, TRIBAL_GATHERER, TRIBAL_KID, PROFESSOR_LEE, AGTA_FARMER, ARCHAEOLOGIST,
} from "../shared/toon";
import {
  PartSpec, CamKey, DofKey, MoodKey, PathKey,
  evalCamKeys, evalDofKeys, evalMoodKeys, evalPathXZ,
} from "../shared/types";
import { PART_04_END } from "./part_04";

export const PART_05_FRAMES = 1669;

const CAM_KEYS: CamKey[] = [
  // Exact continuous match to PART_04_END!
  [0,    PART_04_END.camPos, PART_04_END.camLook, 40],
  [250,  [-3.80, 1.95, -7.80], [-0.80, 1.25,-12.20], 40], // Ju'hoansi hearth, shelters & child care
  [492,  [-4.40, 2.15, -9.20], [-0.40, 1.35,-12.60], 40],
  // World 5 Agta Terraced Fields (`w5_agta`) after whip at f=493..499
  [500,  [-5.60, 2.20,  2.80], [-2.50, 1.40, -3.50], 40], // cool forest edge first
  [780,  [ 0.20, 2.35,  3.20], [ 1.40, 1.55, -4.50], 40], // pans smoothly across Agta women hoeing crop rows!
  [1080, [ 3.60, 2.55, -0.80], [ 1.20, 1.50, -7.20], 40], // elevated view showing steep relentless terraced chores
  [1282, [ 4.20, 2.65, -1.60], [ 1.10, 1.55, -7.50], 40],
  // World 6 Dig Pit (`w6_cave`) after whip at f=1283..1289
  [1290, [ 2.95, 2.05,  9.40], [ 0.05, 1.05,  6.00], 40], // grid-roped excavation trench
  [1540, [ 1.85, 1.55,  8.15], [ 0.05, 0.72,  6.05], 39], // archaeologist brushing earth layers gently!
  [1668, [ 1.55, 1.42,  7.85], [ 0.00, 0.58,  6.05], 38],
];

const ARCH_PATH: PathKey[] = [
  [1289, -0.35, 6.20, 0.65],
  [1668, -0.25, 6.10, 0.72],
];

const DOF_KEYS: DofKey[] = [
  [0,    PART_04_END.camLook,  8],
  [505,  [-2.50, 1.40, -3.50], 8],
  [850,  [ 1.40, 1.50, -4.50], 9],
  [1295, [ 0.05, 0.85,  6.05], 10],
  [1668, [ 0.00, 0.50,  6.05], 11],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.92, 0.08, 0.00],
  [500,  0.86, 0.14, 0.00],
  [1100, 0.65, 0.35, 0.00],
  [1290, 0.80, 0.20, 0.00],
  [1668, 0.75, 0.25, 0.00],
];

export const PART_05_END = {
  world: "w6_cave" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  archXZ: [-0.25, 6.10] as [number, number],
  crouch01: 0.72,
};

export const PART_05_SPEC: PartSpec = {
  id: "part_05",
  totalFrames: PART_05_FRAMES,
  initialWorld: "w4_study",
  whips: [
    { startFrame: 493, durationFrames: 6, fromWorld: "w4_study", toWorld: "w5_agta", dir: "right", strength: 0.16 },
    { startFrame: 1283, durationFrames: 6, fromWorld: "w5_agta", toWorld: "w6_cave", dir: "left", strength: 0.17 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  actorsAt: (f) => {
    if (f < 496) {
      return [
        {
          id: "ju_woman",
          world: "w4_study",
          outfit: TRIBAL_GATHERER,
          pos: [-2.2, 0, -10.8],
          yaw: 0.5,
          mode: "work",
          crouch01: 0.35,
          prop: "bread_basket",
          phase: f * 0.11,
          seed: 71,
        },
        {
          id: "ju_man",
          world: "w4_study",
          outfit: TRIBAL_HERO,
          pos: [0.4, 0, -12.4],
          yaw: -0.4,
          mode: "work",
          prop: "spear",
          phase: f * 0.10,
          seed: 72,
        },
        {
          id: "ju_kid",
          world: "w4_study",
          outfit: TRIBAL_KID,
          pos: [-1.1 + Math.sin(f * 0.08) * 1.1, 0, -13.8],
          yaw: 0.2,
          mode: "walk",
          phase: f * 0.22,
          scale: 0.78,
          seed: 73,
        },
        {
          id: "prof_lee",
          world: "w4_study",
          outfit: PROFESSOR_LEE,
          pos: [PART_04_END.leeXZ[0], 0, PART_04_END.leeXZ[1]],
          yaw: -0.4,
          mode: "survey",
          prop: "ledger",
          phase: f * 0.05,
          seed: 70,
        },
      ];
    }

    if (f < 1286) {
      return [
        {
          id: "agta_woman_1",
          world: "w5_agta",
          outfit: AGTA_FARMER,
          pos: [0.6, 0.48, -2.6],
          yaw: -0.4,
          mode: "work",
          crouch01: 0.25,
          prop: "hoe",
          phase: f * 0.14,
          swing: Math.sin(f * 0.14),
          seed: 81,
        },
        {
          id: "agta_woman_2",
          world: "w5_agta",
          outfit: AGTA_FARMER,
          pos: [3.2, 0.92, -7.2],
          yaw: -0.6,
          mode: "carry",
          prop: "yokeBuckets",
          phase: f * 0.13,
          swing: Math.sin(f * 0.13),
          seed: 82,
        },
        {
          id: "agta_man",
          world: "w5_agta",
          outfit: TRIBAL_HERO,
          pos: [-3.4, 0, 0.8],
          yaw: 0.5,
          mode: f >= 870 ? "despair" : "work",
          prop: f >= 870 ? "hoe" : "basket",
          phase: f * 0.08,
          seed: 83,
        },
      ];
    }

    const arch = evalPathXZ(ARCH_PATH, f);
    return [
      {
        id: "archaeologist",
        world: "w6_cave",
        outfit: ARCHAEOLOGIST,
        pos: [arch.x, 0, arch.z],
        yaw: 0.85,
        mode: "work",
        crouch01: arch.crouch01,
        prop: "brush",
        phase: f * 0.10,
        swing: Math.sin(f * 0.15) * 0.65,
        seed: 90,
      },
    ];
  },
  fxAt: (f) => f >= 900 && f < 1050 ? [{ kind: "sweat", world: "w5_agta", pos: [0.65, 1.95, -2.5], t01: ((f - 900) % 24) / 24 }] : [],
};
