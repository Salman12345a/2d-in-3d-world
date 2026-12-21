/**
 * Part 03 (`02:13..03:16`, `1901f`):
 *   - `0..640` (`w2_workshop`): Seamless continuation of `PART_02_END`! Mother steps out
 *     holding hammer -> Milo realizes 12 harvests passed -> `"Then why am I still paying?"`
 *   - `640..646` (`6f` Whip-Pan -> `w3_treasury`)
 *   - `646..1901` (`w3_treasury`): Continuous unbroken tracking glide past Table 1 & Table 2
 *     watching Clerk carry gold sack across ("rolling over debt"), then gliding straight INSIDE
 *     the Treasury Colonnade Hall to study `two_tables` & `rich_vs_poor` wall exhibits!
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import {
  beatPulse, BUILDER_DAUGHTER, BUILDER_MOTHER, MILO_FARMER,
  TREASURY_CLERK_A, TREASURY_CLERK_B, DRIVER_A,
} from "../shared/cast";
import { PART_02_END } from "./part_02";

export const PART_03_FRAMES = 1901;

const CAM_KEYS: CamKey[] = [
  // Continuous seam join from PART_02_END (`w2_workshop`)
  [0,    PART_02_END.camPos, PART_02_END.camLook, PART_02_END.fov],
  [90,   [-2.15, 1.85,  1.25], [-3.15, 1.38, -2.55], 39],
  [300,  [-1.65, 1.85,  1.55], [-2.85, 1.36, -1.85], 39],
  [640,  [-1.85, 1.82,  1.45], [-2.85, 1.36, -1.85], 39],
  // Whip at `f=640..646` -> Continuous tracking inside `w3_treasury` Courtyard!
  [646,  [ 0.85, 2.35,  8.85], [ 0.00, 1.45,  2.20], 41],
  [850,  [-2.15, 1.95,  6.85], [-2.45, 1.32,  2.55], 40], // Table 1 (Gold -> New Bonds)
  [1040, [ 1.65, 1.95,  6.85], [ 2.25, 1.32,  2.55], 40], // Table 2 (Old Bonds -> Gold)
  // Follow Clerk carrying sack from Table 1 across to Table 2 (`1090..1280`)
  [1120, [-1.45, 1.95,  7.05], [-0.85, 1.28,  2.85], 40],
  [1255, [ 1.55, 1.95,  6.95], [ 1.45, 1.28,  2.85], 40],
  // Unbroken glide STRAIGHT THROUGH Treasury Archway into Gallery Arcade (`two_tables` & `rich_vs_poor`)!
  [1415, [ 0.05, 2.15,  2.25], [-1.85, 2.10, -8.50], 41],
  [1585, [-1.85, 2.35, -5.85], [-2.45, 2.45, -11.4], 39], // push across `two_tables` & `rich_vs_poor`
  [1750, [-0.15, 2.40, -6.20], [ 0.00, 2.55, -11.4], 38], // center on `rich_vs_poor` busy harbor vs empty stall!
  [1900, [ 0.25, 2.35, -6.35], [ 0.10, 2.48, -11.4], 38],
];

const DOF_KEYS: DofKey[] = [
  [0,    PART_02_END.camLook, 0],
  [1900, [0.10, 2.48, -11.4], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.65, 0.35, 0.00],
  [640,  0.65, 0.35, 0.00],
  [646,  0.80, 0.20, 0.00], // grand sunlit treasury courtyard
  [1390, 0.65, 0.35, 0.00], // warm amber inside vaulted treasury hall
  [1750, 0.45, 0.48, 0.07],
  [1900, 0.38, 0.52, 0.10],
];

const MOTHER_W2_PATH = [
  [0,   -4.45, -4.35],
  [85,  -3.55, -1.65],
  [640, -3.55, -1.65],
] as const;

const CLERK_TRANSFER_PATH = [
  [646,  -2.45, 2.85],
  [1085, -2.45, 2.85],
  [1230,  2.25, 2.85],
  [1380,  2.45, 2.85],
] as const;

const MILO_WH_PATH = [
  [646,  -0.45,  5.65],
  [920,  -0.65,  4.85],
  [1330, -0.35,  3.85],
  [1515, -0.45, -5.85],
  [1900, -0.35, -7.85],
] as const;

export const PART_03_END = {
  world: "w3_treasury" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 38,
  miloPos: [-0.35, 0.14, -7.85] as [number, number, number],
  motherPos: [-1.85, 0.14, -8.15] as [number, number, number],
};

export const PART_03_SPEC: PartSpec = {
  id: "part_03",
  totalFrames: PART_03_FRAMES,
  initialWorld: "w2_workshop",
  whips: [
    { startFrame: 640, durationFrames: 6, fromWorld: "w2_workshop", toWorld: "w3_treasury", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 643
      ? {
          keyPos: [4.5, 9.2, 6.5],
          keyColor: "#ffdfb4",
          keyIntensity: 1.45,
          hemiIntensity: 0.84,
          ambientLift: [0.31, 0.31, 0.30],
          envIntensity: 0.86,
        }
      : {
          keyPos: [5.0, 9.8, 7.5],
          keyColor: "#ffe4bc",
          keyIntensity: 1.48,
          hemiIntensity: 0.84,
          ambientLift: [0.32, 0.31, 0.30],
          envIntensity: 0.88,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 643) {
      const mo = evalIntentPath(MOTOR_OR_M(MOTHER_W2_PATH), f, 0.3);
      const mathWait = beatPulse(f, 300, 12, 195, 16);
      return [
        {
          id: "milo",
          world: "w2_workshop",
          outfit: MILO_FARMER,
          pos: PART_02_END.miloPos,
          anchor: "porch",
          lookAt: [mo.x, 1.35, mo.z],
          mode: mathWait > 0.3 ? "count" : f >= 590 ? "point" : "stand",
          prop: mathWait > 0.3 ? "blueprint" : null,
          talk: (f >= 302 && f <= 515) || (f >= 590 && f <= 638),
          expr: f >= 590 ? "curious" : f >= 302 ? "stern" : "shock",
          breathe: Math.sin(f * 0.08),
          blink: f % 90 < 4,
          seed: 1,
        },
        {
          id: "daughter",
          world: "w2_workshop",
          outfit: BUILDER_DAUGHTER,
          pos: PART_02_END.daughterPos,
          anchor: "porch",
          lookAt: [mo.x, 1.35, mo.z],
          mode: "stand",
          expr: "calm",
          breathe: Math.sin(f * 0.075),
          blink: (f + 18) % 96 < 4,
          seed: 5,
        },
        {
          id: "mother",
          world: "w2_workshop",
          outfit: BUILDER_MOTHER,
          pos: [mo.x, 0, mo.z],
          anchor: "porch",
          yaw: mo.walking ? mo.yaw : undefined,
          lookAt: mo.walking ? undefined : PART_02_END.miloPos,
          mode: mo.walking ? "walk" : "hammer",
          prop: "wrench",
          talk: (f >= 10 && f <= 35) || (f >= 525 && f <= 588),
          expr: f < 100 ? "stern" : "calm",
          phase: mo.phase,
          breathe: Math.sin(f * 0.07),
          blink: (f + 42) % 98 < 4,
          seed: 6,
        },
      ];
    }

    const mw = evalIntentPath(MILO_WH_PATH, f, Math.PI);
    const clk = evalIntentPath(CLERK_TRANSFER_PATH, f, 0);
    const shockedOh = beatPulse(f, 1220, 10, 85, 16);

    return [
      {
        id: "milo",
        world: "w3_treasury",
        outfit: MILO_FARMER,
        pos: [mw.x, 0, mw.z],
        anchor: mw.z < -1.0 ? "porch" : "floor",
        yaw: mw.walking ? mw.yaw : undefined,
        lookAt: mw.walking ? undefined : f < 1390 ? [clk.x, 1.3, clk.z] : [0.0, 2.4, -11.3],
        mode: mw.walking ? "walk" : shockedOh > 0.3 ? "shock" : "stand",
        talk: f >= 1220 && f <= 1250,
        expr: shockedOh > 0.3 ? "amazed" : "curious",
        phase: mw.phase,
        breathe: Math.sin(f * 0.08),
        blink: f % 92 < 4,
        seed: 1,
      },
      {
        id: "mother",
        world: "w3_treasury",
        outfit: BUILDER_MOTHER,
        pos: [mw.x - 1.5, 0, Math.min(5.2, mw.z - 0.3)],
        anchor: mw.z < -1.0 ? "porch" : "floor",
        lookAt: [mw.x, 1.35, mw.z],
        mode: mw.walking ? "walk" : "point",
        prop: "wrench",
        expr: "calm",
        phase: mw.phase + 0.3,
        breathe: Math.sin(f * 0.075),
        blink: (f + 24) % 98 < 4,
        seed: 6,
      },
      {
        id: "clerk1",
        world: "w3_treasury",
        outfit: TREASURY_CLERK_A,
        pos: [clk.x, 0, clk.z],
        anchor: "floor",
        yaw: clk.walking ? clk.yaw : undefined,
        lookAt: clk.walking ? undefined : [0, 1.3, 5.2],
        mode: clk.walking ? "walkCarry" : "stand",
        prop: clk.walking || f >= 1085 ? "coinBag" : "blueprint",
        expr: "calm",
        phase: clk.phase,
        breathe: Math.sin(f * 0.08),
        blink: (f + 10) % 90 < 4,
        seed: 7,
      },
      {
        id: "clerk2",
        world: "w3_treasury",
        outfit: TREASURY_CLERK_B,
        pos: [2.95, 0, 2.05],
        anchor: "floor",
        lookAt: [0, 1.3, 5.2],
        mode: "count",
        prop: "coin_pouch",
        expr: "neutral",
        breathe: Math.sin(f * 0.075),
        blink: (f + 44) % 94 < 4,
        seed: 8,
      },
      {
        id: "lender1",
        world: "w3_treasury",
        outfit: DRIVER_A,
        pos: [-3.15, 0, 3.85],
        anchor: "floor",
        lookAt: [-2.85, 1.3, 2.8],
        mode: "reach",
        prop: "coinBag",
        expr: "eager",
        breathe: Math.sin(f * 0.08),
        blink: f % 88 < 4,
        seed: 9,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 1225 && f <= 1285) {
      out.push({ kind: "sparkle", world: "w3_treasury", pos: [-0.45, 1.85, 4.15], t01: ((f - 1225) % 24) / 24, scale: 1.15 });
    }
    return out;
  },
};

function MOTOR_OR_M<T>(x: T): T {
  return x;
}
