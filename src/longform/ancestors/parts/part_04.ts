/**
 * Part 04 (`02:48..03:45`, 1715f) — Tribal Relationships & Richard Lee's Ju'hoansi Discovery.
 *   - f=0..808: `w2_camp` (continuous handoff from `PART_03_END`, warm outer circular orbit around laughing camp)
 *   - f=809..815: 6f WHIP PAN (`w2_camp -> w4_study`) at silent gap before Richard Lee intro
 *   - f=815..1714: `w4_study` (continuous glide from Lee's porch desk down to sunny Ju'hoansi camp & 12-19h chart!)
 */
import {
  TRIBAL_HERO, TRIBAL_GATHERER, TRIBAL_ELDER, TRIBAL_KID, PROFESSOR_LEE,
} from "../shared/toon";
import {
  PartSpec, CamKey, DofKey, MoodKey, PathKey,
  evalCamKeys, evalDofKeys, evalMoodKeys, evalPathXZ,
} from "../shared/types";
import { PART_03_END } from "./part_03";

export const PART_04_FRAMES = 1715;

const CAM_KEYS: CamKey[] = [
  // Exact match to PART_03_END (`0` seam POP!)
  [0,    PART_03_END.camPos, PART_03_END.camLook, 40],
  [360,  [ 1.85, 1.92,  3.60], [ 0.05, 1.28,  0.10], 40], // outer circular orbit (dist >= 4.5m!) around smiling group
  [808,  [ 2.95, 1.98,  1.65], [ 0.00, 1.25,  0.10], 40],
  // World 4 Study (`w4_study`) after whip at f=809..815
  [816,  [-2.65, 2.25,  7.55], [-0.65, 1.65,  5.05], 39], // Richard Lee at overlook desk + stopwatch
  [1015, [-1.55, 2.30,  5.80], [-0.25, 1.45, -6.50], 40], // sweeps past porch out over Ju'hoansi clearing!
  [1290, [ 0.95, 2.15, -3.40], [ 2.60, 1.85, -9.20], 40], // reveals "12-19 HRS / WEEK" monolith cleanly!
  [1535, [-1.15, 2.00, -4.60], [-0.45, 1.30,-10.80], 40], // shifts smoothly onto daily camp tasks cue
  [1714, [-1.65, 1.98, -5.20], [-0.55, 1.32,-11.20], 40],
];

const LEE_PATH: PathKey[] = [
  [815, -0.85, 4.10, 0.00], // seated/standing behind field desk
  [990, -0.60, 3.65, 0.00],
  [1180,-0.45, 2.85, 0.00],
  [1450, 1.45, -7.20, 0.00], // walks down overlook steps toward chart board!
  [1714, 1.55, -7.30, 0.00],
];

const DOF_KEYS: DofKey[] = [
  [0,    [-0.20, 1.25,  0.20],  8],
  [550,  [ 0.15, 1.25,  0.10],  8],
  [818,  [-0.80, 1.65,  4.80], 10],
  [1295, [ 3.80, 1.95, -9.20],  8],
  [1714, [-0.55, 1.32,-11.20],  8],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.00, 0.72, 0.28], // continuous from PART_03_END warm firelight
  [808,  0.10, 0.68, 0.22],
  [818,  0.90, 0.10, 0.00], // crisp sunny field study day!
  [1714, 0.92, 0.08, 0.00],
];

export const PART_04_END = {
  world: "w4_study" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  leeXZ: [1.55, -7.30] as [number, number],
};

export const PART_04_SPEC: PartSpec = {
  id: "part_04",
  totalFrames: PART_04_FRAMES,
  initialWorld: "w2_camp",
  whips: [{ startFrame: 809, durationFrames: 6, fromWorld: "w2_camp", toWorld: "w4_study", dir: "right", strength: 0.16 }],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  actorsAt: (f) => {
    if (f < 812) {
      const talking = f >= 380 && f < 695;
      return [
        {
          id: "hero",
          world: "w2_camp",
          outfit: TRIBAL_HERO,
          pos: [PART_03_END.heroXZ[0], 0, PART_03_END.heroXZ[1]],
          yaw: 0.75,
          mode: talking ? "point" : "rest",
          crouch01: PART_03_END.crouch01,
          expr: talking ? "smile" : undefined,
          talk: talking,
          phase: f * 0.07,
          seed: 10,
        },
        {
          id: "camp_sharer",
          world: "w2_camp",
          outfit: TRIBAL_GATHERER,
          pos: [-0.25, 0, 0.75],
          yaw: -0.9,
          mode: talking ? "laugh" : "rest",
          crouch01: 0.45,
          expr: "smile",
          talk: true,
          phase: f * 0.09,
          seed: 33,
        },
        {
          id: "camp_elder",
          world: "w2_camp",
          outfit: TRIBAL_ELDER,
          pos: [1.5, 0, -0.9],
          yaw: -0.75,
          mode: "rest",
          crouch01: 0.45,
          expr: "smile",
          phase: f * 0.06,
          seed: 22,
        },
      ];
    }

    const lee = evalPathXZ(LEE_PATH, f);
    const leeY = lee.z > 2.2 ? 0.56 : 0.0;
    return [
      {
        id: "prof_lee",
        world: "w4_study",
        outfit: PROFESSOR_LEE,
        pos: [lee.x, leeY, lee.z],
        yaw: lee.walking ? lee.yaw : f >= 1270 ? -0.45 : Math.PI,
        mode: lee.walking ? "walk" : f >= 1270 ? "point" : "survey",
        prop: "ledger",
        phase: f * 0.12,
        talk: f >= 910 && f < 1460,
        seed: 70,
      },
      {
        id: "ju_woman",
        world: "w4_study",
        outfit: TRIBAL_GATHERER,
        pos: [-2.2, 0, -10.8],
        yaw: 0.5,
        mode: "rest",
        crouch01: 0.35,
        prop: "basket",
        expr: "smile",
        phase: f * 0.08,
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
        phase: f * 0.07,
        seed: 72,
      },
      {
        id: "ju_kid",
        world: "w4_study",
        outfit: TRIBAL_KID,
        pos: [-1.1 + Math.sin(f * 0.08) * 1.1, 0, -13.8],
        yaw: Math.cos(f * 0.08) >= 0 ? 1.5 : -1.5,
        mode: "walk",
        phase: f * 0.22,
        scale: 0.78,
        seed: 73,
      },
    ];
  },
  fxAt: (f) => f >= 1295 && f < 1380 ? [{ kind: "sparkle", world: "w4_study", pos: [3.8, 2.7, -8.8], t01: ((f - 1295) % 24) / 24, scale: 1.1 }] : [],
};
