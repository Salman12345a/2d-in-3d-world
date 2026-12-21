/**
 * Part 04 (`03:16..04:20`, `1907f`):
 *   - `0..1280` (`w3_treasury`): Exact continuation from `PART_03_END`! Glides over to
 *     Clerk's Bond Ledger Podium & dramatically reveals the **`wheat_seal` ("THREE STALKS OF WHEAT")**
 *     gallery wall frame -> Milo remembers his kitchen pouch (`farmers' retirement fund = 50 bonds`),
 *     turns around stunned and sprints through the archway!
 *   - `1280..1286` (`6f` Whip-Pan -> `w4_square_farm` Zone A Square)
 *   - `1286..1907` (`w4_square_farm`): Fast unbroken chase tracking Milo sprinting up to the
 *     Royal Dais right as King dips pen -> **`"KEEP THE TAX!"`** -> Donkey backs away!
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import {
  beatPulse, BUILDER_MOTHER, DRIVER_A, DRIVER_B, KING_ROYAL,
  MILO_FARMER, recoilEnvelope, TREASURY_CLERK_B,
} from "../shared/cast";
import { PART_03_END } from "./part_03";

export const PART_04_FRAMES = 1907;

const CAM_KEYS: CamKey[] = [
  // Continuous seam join from PART_03_END inside Treasury Gallery (`0..360`)
  [0,    PART_03_END.camPos, PART_03_END.camLook, PART_03_END.fov],
  [185,  [ 1.35, 2.25, -5.85], [ 2.25, 2.05, -10.8], 39],
  // Push onto Bond Ledger & `wheat_seal` Wall Exhibit (`Who owns the new bridge bonds? -> 50 bonds -> three stalks of wheat`)
  [410,  [ 2.95, 2.05, -4.35], [ 4.35, 1.85, -9.85], 39],
  [575,  [ 4.15, 2.55, -7.25], [ 4.60, 2.60, -11.3], 37], // dramatic push onto THREE STALKS OF WHEAT painting!
  [845,  [ 3.65, 2.45, -6.55], [ 4.45, 2.35, -11.3], 38],
  [1090, [ 1.95, 1.95, -4.45], [ 2.65, 1.45, -8.25], 40],
  // Continuous chase behind Milo sprinting toward archway (`1180..1280`)
  [1280, [ 0.65, 1.88, -1.85], [ 1.25, 1.35, -5.45], 41],
  // Whip at `f=1280..1286` -> Continuous chase in `w4_square_farm` Palace Square!
  [1286, [-3.45, 2.15,  6.25], [-0.45, 1.45, -3.55], 41],
  [1515, [-1.45, 1.92,  2.65], [-0.10, 1.55, -4.40], 40], // King dips quill on dais
  [1625, [-0.55, 1.85,  1.25], [-0.15, 1.45, -4.25], 39], // Milo shouts `"KEEP THE TAX!"`
  [1775, [-1.65, 2.05,  4.85], [-0.65, 1.35, -1.45], 41], // Pull wide: Donkey backs away, 100 drivers stare!
  [1906, [-2.45, 2.05,  5.15], [-0.65, 1.38, -1.25], 41],
];

const DOF_KEYS: DofKey[] = [
  [0,    PART_03_END.camLook, 0],
  [1906, [-0.65, 1.38, -1.25], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.38, 0.52, 0.10],
  [540,  0.22, 0.68, 0.10], // suspense amber shaft on Wheat Seal!
  [1280, 0.35, 0.55, 0.10],
  [1286, 0.25, 0.72, 0.03], // glowing golden sunset petition square!
  [1906, 0.22, 0.75, 0.03],
];

const MILO_T_PATH = [
  [0,    PART_03_END.miloPos[0], PART_03_END.miloPos[2]],
  [355,  2.55, -7.25],
  [1200, 2.55, -7.25],
  [1280, 0.85, -3.15],
] as const;

const MILO_SQ_PATH = [
  [1286, -2.85,  5.25],
  [1440, -1.65,  1.85],
  [1595, -0.65, -2.15],
  [1906, -0.65, -2.15],
] as const;

export const PART_04_END = {
  world: "w4_square_farm" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 41,
  miloPos: [-0.65, 0.0, -2.15] as [number, number, number],
  kingPos: [0.0, 0.55, -4.65] as [number, number, number],
};

export const PART_04_SPEC: PartSpec = {
  id: "part_04",
  totalFrames: PART_04_FRAMES,
  initialWorld: "w3_treasury",
  whips: [
    { startFrame: 1280, durationFrames: 6, fromWorld: "w3_treasury", toWorld: "w4_square_farm", dir: "left", strength: 0.17 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: (f) =>
    f < 1283
      ? {
          keyPos: [5.0, 9.8, 7.5],
          keyColor: "#ffe4bc",
          keyIntensity: 1.48,
          hemiIntensity: 0.84,
          ambientLift: [0.32, 0.31, 0.30],
          envIntensity: 0.88,
        }
      : {
          keyPos: [6.0, 8.2, 9.0],
          keyColor: "#ffd092",
          keyIntensity: 1.45,
          hemiIntensity: 0.78,
          ambientLift: [0.31, 0.29, 0.34],
          envIntensity: 0.86,
        },
  actorsAt: (f): ActorFrame[] => {
    if (f < 1283) {
      const mt = evalIntentPath(MILO_T_PATH, f, 0.8);
      const shockWheat = recoilEnvelope(f, 565, 36);
      const shoutM = f >= 370 && f <= 415;

      return [
        {
          id: "milo",
          world: "w3_treasury",
          outfit: MILO_FARMER,
          pos: [mt.x, 0, mt.z],
          anchor: "porch",
          yaw: mt.walking ? mt.yaw : undefined,
          lookAt: mt.walking ? undefined : f < 520 ? [4.2, 1.3, -7.6] : [4.65, 2.5, -11.3],
          mode: mt.walking ? "walk" : f >= 565 && f < 1200 ? "shock" : "stand",
          talk: shoutM,
          expr: f >= 565 ? "shock" : "curious",
          tilt: shockWheat * -7,
          phase: mt.phase,
          breathe: Math.sin(f * 0.08),
          blink: f % 90 < 4,
          seed: 1,
        },
        {
          id: "mother",
          world: "w3_treasury",
          outfit: BUILDER_MOTHER,
          pos: PART_03_END.motherPos,
          anchor: "porch",
          lookAt: [mt.x, 1.35, mt.z],
          mode: "stand",
          prop: "wrench",
          expr: "calm",
          breathe: Math.sin(f * 0.075),
          blink: (f + 22) % 98 < 4,
          seed: 6,
        },
        {
          id: "ledger_clerk",
          world: "w3_treasury",
          outfit: TREASURY_CLERK_B,
          pos: [4.65, 0, -8.35],
          anchor: "porch",
          lookAt: [mt.x, 1.35, mt.z],
          mode: f >= 415 && f <= 535 ? "point" : "stand",
          prop: "blueprint",
          talk: f >= 460 && f <= 490,
          expr: "neutral",
          breathe: Math.sin(f * 0.07),
          blink: (f + 35) % 94 < 4,
          seed: 8,
        },
      ];
    }

    const ms = evalIntentPath(MILO_SQ_PATH, f, Math.PI);
    const keepShout = beatPulse(f, 1595, 6, 48, 12);
    const kingReact = recoilEnvelope(f, 1605, 32);

    return [
      {
        id: "milo",
        world: "w4_square_farm",
        outfit: MILO_FARMER,
        pos: [ms.x, 0, ms.z],
        anchor: "floor",
        yaw: ms.walking ? ms.yaw : undefined,
        lookAt: ms.walking ? undefined : [0.0, 1.85, -4.65],
        mode: ms.walking ? "walk" : keepShout > 0.3 ? "reach" : "stand",
        talk: keepShout > 0.3,
        expr: keepShout > 0.3 ? "gasp" : "determined",
        phase: ms.phase,
        breathe: Math.sin(f * 0.08),
        blink: f % 90 < 4,
        seed: 1,
      },
      {
        id: "king",
        world: "w4_square_farm",
        outfit: KING_ROYAL,
        pos: [0.0, 0.55, -4.65],
        lookAt: [ms.x, 1.35, ms.z],
        mode: f >= 1495 && f < 1615 ? "work" : "stand",
        prop: "blueprint",
        talk: f >= 1840 && f <= 1900,
        expr: f >= 1610 ? "curious" : "smug",
        tilt: kingReact * -4,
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
        lookAt: [ms.x, 1.35, ms.z],
        mode: f >= 1615 ? "shock" : "reach",
        expr: f >= 1615 ? "furious" : "happy",
        breathe: Math.sin(f * 0.08),
        blink: (f + 28) % 88 < 4,
        seed: 3,
      },
      {
        id: "driver2",
        world: "w4_square_farm",
        outfit: DRIVER_B,
        pos: [3.25, 0, -0.65],
        anchor: "floor",
        lookAt: [ms.x, 1.35, ms.z],
        mode: f >= 1615 ? "scowl" : "reach",
        expr: f >= 1615 ? "furious" : "happy",
        breathe: Math.sin(f * 0.075),
        blink: (f + 40) % 92 < 4,
        seed: 4,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 575 && f <= 665) {
      out.push({ kind: "sparkle", world: "w3_treasury", pos: [4.65, 2.55, -11.0], t01: ((f - 575) % 24) / 24, scale: 1.25 });
    }
    if (f >= 1605 && f <= 1650) {
      out.push({ kind: "sweat", world: "w4_square_farm", pos: [0.0, 2.35, -4.65], t01: ((f - 1605) % 18) / 18, scale: 1.0 });
    }
    return out;
  },
};
