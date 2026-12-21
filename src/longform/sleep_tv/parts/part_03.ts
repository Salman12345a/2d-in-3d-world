/**
 * Part 03 (`02:18..03:14`, `1698f`): `6f Whip` (`w4_tvstage -> w3_lab`) ->
 * Dr. Allison Harvey & Suzanna Payne Imagery Exhibit -> `6f Whip` (`f=783..789`) ->
 * Tense Thriller Doorway vs Comfort Sitcom (`w4_tvstage`) -> `6f Whip` (`f=1432..1438`) -> Lonely Room (`w1_bedroom`).
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys, clamp01,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import {
  beatPulse, HERO_HOME, LAB_RESEARCHER, LAB_VOLUNTEER,
  recoilEnvelope, SITCOM_FRIEND, SITCOM_HOST, THRILLER_FIGURE,
} from "../shared/cast";

export const PART_03_FRAMES = 1698;

const CAM_KEYS: CamKey[] = [
  // Incoming 6f whip from w4_tvstage -> w3_lab (`f=0..6`)
  [0,    [-2.45, 1.86,  2.65], [-2.15, 1.42, -2.15], 39],
  [5,    [-1.10, 2.02, -1.65], [-2.20, 2.04, -5.38], 37],
  [210,  [-1.75, 2.02, -1.95], [-2.20, 2.04, -5.38], 36], // tight framing on Dr. Allison Harvey exhibit!
  [490,  [ 2.15, 2.08,  2.25], [ 5.85, 1.25, -0.25], 40],
  [785,  [ 3.05, 2.05,  2.55], [ 5.85, 1.25, -0.25], 40],
  // w4_tvstage Wing B Thriller Corridor (`f=786..1434`) -> pan left to cozy Wing A (`1130..1434`)
  [786,  [ 8.20, 1.85,  3.25], [ 9.00, 1.55, -2.80], 41],
  [975,  [ 8.45, 1.82,  2.05], [ 9.00, 1.58, -3.55], 39], // tracks open mysterious door!
  [1120, [ 6.15, 1.92,  2.85], [ 8.25, 1.50, -1.80], 40],
  [1290, [ 0.25, 1.85,  2.65], [-2.15, 1.38, -1.95], 39], // sweeps back to predictable comedy sofa
  [1434, [-0.65, 1.85,  2.55], [-2.15, 1.38, -1.95], 39],
  // w1_bedroom (`f=1435..1697`): slow moody reveal of empty lonely apartment room & closed entry door
  [1435, [-1.45, 1.88,  1.95], [-2.45, 1.15, -1.85], 40],
  [1697, [-2.25, 1.82,  1.65], [-4.85, 1.25,  0.65], 40],
];

const DOF_KEYS: DofKey[] = [
  [0,    [-2.20, 2.04, -5.38], 0],
  [1697, [-4.85, 1.25,  0.65], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.84, 0.16, 0.00],
  [785,  0.84, 0.16, 0.00],
  [786,  0.08, 0.08, 0.84], // tense thriller dusk
  [1160, 0.42, 0.58, 0.00], // bright comedy stage relief
  [1434, 0.42, 0.58, 0.00],
  [1435, 0.08, 0.06, 0.86], // lonely quiet apartment room
  [1697, 0.08, 0.06, 0.86],
];

const LAB_R_PATH = [
  [5,   -0.95, -3.35],
  [215, -1.35, -3.55],
  [510,  4.05, -0.45],
  [785,  4.15, -0.45],
] as const;

const THRILLER_VANISH_PATH = [
  [786,  9.00, -1.65],
  [855,  9.00, -1.65], // turns and starts walking toward back door
  [908,  9.35, -4.15], // disappears right through/past doorway on "Someone disappears"
  [1120, 9.35, -4.15],
] as const;

export const PART_03_END = {
  world: "w1_bedroom" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 40,
};

export const PART_03_SPEC: PartSpec = {
  id: "part_03",
  totalFrames: PART_03_FRAMES,
  initialWorld: "w4_tvstage",
  whips: [
    { startFrame: 0, durationFrames: 6, fromWorld: "w4_tvstage", toWorld: "w3_lab", dir: "left", strength: 0.16 },
    { startFrame: 783, durationFrames: 6, fromWorld: "w3_lab", toWorld: "w4_tvstage", dir: "right", strength: 0.16 },
    { startFrame: 1432, durationFrames: 6, fromWorld: "w4_tvstage", toWorld: "w1_bedroom", dir: "left", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 786
      ? { keyPos: [-3.5, 6.2, 3.2], keyColor: "#fff1dc", keyIntensity: 0.92, hemiIntensity: 0.58, ambientLift: [0.24, 0.24, 0.24], envIntensity: 0.62 }
      : f < 1435
        ? {
            keyPos: f < 1150 ? [9.0, 5.2, 3.2] : [-1.5, 5.5, 3.5],
            keyColor: f < 1150 ? "#a4bcf0" : "#ffe4af",
            keyIntensity: f < 1150 ? 0.72 : 0.96,
            hemiIntensity: f < 1150 ? 0.45 : 0.62,
            ambientLift: f < 1150 ? [0.22, 0.25, 0.34] : [0.26, 0.24, 0.22],
            envIntensity: f < 1150 ? 0.55 : 0.68,
          }
        : {
            keyPos: [-3.2, 4.4, -4.8],
            keyColor: "#8caed8",
            keyIntensity: 0.65,
            hemiIntensity: 0.46,
            ambientLift: [0.24, 0.26, 0.34],
            envIntensity: 0.52,
          },
  actorsAt: (f): ActorFrame[] => {
    if (f < 786) {
      const r = evalIntentPath(LAB_R_PATH, f, -0.3);
      const pointHarvey = beatPulse(f, 30, 12, 160, 20);
      const relaxing = f >= 330;
      return [
        {
          id: "researcher",
          world: "w3_lab",
          outfit: LAB_RESEARCHER,
          pos: [r.x, 0, r.z],
          yaw: r.walking ? r.yaw : f > 480 ? 1.3 : -0.45,
          lookAt: pointHarvey > 0.25 ? [-2.2, 2.04, -5.38] : [6.2, 0.85, 0.0],
          mode: r.walking ? "walk" : pointHarvey > 0.25 ? "point" : "survey",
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
          pos: [5.95, 0, 0.0],
          anchor: "labBed",
          yaw: -0.95,
          lookAt: [4.2, 1.8, -0.4],
          mode: f >= 440 ? "sleep" : "bedSit",
          expr: relaxing ? (f >= 440 ? "sleep" : "smile_closed") : "neutral",
          blink: f >= 440 ? true : undefined,
          talk: false,
          seed: 32,
        },
      ];
    }

    if (f < 1435) {
      const tf = evalIntentPath(THRILLER_VANISH_PATH, f, 0.2);
      const wideShock = recoilEnvelope(f, 990, 40);
      const out: ActorFrame[] = [];
      if (f < 915) {
        out.push({
          id: "thriller_figure",
          world: "w4_tvstage",
          outfit: THRILLER_FIGURE,
          pos: [tf.x, 0, tf.z],
          yaw: tf.walking ? tf.yaw : 0.2,
          mode: tf.walking ? "walk" : "stand",
          phase: tf.phase,
          expr: "stern",
          talk: false,
          seed: 51,
        });
      }
      out.push(
        {
          id: "hero_leo",
          world: "w4_tvstage",
          outfit: HERO_HOME,
          pos: [7.15, 0, 1.35],
          lookAt: [9.0, 1.4, -3.7],
          mode: wideShock > 0.25 ? "shock" : f < 1140 ? "crouch" : "rest",
          expr: wideShock > 0.25 ? "gasp" : f < 1140 ? "nervous" : "relief",
          tilt: wideShock * -12 + (f < 1140 ? 9 : 0),
          squash: Math.max(0, wideShock) * 0.12,
          talk: false,
          seed: 7,
        },
        {
          id: "sitcom_host",
          world: "w4_tvstage",
          outfit: SITCOM_HOST,
          pos: [-2.85, 0, -2.52],
          anchor: "sofa",
          lookAt: [-1.55, 1.35, -2.52],
          mode: "sofaSit",
          prop: "mug",
          expr: "laugh",
          talk: f >= 1220,
          seed: 41,
        },
        {
          id: "sitcom_friend",
          world: "w4_tvstage",
          outfit: SITCOM_FRIEND,
          pos: [-1.55, 0, -2.52],
          anchor: "sofa",
          lookAt: [-2.85, 1.35, -2.52],
          mode: "sofaSit",
          expr: "happy",
          talk: f >= 1280,
          seed: 42,
        },
      );
      return out;
    }

    // Empty apartment (`w1_bedroom`, `f >= 1435`) — Hero seated sadly beside the empty room
    return [{
      id: "hero_leo",
      world: "w1_bedroom",
      outfit: HERO_HOME,
      pos: [1.46, 0, -2.02],
      anchor: "bed",
      lookAt: [-4.6, 1.2, 0.6],
      mode: "bedSit",
      expr: "sad",
      talk: false,
      seed: 7,
    }];
  },
  fxAt: (f): FxFrame[] => {
    if (f >= 988 && f < 1045) {
      return [{ kind: "sweat", world: "w4_tvstage", pos: [7.18, 1.9, 1.35], t01: clamp01((f - 988) / 55), scale: 0.85 }];
    }
    return [];
  },
};
