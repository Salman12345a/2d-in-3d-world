/**
 * Part 02 (`01:01..02:18`, `2313f`): Office Phone/Error Mistake (`w2_daycity`, continuous from Part 01!)
 * -> `6f Whip` (`f=328..334`) -> Dr. Peggy Zoccola Rumination Exhibit & Lab (`w3_lab`)
 * -> `6f Whip` (`f=1300..1306`) -> Predictable Comfort Sitcom Set (`w4_tvstage`).
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys, clamp01,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { PART_01_END } from "./part_01";
import {
  beatPulse, COWORKER_A, COWORKER_B, HERO_DAY, HERO_HOME, LAB_RESEARCHER, LAB_VOLUNTEER,
  recoilEnvelope, SITCOM_FRIEND, SITCOM_HOST,
} from "../shared/cast";

export const PART_02_FRAMES = 2313;

const CAM_KEYS: CamKey[] = [
  // Continuous from PART_01_END (`w2_daycity`, `f=0..330`)
  [0,    PART_01_END.camPos, PART_01_END.camLook, PART_01_END.fov],
  [90,   [ 0.85, 1.92,  0.45], [ 1.65, 1.25,  2.40], 39], // pans onto unread phone & desk laptop!
  [210,  [ 2.95, 1.88,  0.25], [ 1.85, 1.32,  2.35], 39],
  [330,  [ 3.10, 1.92,  0.35], [ 1.75, 1.30,  2.25], 39],
  // w3_lab (`f=332..1302`): smooth glide onto Dr. Peggy Zoccola real-portrait exhibit -> test bed volunteer
  [332,  [-4.45, 2.02, -1.35], [-6.15, 1.95, -5.20], 38],
  [575,  [-5.10, 2.04, -2.05], [-6.20, 2.02, -5.25], 36], // tight read on Dr. Peggy Zoccola plaque!
  [840,  [-1.85, 2.08, -0.85], [-4.85, 1.68, -3.85], 40],
  [1090, [ 2.85, 2.15,  3.15], [ 5.85, 1.25, -0.25], 40], // volunteer unable to settle on lab bed
  [1302, [ 3.15, 2.10,  2.95], [ 5.85, 1.25, -0.25], 40],
  // w4_tvstage (`f=1304..2312`): Cozy familiar Sitcom living room (`SAME OLD COMEDY`)
  [1304, [ 1.45, 1.98,  2.85], [-1.95, 1.38, -1.75], 40],
  [1620, [-0.15, 1.78,  2.25], [-2.15, 1.35, -1.95], 39],
  [1960, [-3.35, 1.78,  2.15], [-2.05, 1.38, -1.95], 39],
  [2312, [-2.45, 1.86,  2.65], [-2.15, 1.42, -2.15], 39],
];

const DOF_KEYS: DofKey[] = [
  [0,    [-2.35, 1.35, 2.40], 0],
  [2312, [-2.15, 1.42, -2.15], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.92, 0.08, 0.00],
  [330,  0.90, 0.10, 0.00],
  [332,  0.84, 0.16, 0.00],
  [1302, 0.84, 0.16, 0.00],
  [1304, 0.42, 0.58, 0.00], // warm cozy nostalgic golden sitcom interior
  [2312, 0.42, 0.58, 0.00],
];

const HERO_OFFICE_PATH = [
  [0,   PART_01_END.heroPos[0], PART_01_END.heroPos[2]],
  [75,  1.25, 1.95], // walks smoothly to desk phone
  [140, 1.85, 1.95], // leans to laptop error
  [330, 1.75, 1.85],
] as const;

const RESEARCHER_LAB_PATH = [
  [332, -4.65, -3.35],
  [575, -5.05, -3.55],
  [820, -4.35, -3.20],
  [1090, 4.15, -0.45],
  [1302, 4.25, -0.45],
] as const;

export const PART_02_END = {
  world: "w4_tvstage" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 39,
};

export const PART_02_SPEC: PartSpec = {
  id: "part_02",
  totalFrames: PART_02_FRAMES,
  initialWorld: "w2_daycity",
  whips: [
    { startFrame: 328, durationFrames: 6, fromWorld: "w2_daycity", toWorld: "w3_lab", dir: "left", strength: 0.16 },
    { startFrame: 1300, durationFrames: 6, fromWorld: "w3_lab", toWorld: "w4_tvstage", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 331
      ? { keyPos: [4.5, 8.2, -3.5], keyColor: "#ffe8c6", keyIntensity: 1.45, hemiIntensity: 0.78, ambientLift: [0.28, 0.28, 0.26], envIntensity: 0.85 }
      : f < 1303
        ? { keyPos: [-3.5, 6.2, 3.2], keyColor: "#fff1dc", keyIntensity: 0.92, hemiIntensity: 0.58, ambientLift: [0.24, 0.24, 0.24], envIntensity: 0.62 }
        : { keyPos: [-1.5, 5.5, 3.5], keyColor: "#ffe4af", keyIntensity: 0.96, hemiIntensity: 0.62, ambientLift: [0.26, 0.24, 0.22], envIntensity: 0.68 },
  actorsAt: (f): ActorFrame[] => {
    if (f < 331) {
      const h = evalIntentPath(HERO_OFFICE_PATH, f, 1.4);
      const seePhone = beatPulse(f, 22, 10, 40, 12);
      const laptopShock = recoilEnvelope(f, 82, 36);
      const exhausted = f >= 195;
      return [
        {
          id: "hero_leo",
          world: "w2_daycity",
          outfit: HERO_DAY,
          pos: [h.x, 0.14, h.z],
          yaw: h.walking ? h.yaw : f < 18 ? -0.92 : 0.2,
          lookAt: f < 18 ? [-2.75, 1.55, 2.55] : seePhone > 0.3 ? [1.32, 0.95, 2.42] : [2.1, 1.12, 2.81],
          mode: h.walking ? "walk" : f < 18 ? "stand" : laptopShock > 0.25 ? "shock" : exhausted ? "despair" : "stand",
          phase: h.phase,
          expr: f < 18 ? "nervous" : laptopShock > 0.25 ? "gasp" : exhausted ? "pained" : "sad",
          tilt: laptopShock * -11 + (exhausted ? 8 : 0),
          squash: Math.max(0, laptopShock) * 0.11,
          sweat: f >= 78 && f < 190 ? 0.75 : 0,
          talk: false,
          seed: 7,
        },
        {
          id: "coworker_a",
          world: "w2_daycity",
          outfit: COWORKER_A,
          pos: [-3.25, 0.14, 2.55],
          lookAt: [h.x, 1.5, h.z],
          mode: "stand",
          expr: "neutral",
          talk: false,
          seed: 21,
        },
        ...(f < 85 ? [{
          id: "coworker_b",
          world: "w2_daycity" as const,
          outfit: COWORKER_B,
          pos: [-2.75, 0.14, 3.35] as [number, number, number],
          lookAt: [-1.75, 1.55, 2.35] as [number, number, number],
          mode: "stand" as const,
          expr: "curious",
          talk: false,
          seed: 22,
        }] : []),
      ];
    }

    if (f < 1303) {
      const r = evalIntentPath(RESEARCHER_LAB_PATH, f, -0.4);
      const pointZoccola = beatPulse(f, 575, 14, 130, 20);
      const pointVolunteer = beatPulse(f, 1095, 14, 130, 20);
      const ruminationWorry = beatPulse(f, 895, 18, 220, 20);
      return [
        {
          id: "researcher",
          world: "w3_lab",
          outfit: LAB_RESEARCHER,
          pos: [r.x, 0.0, r.z],
          yaw: r.walking ? r.yaw : f > 980 ? 1.35 : -0.55,
          lookAt: pointZoccola > 0.25 ? [-6.2, 2.04, -5.25] : f > 980 ? [6.2, 1.1, 0.0] : [-6.2, 2.04, -5.25],
          mode: r.walking ? "walk" : (pointZoccola > 0.25 || pointVolunteer > 0.25) ? "point" : "survey",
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
          lookAt: [4.2, 2.4, -0.45], // staring awake up into dark room
          mode: "bedSit",
          expr: ruminationWorry > 0.3 ? "nervous" : "pained",
          headTilt: ruminationWorry > 0.3 ? -5 : 0,
          sweat: ruminationWorry * 0.55,
          talk: false,
          seed: 32,
        },
      ];
    }

    // Cozy Sitcom Stage (`w4_tvstage`, `f >= 1304`) — characters physically perform repeatable comedy beats!
    const jokeBeat1 = beatPulse(f, 1680, 12, 85, 18);
    const jokeBeat2 = beatPulse(f, 1915, 12, 95, 18);
    const punchline = beatPulse(f, 2020, 10, 65, 18);
    return [
      {
        id: "hero_leo",
        world: "w4_tvstage",
        outfit: HERO_HOME,
        pos: [0.35, 0.0, 0.85],
        anchor: "floor",
        lookAt: [-2.1, 1.45, -1.9],
        mode: "stand",
        expr: f > 1650 ? "smile_closed" : "relief",
        talk: false,
        seed: 7,
      },
      {
        id: "sitcom_host",
        world: "w4_tvstage",
        outfit: SITCOM_HOST,
        pos: [-2.85, 0.0, -2.52],
        anchor: "sofa",
        lookAt: [-1.55, 1.35, -2.52],
        mode: "sofaSit",
        prop: "mug",
        expr: punchline > 0.3 ? "laugh" : "grin",
        talk: f < 2240,
        swing: punchline > 0.3 ? Math.sin(f * 0.25) * 0.65 : 0.2,
        seed: 41,
      },
      {
        id: "sitcom_friend",
        world: "w4_tvstage",
        outfit: SITCOM_FRIEND,
        pos: [-1.55, 0.0, -2.52],
        anchor: "sofa",
        lookAt: [-2.85, 1.35, -2.52],
        mode: "sofaSit",
        expr: (jokeBeat2 > 0.3 || punchline > 0.3) ? "laugh" : "happy",
        talk: f >= 1450 && f < 2180,
        tilt: punchline * -8,
        seed: 42,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 82 && f < 130) {
      out.push({ kind: "sweat", world: "w2_daycity", pos: [1.88, 1.92, 1.95], t01: clamp01((f - 82) / 48), scale: 0.8 });
    }
    if (f >= 2020 && f < 2085) {
      out.push({ kind: "sparkle", world: "w4_tvstage", pos: [-3.45, 2.05, -1.6], t01: clamp01((f - 2020) / 65), scale: 0.72 });
    }
    return out;
  },
};
