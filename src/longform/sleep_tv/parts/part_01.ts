/**
 * Part 01 (`00:00..01:01`, `1817f`): Night TV Sleep -> Power Blackout Startle -> 30 Min Awake ->
 * `6f Whip` (`f=1210..1216`) -> Daytime Traffic, Office Rush & Embarrassing Conversation (`w2_daycity`).
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys, smooth01, clamp01,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { beatPulse, COWORKER_A, COWORKER_B, HERO_DAY, HERO_HOME, recoilEnvelope } from "../shared/cast";

export const PART_01_FRAMES = 1817;

const CAM_KEYS: CamKey[] = [
  // w1_bedroom (`f=0..1212`): wide cozy bedroom establishing bed + TV -> blackout startle -> clock `12:12`
  [0,    [-0.95, 1.88,  1.25], [ 1.65, 1.15, -1.35], 40],
  [210,  [ 0.15, 1.72,  0.45], [ 1.55, 1.18, -2.05], 39],
  [355,  [ 0.45, 1.78,  0.65], [ 1.65, 1.18, -2.15], 40],
  [585,  [ 0.35, 1.68, -0.05], [ 1.55, 1.25, -2.25], 38],
  [765,  [-1.05, 1.52, -1.25], [ 0.72, 1.02, -2.75], 38], // reveals clock (`12:12`) + blanket hero!
  [1040, [-0.65, 1.85,  0.85], [ 1.55, 1.15, -1.95], 40],
  [1212, [-0.45, 1.82,  0.75], [ 1.50, 1.18, -1.95], 40],
  // w2_daycity (`f=1214..1816`): street traffic & office aisle -> embarrassing coworker chat
  [1214, [-4.35, 2.05, -2.35], [-1.25, 1.35,  1.25], 41],
  [1450, [-2.20, 1.85, -1.45], [ 0.45, 1.35,  2.20], 40],
  [1675, [-0.35, 1.78, -0.85], [-2.15, 1.35,  2.45], 39],
  [1816, [-0.85, 1.75, -0.45], [-2.35, 1.35,  2.40], 39],
];

const DOF_KEYS: DofKey[] = [
  [0,    [1.55, 1.18, -2.05], 0],
  [1816, [-2.35, 1.35, 2.40], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.20, 0.25, 0.55], // cozy dim TV glow bedroom
  [345,  0.12, 0.08, 0.80],
  [375,  0.04, 0.04, 0.92], // sudden silent blackout moonlight!
  [1212, 0.04, 0.04, 0.92],
  [1214, 0.92, 0.08, 0.00], // crisp busy daytime city + office
  [1816, 0.92, 0.08, 0.00],
];

const HERO_DAY_PATH = [
  [1214, -3.65, -0.55],
  [1370, -1.45,  1.15],
  [1560,  0.25,  1.95],
  [1690, -1.65,  2.35],
  [1816, -1.75,  2.35],
] as const;

export const PART_01_END = {
  world: "w2_daycity" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 39,
  heroPos: [-1.75, 0.14, 2.35] as [number, number, number],
};

export const PART_01_SPEC: PartSpec = {
  id: "part_01",
  totalFrames: PART_01_FRAMES,
  initialWorld: "w1_bedroom",
  whips: [
    { startFrame: 1210, durationFrames: 6, fromWorld: "w1_bedroom", toWorld: "w2_daycity", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 1213
      ? {
          keyPos: [-3.2, 4.4, -4.8],
          keyColor: f >= 346 ? "#7ea4dc" : "#b8d2f4",
          keyIntensity: f >= 346 ? 0.55 : 0.95,
          hemiIntensity: f >= 346 ? 0.42 : 0.62,
          ambientLift: f >= 346 ? [0.22, 0.25, 0.36] : [0.28, 0.29, 0.34],
          envIntensity: f >= 346 ? 0.45 : 0.72,
        }
      : {
          keyPos: [4.5, 8.2, -3.5],
          keyColor: "#ffe8c6",
          keyIntensity: 1.55,
          hemiIntensity: 0.84,
          ambientLift: [0.30, 0.30, 0.28],
          envIntensity: 0.92,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 1213) {
      // Hero resting/reacting intentionally inside bedroom (NEVER `talk: true`, zero idle bob!)
      const asleepInitial = f >= 165 && f < 540;
      const startle = recoilEnvelope(f, 540, 42);
      const lookLeftClock = beatPulse(f, 598, 12, 40, 14);
      const lookRight = beatPulse(f, 650, 10, 22, 12);
      const pullBlanket = beatPulse(f, 675, 16, 48, 18);
      const stareClockLate = beatPulse(f, 745, 16, 190, 24);

      const lookAtPt: [number, number, number] =
        lookLeftClock > 0.3 || stareClockLate > 0.3
          ? [0.12, 0.78, -2.95] // bedside digital clock
          : lookRight > 0.3
            ? [2.65, 0.78, -3.05] // empty pillow / right wall
            : [2.0, 1.46, 2.49]; // TV screen

      let expr = "smile_closed";
      if (asleepInitial) expr = "sleep";
      else if (f >= 540 && f < 598) expr = "gasp";
      else if (f >= 598 && f < 745) expr = "nervous";
      else if (f >= 745 && f < 980) expr = "pained";
      else if (f >= 980) expr = "despair";

      return [{
        id: "hero_leo",
        world: "w1_bedroom",
        outfit: HERO_HOME,
        pos: [1.46, 0, -2.02],
        anchor: "bed",
        yaw: 0.15 - lookLeftClock * 0.65 - stareClockLate * 0.55 + lookRight * 0.55,
        lookAt: lookAtPt,
        mode: asleepInitial ? "sleep" : startle > 0.25 ? "shock" : pullBlanket > 0.3 ? "crouch" : "bedSit",
        tilt: startle * -13 + pullBlanket * 10,
        squash: Math.max(0, startle) * 0.13,
        headTilt: startle * -8 + stareClockLate * -4,
        expr,
        sweat: f >= 740 && f < 1050 ? 0.55 : 0,
        talk: false,
        blink: asleepInitial ? true : undefined,
        seed: 7,
      }];
    }

    // Daytime rush + awkward coworker encounter (`w2_daycity`)
    const h = evalIntentPath(HERO_DAY_PATH, f, 0.6);
    const noticeTraffic = beatPulse(f, 1315, 12, 48, 14);
    const awkwardChat = f >= 1715;
    const cringe = beatPulse(f, 1765, 10, 42, 20);

    return [
      {
        id: "hero_leo",
        world: "w2_daycity",
        outfit: HERO_DAY,
        pos: [h.x, 0, h.z],
        anchor: "porch",
        yaw: h.walking ? h.yaw : awkwardChat ? -0.92 : noticeTraffic > 0.2 ? -3.0 : h.yaw,
        lookAt: awkwardChat ? [-2.75, 1.55, 2.55] : noticeTraffic > 0.2 ? [0.0, 0.8, -4.1] : undefined,
        mode: h.walking ? "walk" : awkwardChat ? (cringe > 0.3 ? "refuse" : "stand") : "stand",
        phase: h.phase,
        expr: awkwardChat ? (cringe > 0.3 ? "nervous" : "pained") : "determined",
        tilt: cringe * -7,
        sweat: awkwardChat ? 0.65 : 0,
        talk: false,
        seed: 7,
      },
      {
        id: "coworker_a",
        world: "w2_daycity",
        outfit: COWORKER_A,
        pos: [-3.25, 0, 2.55],
        anchor: "porch",
        lookAt: [-1.75, 1.55, 2.35],
        mode: f >= 1735 ? "point" : "stand",
        expr: f >= 1755 ? "laugh" : "smile",
        talk: f >= 1720,
        swing: f >= 1720 ? Math.sin(f * 0.2) * 0.45 : 0,
        seed: 21,
      },
      {
        id: "coworker_b",
        world: "w2_daycity",
        outfit: COWORKER_B,
        pos: [-2.75, 0.14, 3.35],
        lookAt: [-1.75, 1.55, 2.35],
        mode: f >= 1760 ? "smartGrin" : "stand",
        expr: f >= 1765 ? "smug" : "curious",
        talk: f >= 1750 && f < 1790,
        seed: 22,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 540 && f < 610) {
      out.push({ kind: "sweat", world: "w1_bedroom", pos: [1.55, 1.85, -2.0], t01: clamp01((f - 540) / 65), scale: 0.85 });
    }
    if (f >= 1765 && f < 1815) {
      out.push({ kind: "sweat", world: "w2_daycity", pos: [-1.72, 1.88, 2.35], t01: clamp01((f - 1765) / 50), scale: 0.78 });
    }
    return out;
  },
};
