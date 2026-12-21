/**
 * Part 04 (`03:14..04:26`, `2160f`): Continuous inside `w1_bedroom` from Part 03 ->
 * Open Door to Empty Apartment -> Solo Dinner -> Empty Pillow & Room Sounds -> TV Turns On! ->
 * `6f Whip` (`f=1058..1064`) -> Derrick, Gabriel & Hugenberg Social Surrogacy Exhibit (`w3_lab`).
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys, clamp01,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { PART_03_END } from "./part_03";
import { beatPulse, HERO_DAY, HERO_HOME, LAB_RESEARCHER, LAB_VOLUNTEER } from "../shared/cast";

export const PART_04_FRAMES = 2160;

const CAM_KEYS: CamKey[] = [
  // Continuous from PART_03_END (`w1_bedroom`, `f=0..1060`)
  [0,    PART_03_END.camPos, PART_03_END.camLook, PART_03_END.fov],
  [145,  [-2.65, 1.85,  2.25], [-4.45, 1.32,  0.45], 40], // tracks entry door opening + empty apartment scan
  [240,  [-1.15, 1.85,  1.65], [-2.85, 1.25, -0.45], 39], // solo dinner plate at table
  [360,  [-0.15, 1.75,  0.85], [ 2.05, 1.12, -2.55], 39], // pans to bed + EMPTY SECOND PILLOW!
  [540,  [-0.95, 1.92, -0.45], [-3.45, 1.48, -4.15], 40], // fridge & frosted window passing car sweep
  [735,  [-0.45, 1.82,  0.95], [ 1.65, 1.22, -1.65], 40], // switches TV back ON -> room lights up warmly!
  [1060, [ 0.25, 1.78,  0.45], [ 1.65, 1.22, -2.00], 39],
  // w3_lab (`f=1062..2159`): Social Surrogacy exhibit (Derrick & Hugenberg portraits + Shira Gabriel!)
  [1062, [ 0.85, 2.02, -1.45], [ 1.90, 2.04, -5.38], 37],
  [1310, [ 1.55, 2.02, -1.95], [ 1.90, 2.04, -5.38], 36], // clear framing on Derrick & Hugenberg framed plaque
  [1610, [-0.55, 1.92,  0.65], [-2.75, 1.25, -1.55], 39], // volunteer writing about favorite TV show at table
  [1920, [-1.45, 1.88,  1.15], [-2.45, 1.30, -1.75], 39],
  [2159, [-1.05, 1.90,  1.25], [-2.15, 1.32, -1.65], 39],
];

const DOF_KEYS: DofKey[] = [
  [0,    [-4.85, 1.25,  0.65], 0],
  [2159, [-2.15, 1.32, -1.65], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.08, 0.06, 0.86],
  [715,  0.08, 0.06, 0.86],
  [760,  0.22, 0.26, 0.52], // room feels warmer once TV turns on!
  [1060, 0.22, 0.26, 0.52],
  [1062, 0.84, 0.16, 0.00],
  [2159, 0.84, 0.16, 0.00],
];

const HERO_APT_PATH = [
  [0,   -5.15,  1.25], // outside apartment doorway
  [108, -5.15,  1.25],
  [185, -3.55,  0.75], // walks into empty foyer
  [230, -3.42, -0.45], // pauses at solo dining chair (3/4 view toward plate + camera!)
  [280,  0.35, -1.65],
  [330,  1.46, -2.02], // sits/lies beside empty pillow!
  [1060, 1.46, -2.02],
] as const;

const RESEARCHER_LAB_PATH = [
  [1062,  0.45, -3.25],
  [1290,  0.75, -3.45],
  [1580, -1.35, -2.35],
  [2159, -1.45, -2.25],
] as const;

export const PART_04_END = {
  world: "w3_lab" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 39,
};

export const PART_04_SPEC: PartSpec = {
  id: "part_04",
  totalFrames: PART_04_FRAMES,
  initialWorld: "w1_bedroom",
  whips: [
    { startFrame: 1058, durationFrames: 6, fromWorld: "w1_bedroom", toWorld: "w3_lab", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 1061
      ? {
          keyPos: [-3.2, 4.4, -4.8],
          keyColor: f >= 720 ? "#bcd6f8" : "#8caed8",
          keyIntensity: f >= 720 ? 0.92 : 0.64,
          hemiIntensity: f >= 720 ? 0.58 : 0.45,
          ambientLift: f >= 720 ? [0.27, 0.28, 0.34] : [0.24, 0.26, 0.34],
          envIntensity: f >= 720 ? 0.68 : 0.50,
        }
      : {
          keyPos: [-3.5, 6.2, 3.2],
          keyColor: "#fff1dc",
          keyIntensity: 0.92,
          hemiIntensity: 0.58,
          ambientLift: [0.24, 0.24, 0.24],
          envIntensity: 0.62,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 1061) {
      if (f < 110) return []; // waiting just outside door as camera frames empty apartment!
      const h = evalIntentPath(HERO_APT_PATH, f, 1.2);
      const scanEmpty = beatPulse(f, 150, 12, 36, 12);
      const glancePillow = beatPulse(f, 340, 14, 140, 18);
      const lookWindowCar = beatPulse(f, 475, 12, 48, 12);
      const lookUpStairs = beatPulse(f, 528, 10, 42, 12);
      const clickRemote = beatPulse(f, 705, 8, 34, 14);
      const tvOn = f >= 720;

      let lookAt: [number, number, number] = [2.0, 1.46, 2.49];
      if (scanEmpty > 0.3) lookAt = [0.0, 1.4, 0.0];
      else if (f >= 195 && f < 268) lookAt = [-2.8, 0.80, -0.34]; // solo dinner plate
      else if (glancePillow > 0.3) lookAt = [2.58, 0.72, -3.10]; // empty second pillow!
      else if (lookWindowCar > 0.3) lookAt = [-3.2, 2.0, -5.4];
      else if (lookUpStairs > 0.3) lookAt = [1.5, 4.2, -1.5]; // ceiling footsteps!

      let expr = "sad";
      if (f >= 340 && f < 710) expr = "despair";
      else if (tvOn && f < 900) expr = "relief";
      else if (tvOn) expr = "smile";

      return [{
        id: "hero_leo",
        world: "w1_bedroom",
        outfit: f < 275 ? HERO_DAY : HERO_HOME,
        pos: [h.x, 0.0, h.z],
        anchor: f >= 325 ? "bed" : "floor",
        yaw: (f >= 200 && f < 268) ? 1.35 : h.walking ? h.yaw : clickRemote > 0.25 ? 0.15 : glancePillow > 0.25 ? 0.75 : 0.2,
        lookAt,
        mode: (f >= 200 && f < 268) ? "rest" : h.walking ? "walk" : clickRemote > 0.25 ? "point" : f >= 325 ? "bedSit" : "stand",
        phase: h.phase,
        expr,
        talk: false,
        seed: 7,
      }];
    }

    // Social Surrogacy Gallery + Writing Experiment (`w3_lab`)
    const r = evalIntentPath(RESEARCHER_LAB_PATH, f, -0.3);
    const pointSurrogacy = beatPulse(f, 1085, 14, 190, 20);
    const writingStudy = f >= 1445 && f < 1740;
    return [
      {
        id: "researcher",
        world: "w3_lab",
        outfit: LAB_RESEARCHER,
        pos: [r.x, 0, r.z],
        yaw: r.walking ? r.yaw : f > 1440 ? -0.9 : 0.25,
        lookAt: pointSurrogacy > 0.25 ? [1.9, 2.04, -5.38] : [-2.8, 1.15, -1.6],
        mode: r.walking ? "walk" : pointSurrogacy > 0.25 ? "point" : "survey",
        prop: "ledger",
        phase: r.phase,
        expr: "smile",
        talk: false,
        seed: 31,
      },
      {
        id: "lab_volunteer",
        world: "w3_lab",
        outfit: LAB_VOLUNTEER,
        pos: [-2.85, 0, -2.15],
        yaw: 0.2,
        lookAt: [-2.8, 0.88, -1.6],
        mode: writingStudy ? "work" : "rest",
        prop: "ledger",
        expr: writingStudy || f >= 1700 ? "smile_closed" : "neutral",
        swing: writingStudy ? Math.sin(f * 0.18) * 0.35 : 0,
        talk: false,
        seed: 32,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    if (f >= 740 && f < 825) {
      return [{ kind: "sparkle", world: "w1_bedroom", pos: [1.52, 1.85, -1.9], t01: clamp01((f - 740) / 85), scale: 0.88 }];
    }
    return [];
  },
};
