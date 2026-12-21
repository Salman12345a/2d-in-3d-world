/**
 * Part 02 (`00:56..02:04`, `2040f`): Continuous `w2_camp` hunt/share -> `whip` (`f=1385..1391`) -> `w3_river`.
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, clamp01, smooth01, RoleActorFrame } from "../shared/types";
import { PART_01_END } from "./part_01";

export const PART_02_FRAMES = 2040;

const PART_02_WHIPS = [
  { startFrame: 1385, durationFrames: 6, fromWorld: "w2_camp", toWorld: "w3_river", dir: "left" as const, strength: 0.17 },
];

export const PART_02_END = {
  world: "w3_river" as const,
  camPos: [-1.45, 1.72, 2.95] as [number, number, number],
  camLook: [0.45, 0.85, -0.55] as [number, number, number],
  fov: 39,
  mood: { day: 1, golden: 0, twilight: 0 },
};

export const PART_02_SPEC: PartSpec = {
  id: "part_02",
  totalFrames: PART_02_FRAMES,
  initialWorld: "w2_camp",
  whips: PART_02_WHIPS,
  camAt: (f) => {
    if (f < 1388) {
      return evalCam(f, [
        [0, PART_01_END.camPos, PART_01_END.camLook, PART_01_END.fov, 0],
        [240, [1.85, 1.55, 3.25], [1.15, 0.85, 0.55], 38, 0],
        [460, [-0.55, 1.65, 3.65], [-0.45, 0.85, 0.45], 38, 0],
        [720, [-2.45, 1.85, 3.85], [0.25, 0.85, 0.15], 39, 0],
        [1050, [0.45, 2.25, 4.35], [0.25, 0.82, -0.35], 40, 0],
        [1387, [2.15, 1.75, 3.95], [0.65, 0.85, -0.15], 39, 0],
      ]);
    }
    return evalCam(f, [
      [1388, [-2.20, 2.15, 4.15], [0.65, 0.82, -1.25], 40, 0],
      [1720, [0.25, 1.85, 3.25], [0.85, 0.85, -0.85], 38, 0],
      [2039, PART_02_END.camPos, PART_02_END.camLook, PART_02_END.fov, 0],
    ]);
  },
  keyOverrideAt: (f) =>
    f < 1388
      ? { keyColor: "#ffd292", keyIntensity: 1.35, hemiIntensity: 0.75, ambientLift: [0.28, 0.25, 0.21], envIntensity: 0.82 }
      : { keyColor: "#ffe4b5", keyIntensity: 1.45, hemiIntensity: 0.80, ambientLift: [0.26, 0.26, 0.24], envIntensity: 0.88 },
  dofAt: (f) => {
    if (f < 1388) {
      return evalDof(f, [
        [0, [1.15, 0.85, 0.25], 10],
        [520, [-0.45, 0.85, 0.45], 11],
        [1050, [0.25, 0.82, -0.45], 7],
        [1387, [0.65, 0.85, -0.15], 10],
      ]);
    }
    return evalDof(f, [
      [1388, [0.65, 0.78, -2.4], 7],
      [2039, [0.45, 0.85, -0.55], 10],
    ]);
  },
  moodAt: (f) =>
    evalMood(f, [
      [0, 1, 0, 0],
      [420, 0.65, 0.15, 0.2],
      [780, 0.95, 0.05, 0],
      [1387, 1, 0, 0],
      [2039, 1, 0, 0],
    ]),
  actorsAt: () => [],
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f < 1388) {
      const a = evalPath(f, [
        [0, PART_01_END.heroX, PART_01_END.heroZ],
        [180, 0.35, 1.35],
        [430, -2.15, 1.35],
        [580, -0.85, 1.45],
        [1050, -0.95, 1.42],
        [1387, 0.85, 1.25],
      ]);
      const sharer = evalPath(f, [
        [0, -1.75, -0.85],
        [450, -1.45, 0.55],
        [620, -1.15, 1.15],
        [1387, -1.25, 0.85],
      ]);
      const aWalk = f < 185 || (f > 420 && f < 590);
      return [
        {
          id: "camp_ancestor",
          model: "ancestor_prehistoric",
          world: "w2_camp",
          pos: [a.x, 0.012, a.z],
          yaw: f < 420 ? 0.55 : f < 700 ? -0.9 : 0.25,
          walkPhase: aWalk ? f * 0.24 : 0,
          strideAmp: aWalk ? 0.48 : 0,
          armRaiseR: f > 180 && f < 390 ? -0.65 : 0,
          headPitch: f > 420 && f < 510 ? 0.22 : 0,
          talk: true,
        },
        {
          id: "camp_woman",
          model: "side_ordinary_woman",
          world: "w2_camp",
          pos: [2.55, 0.012, 1.05],
          yaw: -0.85,
          headYaw: -0.3 + 0.15 * Math.sin(f * 0.06),
          talk: f > 320 && f < 420,
        },
        {
          id: "camp_man",
          model: "side_ordinary_man",
          world: "w2_camp",
          pos: [sharer.x, 0.012, sharer.z],
          yaw: 0.75,
          walkPhase: f > 440 && f < 625 ? f * 0.22 : 0,
          strideAmp: f > 440 && f < 625 ? 0.42 : 0,
          armRaiseR: f > 510 && f < 700 ? -0.75 : 0,
          talk: f > 500 && f < 740,
        },
      ];
    }

    // River world (`w3_river`, `f >= 1388`)
    const owner = evalPath(f, [
      [1388, 1.15, -0.55],
      [1720, 0.85, -0.25],
      [2039, 0.55, -0.20],
    ]);
    const outsiderProgress = smooth01(clamp01((f - 1880) / 160));
    return [
      {
        id: "river_owner",
        model: "side_wealthy_man",
        world: "w3_river",
        pos: [owner.x, 0.16, owner.z],
        yaw: -0.85,
        walkPhase: f < 1740 ? f * 0.22 : 0,
        strideAmp: f < 1740 ? 0.38 : 0,
        armRaiseR: f > 1690 && f < 1880 ? -0.55 : 0,
        headYaw: -0.35,
        talk: true,
      },
      {
        id: "river_arriver",
        model: "side_skeptic",
        world: "w3_river",
        pos: [-3.4 + 1.15 * outsiderProgress, 0.16, 0.35],
        yaw: 1.4,
        walkPhase: outsiderProgress > 0.05 && outsiderProgress < 0.99 ? f * 0.25 : 0,
        strideAmp: outsiderProgress > 0.05 && outsiderProgress < 0.99 ? 0.48 : 0,
      },
    ];
  },
};
