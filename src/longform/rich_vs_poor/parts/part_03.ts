/**
 * Part 03 (`02:04..03:05`, `1845f`): Continuous `w3_river` negotiation -> `whip` (`f=1142..1148`) -> `w4_farms` drought split.
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, clamp01, RoleActorFrame } from "../shared/types";
import { PART_02_END } from "./part_02";

export const PART_03_FRAMES = 1845;

const PART_03_WHIPS = [
  { startFrame: 1142, durationFrames: 6, fromWorld: "w3_river", toWorld: "w4_farms", dir: "right" as const, strength: 0.17 },
];

export const PART_03_END = {
  world: "w4_farms" as const,
  camPos: [-2.45, 1.65, 3.85] as [number, number, number],
  camLook: [-3.95, 0.88, -2.45] as [number, number, number],
  fov: 39,
  mood: { day: 0.28, golden: 0.72, twilight: 0 },
};

export const PART_03_SPEC: PartSpec = {
  id: "part_03",
  totalFrames: PART_03_FRAMES,
  initialWorld: "w3_river",
  whips: PART_03_WHIPS,
  camAt: (f) => {
    if (f < 1145) {
      return evalCam(f, [
        [0, PART_02_END.camPos, PART_02_END.camLook, PART_02_END.fov, 0],
        [220, [-1.95, 1.55, 2.55], [-1.15, 0.85, -0.15], 38, 0],
        [520, [-3.65, 1.95, 3.65], [0.25, 0.85, -1.65], 39, 0],
        [860, [1.85, 2.45, 4.95], [0.15, 0.78, -2.85], 40, 0],
        [1144, [0.45, 1.85, 3.45], [-0.45, 0.85, -0.55], 38, 0],
      ]);
    }
    return evalCam(f, [
      [1145, [0.00, 2.35, 6.45], [0.00, 0.85, -2.85], 41, 0],
      [1480, [-0.55, 1.85, 5.25], [0.00, 0.85, -2.65], 40, 0],
      [1680, [1.85, 1.75, 4.45], [3.65, 0.88, -2.45], 39, 0],
      [1844, PART_03_END.camPos, PART_03_END.camLook, PART_03_END.fov, 0],
    ]);
  },
  dofAt: (f) => {
    if (f < 1145) {
      return evalDof(f, [
        [0, [0.45, 0.85, -0.55], 10],
        [300, [-1.15, 0.85, -0.15], 11],
        [860, [0.15, 0.78, -2.85], 7],
        [1144, [-0.45, 0.85, -0.55], 10],
      ]);
    }
    return evalDof(f, [
      [1145, [0, 0.85, -2.85], 7],
      [1680, [3.65, 0.88, -2.45], 10],
      [1844, [-3.95, 0.88, -2.45], 10],
    ]);
  },
  moodAt: (f) =>
    evalMood(f, [
      [0, 1, 0, 0],
      [1144, 1, 0, 0],
      [1480, 1, 0, 0],
      [1680, 0.4, 0.6, 0],
      [1844, 0.28, 0.72, 0],
    ]),
  keyOverrideAt: (f) =>
    f < 1145
      ? { keyColor: "#ffe4b5", keyIntensity: 1.45, hemiIntensity: 0.80, ambientLift: [0.26, 0.26, 0.24], envIntensity: 0.88 }
      : null,
  actorsAt: () => [],
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f < 1145) {
      const sk = evalPath(f, [
        [0, -2.25, 0.35],
        [140, -2.45, -0.15],
        [820, -2.45, -0.15],
      ]);
      const kidX = f < 40 ? -4.25 : -4.25 + 2.40 * clamp01((f - 40) / 180);
      return [
        {
          id: "river_owner",
          model: "side_wealthy_man",
          world: "w3_river",
          pos: [0.55, 0.16, -0.20],
          yaw: -1.15,
          armRaiseL: f > 180 && f < 460 ? -0.65 : 0,
          headYaw: -0.2,
          talk: f > 160 && f < 520,
        },
        {
          id: "river_arriver",
          model: "side_skeptic",
          world: "w3_river",
          pos: [sk.x, 0.16, sk.z],
          yaw: 1.35,
          walkPhase: f < 145 ? f * 0.24 : 0,
          strideAmp: f < 145 ? 0.45 : 0,
          talk: f < 240,
        },
        {
          id: "river_kid",
          model: "side_young_boy",
          world: "w3_river",
          pos: [kidX, 0.16, 0.95],
          yaw: 1.25,
          walkPhase: f >= 40 && f < 220 ? f * 0.24 : 0,
          strideAmp: f >= 40 && f < 220 ? 0.40 : 0,
          headYaw: 0.25 * Math.sin(f * 0.04),
        },
      ];
    }

    // Twin Valley Farms (`w4_farms`, `f >= 1145`)
    const fa = evalPath(f, [
      [1145, -2.35, -0.85],
      [1450, -2.25, -0.45],
      [1844, -2.35, -1.85],
    ]);
    const fb = evalPath(f, [
      [1145, 2.05, -0.85],
      [1450, 2.15, -1.65],
      [1844, 1.95, -1.55],
    ]);
    return [
      {
        id: "farm_a",
        model: "side_ordinary_man",
        world: "w4_farms",
        pos: [fa.x, 0.02, fa.z],
        yaw: f > 1580 ? -0.4 : 0.25,
        walkPhase: f * 0.22,
        strideAmp: f < 1460 || f > 1590 ? 0.40 : 0,
        headPitch: f > 1580 ? 0.28 : 0,
        talk: true,
      },
      {
        id: "farm_b",
        model: "side_wealthy_man",
        world: "w4_farms",
        pos: [fb.x, 0.02, fb.z],
        yaw: -0.35,
        walkPhase: f < 1460 ? f * 0.20 : 0,
        strideAmp: f < 1460 ? 0.35 : 0,
        armRaiseR: f > 1680 ? -0.55 : 0,
        talk: f > 1650,
      },
    ];
  },
};
