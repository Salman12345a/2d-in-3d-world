/**
 * Part 07 (`06:22..07:25`, `1883f`): Whip (`f=0..6`) back to `w4_farms` Generations Later -> Boy Inherits Estate vs Girl Nothing.
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, RoleActorFrame } from "../shared/types";
import { PART_06_END } from "./part_06";

export const PART_07_FRAMES = 1883;

const PART_07_WHIPS = [
  { startFrame: 0, durationFrames: 6, fromWorld: "w5_citadel", toWorld: "w4_farms", dir: "left" as const, strength: 0.17 },
];

export const PART_07_END = {
  world: "w4_farms" as const,
  camPos: [0.15, 2.55, 5.45] as [number, number, number],
  camLook: [0.00, 1.05, -2.85] as [number, number, number],
  fov: 41,
  mood: { day: 0.35, golden: 0.65, twilight: 0 },
};

export const PART_07_SPEC: PartSpec = {
  id: "part_07",
  totalFrames: PART_07_FRAMES,
  initialWorld: "w5_citadel",
  whips: PART_07_WHIPS,
  camAt: (f) => {
    if (f < 3) {
      return { pos: PART_06_END.camPos, look: PART_06_END.camLook, roll: 0, fov: PART_06_END.fov };
    }
    return evalCam(f, [
      [3, [0.00, 2.25, 5.45], [0.00, 0.92, -2.55], 40, 0],
      [290, [2.15, 1.68, 2.15], [1.95, 0.85, -2.45], 38, 0],
      [500, [-2.15, 1.65, 2.15], [-2.15, 0.82, -2.35], 38, 0],
      [840, [0.00, 1.95, 4.45], [0.00, 0.88, -2.55], 40, 0],
      [1420, [-2.45, 2.25, 4.95], [0.65, 0.95, -2.95], 40, 0],
      [1882, PART_07_END.camPos, PART_07_END.camLook, PART_07_END.fov, 0],
    ]);
  },
  dofAt: (f) =>
    evalDof(f, [
      [0, [0, 0.92, -2.55], 7],
      [290, [1.95, 0.85, -2.45], 11],
      [500, [-2.15, 0.82, -2.35], 11],
      [1150, [0, 0.95, -2.65], 7],
      [1882, [0, 1.05, -2.85], 7],
    ]),
  moodAt: (f) =>
    evalMood(f, [
      [0, 0.15, 0.35, 0.50],
      [60, 0.85, 0.15, 0],
      [1120, 0.65, 0.35, 0],
      [1882, 0.35, 0.65, 0],
    ]),
  actorsAt: () => [],
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f < 3) return [];
    const boy = evalPath(f, [
      [3, 1.95, -2.85],
      [310, 1.85, -1.95],
      [920, 1.75, -1.55],
      [1882, 1.85, -1.75],
    ]);
    const girl = evalPath(f, [
      [3, -2.15, -2.85],
      [520, -2.05, -1.85],
      [1050, -1.95, -1.55],
      [1882, -2.05, -1.75],
    ]);
    return [
      {
        id: "old_rich",
        model: "side_wise_elder",
        world: "w4_farms",
        pos: [2.15, 0.02, -3.85],
        yaw: -0.45,
        armRaiseR: f > 240 && f < 450 ? -0.55 : 0,
        talk: f < 480,
      },
      {
        id: "old_poor",
        model: "side_elderly_woman",
        world: "w4_farms",
        pos: [-2.25, 0.02, -3.85],
        yaw: 0.45,
        headPitch: 0.15,
      },
      {
        id: "heir_boy",
        model: "side_young_boy",
        world: "w4_farms",
        pos: [boy.x, 0.02, boy.z],
        yaw: -0.35,
        walkPhase: f < 950 ? f * 0.24 : 0,
        strideAmp: f < 950 ? 0.45 : 0,
        talk: f > 260 && f < 460,
      },
      {
        id: "poor_girl",
        model: "side_young_girl",
        world: "w4_farms",
        pos: [girl.x, 0.02, girl.z],
        yaw: 0.45,
        walkPhase: f < 550 ? f * 0.22 : 0,
        strideAmp: f < 550 ? 0.40 : 0,
        headPitch: f > 480 && f < 850 ? 0.24 : 0,
      },
      {
        id: "merchant_visitor",
        model: "side_wealthy_man",
        world: "w4_farms",
        pos: [1.15, 0.02, -3.55],
        yaw: 0.2,
        talk: f > 350 && f < 650,
      },
    ];
  },
};
