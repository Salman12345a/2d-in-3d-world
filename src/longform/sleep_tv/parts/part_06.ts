/**
 * Part 06 (`05:15..06:31`, `2278f`): Continuous inside `w3_lab` from Part 05 ->
 * Sound-disturbance test (`f=140..310`) -> `6f Whip` (`f=490..496`) ->
 * Bedroom Final Routine (`w1_bedroom`): TV Off, Warm Bedside Audio Timer & Peaceful Sleep!
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys, clamp01,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { PART_05_END } from "./part_05";
import { beatPulse, HERO_HOME, LAB_RESEARCHER, LAB_VOLUNTEER, recoilEnvelope } from "../shared/cast";

export const PART_06_FRAMES = 2278;

const CAM_KEYS: CamKey[] = [
  // Continuous from PART_05_END (`w3_lab`, `f=0..492`)
  [0,    PART_05_END.camPos, PART_05_END.camLook, PART_05_END.fov],
  [210,  [ 3.15, 1.96,  2.45], [ 5.75, 1.25, -0.25], 38],
  [492,  [ 3.45, 2.00,  2.35], [ 5.75, 1.25, -0.25], 38],
  // w1_bedroom (`f=494..2277`): thoughtful decision -> switches TV OFF (`1300`) & amber audio speaker ON (`1340`) -> peaceful rest!
  [494,  [-1.25, 1.85,  1.25], [ 1.15, 1.18, -1.65], 40],
  [790,  [-0.55, 1.78,  0.65], [ 0.75, 1.12, -2.55], 39], // Hero walks toward nightstand audio speaker
  [1230, [-0.15, 1.72,  0.35], [ 1.35, 1.16, -2.15], 39], // sets sleep timer & clicks TV off (`f=1300`)
  [1580, [ 0.25, 1.68, -0.25], [ 1.45, 1.18, -2.15], 38], // warm serene amber glow fades gently (`f=1410..1680`)
  [1940, [-1.15, 1.85,  0.95], [ 1.35, 1.15, -1.85], 40], // serene quiet apartment pull-back
  [2277, [-1.95, 1.95,  1.65], [ 1.25, 1.12, -1.65], 41],
];

const DOF_KEYS: DofKey[] = [
  [0,    [5.45, 1.32, -0.45], 0],
  [2277, [1.25, 1.12, -1.65], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.84, 0.16, 0.00],
  [492,  0.84, 0.16, 0.00],
  [494,  0.20, 0.25, 0.55],
  [1280, 0.20, 0.25, 0.55],
  [1360, 0.10, 0.14, 0.76], // TV goes dark; quiet peaceful warm nightfall
  [2277, 0.08, 0.10, 0.82],
];

const HERO_NIGHT_PATH = [
  [494,  0.85, -0.85],
  [710,  0.48, -2.15], // walks purposefully to nightstand audio speaker
  [1040, 0.85, -1.95], // sits down on bed edge
  [1220, 1.46, -2.02], // settles cleanly onto left pillow
  [2277, 1.46, -2.02],
] as const;

export const PART_06_SPEC: PartSpec = {
  id: "part_06",
  totalFrames: PART_06_FRAMES,
  initialWorld: "w3_lab",
  whips: [
    { startFrame: 490, durationFrames: 6, fromWorld: "w3_lab", toWorld: "w1_bedroom", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 493
      ? { keyPos: [4.2, 5.8, 3.0], keyColor: "#fff4dc", keyIntensity: 0.96, hemiIntensity: 0.60, ambientLift: [0.24, 0.24, 0.24], envIntensity: 0.64 }
      : {
          keyPos: [-3.2, 4.4, -4.8],
          keyColor: f >= 1315 ? "#9ab8e4" : "#b8d2f4",
          keyIntensity: f >= 1315 ? 0.68 : 0.92,
          hemiIntensity: f >= 1315 ? 0.48 : 0.58,
          ambientLift: f >= 1315 ? [0.24, 0.26, 0.34] : [0.27, 0.28, 0.34],
          envIntensity: f >= 1315 ? 0.54 : 0.68,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 493) {
      const soundStartle = recoilEnvelope(f, 155, 36);
      return [
        {
          id: "researcher",
          world: "w3_lab",
          outfit: LAB_RESEARCHER,
          pos: PART_05_END.researcherPos,
          lookAt: [4.65, 1.48, -1.19],
          mode: f >= 130 && f < 360 ? "point" : "survey",
          prop: "ledger",
          expr: "determined",
          talk: false,
          seed: 31,
        },
        {
          id: "lab_volunteer",
          world: "w3_lab",
          outfit: LAB_VOLUNTEER,
          pos: [5.95, 0, 0.0],
          anchor: "labBed",
          yaw: -0.95,
          lookAt: [4.65, 1.48, -1.19],
          mode: "bedSit",
          expr: soundStartle > 0.25 ? "nervous" : "pained",
          tilt: soundStartle * -9,
          talk: false,
          seed: 32,
        },
      ];
    }

    // Peaceful bedtime wind-down (`w1_bedroom`, `f >= 494`)
    const h = evalIntentPath(HERO_NIGHT_PATH, f, -0.5);
    const touchSpeaker = beatPulse(f, 680, 14, 90, 18);
    const clickTvOff = beatPulse(f, 1275, 10, 40, 14);
    const asleepFinal = f >= 1460;
    const onBed = f >= 1040;

    let lookAt: [number, number, number] = [0.44, 0.81, -2.96];
    if (clickTvOff > 0.25) lookAt = [2.0, 1.46, 2.49]; // clicks TV OFF!
    else if (f >= 1340 && f < 1455) lookAt = [0.44, 0.86, -2.92]; // listens calmly to amber audio speaker

    return [{
      id: "hero_leo",
      world: "w1_bedroom",
      outfit: HERO_HOME,
      pos: [h.x, 0.0, h.z],
      anchor: onBed ? "bed" : "floor",
      yaw: h.walking ? h.yaw : clickTvOff > 0.25 ? 0.15 : touchSpeaker > 0.25 ? -0.95 : -0.35,
      lookAt,
      mode: h.walking ? "walk" : (touchSpeaker > 0.25 || clickTvOff > 0.25) ? "point" : asleepFinal ? "sleep" : onBed ? "bedSit" : "stand",
      phase: h.phase,
      expr: asleepFinal ? "sleep" : f >= 1315 ? "calm" : "smile",
      blink: asleepFinal ? true : undefined,
      talk: false,
      seed: 7,
    }];
  },
  fxAt: (f): FxFrame[] => {
    if (f >= 1365 && f < 1465) {
      return [{ kind: "sparkle", world: "w1_bedroom", pos: [0.44, 1.15, -2.9], t01: clamp01((f - 1365) / 100), scale: 0.72 }];
    }
    return [];
  },
};
