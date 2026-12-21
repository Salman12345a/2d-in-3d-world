/**
 * Part 05 (`04:26..05:15`, `1461f`): `6f Whip` (`w3_lab -> w1_bedroom`) ->
 * Hero Sleeping Under Active TV Screen Light & Sound -> `6f Whip` (`f=686..692`) ->
 * Northwestern University Moderate-Light Sleep Study Exhibit & Live HR Monitor (`w3_lab`).
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys, clamp01,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { PART_04_END } from "./part_04";
import { beatPulse, HERO_HOME, LAB_RESEARCHER, LAB_VOLUNTEER } from "../shared/cast";

export const PART_05_FRAMES = 1461;

const CAM_KEYS: CamKey[] = [
  // Incoming 6f whip (`f=0..6`) from w3_lab -> w1_bedroom
  [0,    PART_04_END.camPos, PART_04_END.camLook, PART_04_END.fov],
  [5,    [-0.85, 1.85,  1.05], [ 1.65, 1.22, -1.95], 40],
  [310,  [ 0.35, 1.72,  0.15], [ 1.55, 1.25, -2.02], 38], // blue TV light clearly bathes sleeping hero's face
  [688,  [ 1.15, 1.78,  0.65], [ 1.75, 1.32,  1.25], 39], // pans between glowing TV and closed eyes!
  // w3_lab (`f=690..1460`): Northwestern Dr. Phyllis Zee exhibit -> live sleep HR & insulin monitor!
  [690,  [ 4.95, 2.02, -1.45], [ 6.00, 2.04, -5.18], 37],
  [825,  [ 5.55, 2.02, -1.95], [ 6.00, 2.04, -5.18], 36], // clear close view of Northwestern / Dr. Zee plaque!
  [1050, [ 2.65, 2.02,  2.45], [ 5.55, 1.28, -0.35], 39], // test bed ceiling light brightens + monitor spikes 78 BPM!
  [1290, [ 2.15, 1.98,  2.25], [ 5.45, 1.32, -0.45], 39],
  [1460, [ 2.35, 1.96,  2.35], [ 5.45, 1.32, -0.45], 39],
];

const DOF_KEYS: DofKey[] = [
  [0,    [1.65, 1.22, -1.95], 0],
  [1460, [5.45, 1.32, -0.45], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.22, 0.26, 0.52], // glowing TV screen over sleeping hero
  [688,  0.22, 0.26, 0.52],
  [690,  0.84, 0.16, 0.00], // clinical lab lighting
  [1460, 0.84, 0.16, 0.00],
];

const RESEARCHER_NU_PATH = [
  [690,  4.45, -3.15],
  [820,  4.55, -3.25],
  [975,  3.95, -1.15],
  [1460, 3.95, -0.95],
] as const;

export const PART_05_END = {
  world: "w3_lab" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 39,
  researcherPos: [3.95, 0.0, -0.95] as [number, number, number],
};

export const PART_05_SPEC: PartSpec = {
  id: "part_05",
  totalFrames: PART_05_FRAMES,
  initialWorld: "w3_lab",
  whips: [
    { startFrame: 0, durationFrames: 6, fromWorld: "w3_lab", toWorld: "w1_bedroom", dir: "left", strength: 0.16 },
    { startFrame: 686, durationFrames: 6, fromWorld: "w1_bedroom", toWorld: "w3_lab", dir: "left", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 689
      ? {
          keyPos: [2.0, 2.2, 2.2],
          keyColor: "#b8d6ff",
          keyIntensity: 0.96,
          hemiIntensity: 0.58,
          ambientLift: [0.27, 0.28, 0.35],
          envIntensity: 0.70,
        }
      : {
          keyPos: [4.2, 5.8, 3.0],
          keyColor: f >= 815 ? "#fff4dc" : "#dce8f8",
          keyIntensity: f >= 815 ? 0.96 : 0.76,
          hemiIntensity: f >= 815 ? 0.62 : 0.52,
          ambientLift: [0.24, 0.24, 0.24],
          envIntensity: 0.64,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 689) {
      return [{
        id: "hero_leo",
        world: "w1_bedroom",
        outfit: HERO_HOME,
        pos: [1.46, 0, -2.02],
        anchor: "bed",
        lookAt: [2.0, 1.46, 2.49],
        mode: "sleep",
        expr: "sleep",
        blink: true,
        talk: false,
        seed: 7,
      }];
    }

    const r = evalIntentPath(RESEARCHER_NU_PATH, f, -0.4);
    const pointExhibit = beatPulse(f, 700, 12, 130, 18);
    const modLightOn = f >= 815;
    const hrStress = beatPulse(f, 920, 16, 260, 24);
    return [
      {
        id: "researcher",
        world: "w3_lab",
        outfit: LAB_RESEARCHER,
        pos: [r.x, 0, r.z],
        yaw: r.walking ? r.yaw : f > 890 ? 1.25 : 0.45,
        lookAt: pointExhibit > 0.25 ? [6.0, 2.04, -5.18] : [4.65, 1.48, -1.19],
        mode: r.walking ? "walk" : pointExhibit > 0.25 ? "point" : "survey",
        prop: "ledger",
        phase: r.phase,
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
        lookAt: [6.2, 3.6, 0.0],
        mode: modLightOn ? "bedSit" : "sleep",
        expr: modLightOn ? (hrStress > 0.3 ? "strain" : "nervous") : "sleep",
        blink: !modLightOn,
        sweat: hrStress * 0.65,
        talk: false,
        seed: 32,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    if (f >= 940 && f < 1030) {
      return [{ kind: "sweat", world: "w3_lab", pos: [5.95, 1.92, 0.0], t01: clamp01((f - 940) / 90), scale: 0.85 }];
    }
    return [];
  },
};
