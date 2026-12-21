/**
 * Part 05 (`04:20..05:25`, `1962f`):
 *   - `0..1410` (`w4_square_farm` Zone A Square): Seamless continuation of `PART_04_END`!
 *     Continuous crane orbit as Milo climbs onto his crooked cart (`"Which of you pays into
 *     the farmers' retirement fund?"`), drivers raise hands across the plaza, and camera sweeps
 *     across the `five_kingdoms` & `wheat_seal` plaza gallery exhibits (`how all five kingdoms
 *     could be in debt`)!
 *   - `1410..1416` (`6f` Sunset Whip-Pan -> Zone B Barn Farmyard `x=+32`)
 *   - `1416..1962` (`w4_square_farm` Zone B Farmyard): Warm lantern push-in as Milo pulls home,
 *     Father rolls out a brand-new spoked wheel (`"Yeah, he's fixing my cart."`), with the
 *     `wheat_seal` guild pouch hanging warmly on the barn wall!
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import {
  beatPulse, DRIVER_A, DRIVER_B, KING_ROYAL, MILO_FARMER, MILO_FATHER, TREASURY_CLERK_A,
} from "../shared/cast";
import { PART_04_END } from "./part_04";

export const PART_05_FRAMES = 1962;

const CAM_KEYS: CamKey[] = [
  // Continuous seam join from PART_04_END (`w4_square_farm` Square)
  [0,    PART_04_END.camPos, PART_04_END.camLook, PART_04_END.fov],
  [185,  [-3.25, 2.25,  4.45], [-2.10, 1.65,  0.55], 40], // Milo climbs beside/onto crooked cart
  [410,  [-0.85, 2.35,  5.65], [-1.25, 1.45, -0.45], 42], // Crowd raises hands all over square!
  [685,  [ 1.85, 2.45, -1.25], [ 4.25, 2.45, -6.50], 39], // Sweep onto `wheat_seal` plaza gallery board
  [1040, [-1.45, 2.45, -1.25], [-4.25, 2.45, -6.50], 39], // Glide across to `five_kingdoms` board
  [1410, [-1.15, 2.15,  2.85], [-1.85, 1.55, -2.55], 40],
  // Whip at `f=1410..1416` -> Milo's Evening Barn Farmyard (`farmX = +32`)
  [1416, [28.25, 2.05,  5.25], [31.25, 1.45, -2.65], 40],
  [1625, [29.45, 1.85,  4.25], [31.20, 1.38, -2.15], 39],
  [1820, [30.15, 1.80,  3.55], [31.35, 1.42, -2.25], 38],
  [1961, [30.65, 1.82,  3.15], [31.45, 1.48, -2.45], 37],
];

const DOF_KEYS: DofKey[] = [
  [0,    PART_04_END.camLook, 0],
  [1961, [31.45, 1.48, -2.45], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.22, 0.75, 0.03], // warm sunset square
  [1410, 0.22, 0.75, 0.03],
  [1416, 0.14, 0.72, 0.14], // warm glowing barn twilight
  [1961, 0.12, 0.72, 0.16],
];

const MILO_SQ_PATH = [
  [0,    PART_04_END.miloPos[0], PART_04_END.miloPos[2]],
  [75,  -2.25, 0.65],
  [1410,-2.25, 0.65],
] as const;

const MILO_YARD_PATH = [
  [1416, 27.65,  1.85],
  [1560, 29.85,  1.55],
  [1961, 29.95,  1.55],
] as const;

const FATHER_YARD_PATH = [
  [1416, 32.85, -3.55],
  [1555, 31.35,  0.55],
  [1961, 31.35,  0.55],
] as const;

export const PART_05_SPEC: PartSpec = {
  id: "part_05",
  totalFrames: PART_05_FRAMES,
  initialWorld: "w4_square_farm",
  whips: [
    { startFrame: 1410, durationFrames: 6, fromWorld: "w4_square_farm", toWorld: "w4_square_farm", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 1413
      ? {
          keyPos: [6.0, 8.2, 9.0],
          keyColor: "#ffd092",
          keyIntensity: 1.45,
          hemiIntensity: 0.78,
          ambientLift: [0.31, 0.29, 0.34],
          envIntensity: 0.86,
        }
      : {
          keyPos: [36.0, 7.5, 8.5],
          keyColor: "#ffbe7a",
          keyIntensity: 1.35,
          hemiIntensity: 0.68,
          ambientLift: [0.28, 0.27, 0.36],
          envIntensity: 0.80,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 1413) {
      const m = evalIntentPath(MILO_SQ_PATH, f, -0.5);
      const climbCart = f >= 65 ? 0.56 : 0;
      const pointCrowd = beatPulse(f, 210, 12, 160, 16);
      const handsUp = f >= 340 && f <= 520;

      return [
        {
          id: "milo",
          world: "w4_square_farm",
          outfit: MILO_FARMER,
          pos: [m.x, climbCart, m.z],
          yaw: m.walking ? m.yaw : undefined,
          lookAt: m.walking ? undefined : [0.2, 1.3, 2.5],
          mode: m.walking ? "walk" : pointCrowd > 0.3 ? "point" : "stand",
          talk: (f >= 15 && f <= 450),
          expr: f >= 350 ? "proud" : "determined",
          phase: m.phase,
          breathe: Math.sin(f * 0.08),
          blink: f % 92 < 4,
          seed: 1,
        },
        {
          id: "king",
          world: "w4_square_farm",
          outfit: KING_ROYAL,
          pos: PART_04_END.kingPos,
          lookAt: [m.x, 1.5, m.z],
          mode: "stand",
          expr: f >= 350 ? "amazed" : "curious",
          breathe: Math.sin(f * 0.07),
          blink: (f + 16) % 96 < 4,
          seed: 10,
        },
        {
          id: "driver1",
          world: "w4_square_farm",
          outfit: DRIVER_A,
          pos: [-3.45, 0, -0.45],
          anchor: "floor",
          lookAt: [m.x, 1.6, m.z],
          mode: handsUp ? "reach" : "stand",
          expr: handsUp ? "surprised" : "curious",
          wave: handsUp ? Math.sin(f * 0.14) * 0.4 : 0,
          breathe: Math.sin(f * 0.08),
          blink: (f + 22) % 88 < 4,
          seed: 3,
        },
        {
          id: "driver2",
          world: "w4_square_farm",
          outfit: DRIVER_B,
          pos: [3.25, 0, -0.65],
          anchor: "floor",
          lookAt: [m.x, 1.6, m.z],
          mode: handsUp ? "reach" : "stand",
          expr: handsUp ? "happy" : "curious",
          wave: handsUp ? Math.cos(f * 0.14) * 0.4 : 0,
          breathe: Math.sin(f * 0.075),
          blink: (f + 35) % 92 < 4,
          seed: 4,
        },
        {
          id: "driver3",
          world: "w4_square_farm",
          outfit: TREASURY_CLERK_A,
          pos: [1.35, 0, 1.65],
          anchor: "floor",
          lookAt: [m.x, 1.6, m.z],
          mode: handsUp ? "reach" : "stand",
          expr: handsUp ? "amazed" : "neutral",
          breathe: Math.sin(f * 0.08),
          blink: (f + 50) % 96 < 4,
          seed: 7,
        },
      ];
    }

    const my = evalIntentPath(MILO_YARD_PATH, f, 1.1);
    const fy = evalIntentPath(FATHER_YARD_PATH, f, -0.4);
    const chuckling = beatPulse(f, 1845, 8, 110, 10);

    return [
      {
        id: "milo",
        world: "w4_square_farm",
        outfit: MILO_FARMER,
        pos: [my.x, 0, my.z],
        anchor: "floor",
        yaw: my.walking ? my.yaw : undefined,
        lookAt: my.walking ? undefined : [fy.x, 1.25, fy.z],
        mode: my.walking ? "walk" : chuckling > 0.3 ? "laugh" : "stand",
        talk: (f >= 1580 && f <= 1630) || (f >= 1745 && f <= 1815) || (f >= 1860 && f <= 1945),
        expr: chuckling > 0.3 ? "grin" : "happy",
        phase: my.phase,
        breathe: Math.sin(f * 0.08),
        blink: f % 92 < 4,
        seed: 1,
      },
      {
        id: "father",
        world: "w4_square_farm",
        outfit: MILO_FATHER,
        pos: [fy.x, 0, fy.z],
        anchor: "floor",
        yaw: fy.walking ? fy.yaw : undefined,
        lookAt: fy.walking ? undefined : [my.x, 1.35, my.z],
        mode: fy.walking ? "walk" : f >= 1630 && f < 1850 ? "kneel" : "stand",
        prop: f >= 1635 && f < 1850 ? "wrench" : "coin_pouch",
        talk: (f >= 1630 && f <= 1740) || (f >= 1825 && f <= 1860),
        expr: "happy",
        phase: fy.phase,
        breathe: Math.sin(f * 0.075),
        blink: (f + 26) % 98 < 4,
        seed: 11,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 1860) {
      out.push({ kind: "sparkle", world: "w4_square_farm", pos: [30.65, 1.75, 0.55], t01: ((f - 1860) % 28) / 28, scale: 1.25 });
    }
    return out;
  },
};
