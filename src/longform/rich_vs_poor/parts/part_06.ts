/**
 * Part 06 (`05:15..06:22`, `2011f`): Continuous `w5_citadel` King Tribute Desk ->
 * Sweeping Atrium Orbit into East Ivory Child Burial Sanctuary (`x = 3.5, z = -2.4`).
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, clamp01, RoleActorFrame, FxFrame } from "../shared/types";
import { PART_05_END } from "./part_05";

export const PART_06_FRAMES = 2011;

export const PART_06_END = {
  world: "w5_citadel" as const,
  camPos: [1.85, 1.62, 0.35] as [number, number, number],
  camLook: [3.50, 0.95, -2.40] as [number, number, number],
  fov: 38,
  mood: { day: 0.15, golden: 0.35, twilight: 0.50 },
};

export const PART_06_SPEC: PartSpec = {
  id: "part_06",
  totalFrames: PART_06_FRAMES,
  initialWorld: "w5_citadel",
  whips: [],
  camAt: (f) =>
    evalCam(f, [
      [0, PART_05_END.camPos, PART_05_END.camLook, PART_05_END.fov, 0],
      [260, [-1.25, 1.78, 1.65], [-0.45, 1.15, -3.85], 38, 0],
      [580, [0.45, 1.98, 2.25], [2.45, 1.12, -2.25], 40, 0],
      [880, [1.55, 1.82, 0.95], [3.50, 0.95, -2.40], 39, 0],
      [1350, [2.85, 1.65, 0.65], [3.50, 0.95, -2.40], 38, 0],
      [1720, [4.35, 1.55, 0.45], [3.50, 0.95, -2.40], 38, 0],
      [2010, PART_06_END.camPos, PART_06_END.camLook, PART_06_END.fov, 0],
    ]),
  dofAt: (f) =>
    evalDof(f, [
      [0, [-0.25, 1.18, -3.95], 10],
      [580, [2.45, 1.12, -2.25], 7],
      [1100, [3.50, 0.95, -2.40], 11],
      [2010, [3.50, 0.95, -2.40], 12],
    ]),
  moodAt: (f) =>
    evalMood(f, [
      [0, 0.45, 0.55, 0],
      [550, 0.30, 0.50, 0.20],
      [1050, 0.15, 0.35, 0.50],
      [2010, 0.15, 0.35, 0.50],
    ]),
  keyOverrideAt: () => ({ keyPos: [-3.4, 5.2, 3.6], keyColor: "#ffe4b2", keyIntensity: 1.12, hemiIntensity: 0.74, ambientLift: [0.31, 0.28, 0.24], envIntensity: 0.82 }),
  actorsAt: () => [],
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f >= 460) {
      return [
        {
          id: "shrine_boy",
          model: "side_young_boy",
          world: "w5_citadel",
          pos: [1.65, 0.02, -2.05],
          yaw: 0.75,
          headPitch: 0.12,
        },
        {
          id: "shrine_girl",
          model: "side_young_girl",
          world: "w5_citadel",
          pos: [5.05, 0.02, -2.05],
          yaw: -0.75,
          headPitch: 0.12,
        },
        {
          id: "shrine_elder",
          model: "side_wise_elder",
          world: "w5_citadel",
          pos: [2.45, 0.22, -3.25],
          yaw: 0.55,
          headPitch: 0.15,
          talk: f > 550 && f < 950,
        },
      ];
    }
    const taxWalker = evalPath(f, [
      [0, 1.12, 0.95],
      [240, -1.25, -1.65],
      [520, -1.55, -2.15],
    ]);
    return [
      {
        id: "king",
        model: "side_powerful_man",
        world: "w5_citadel",
        pos: [0.0, 0.48, -4.05],
        yaw: 0.0,
        armRaiseR: f < 460 ? -0.60 : 0,
        talk: true,
      },
      {
        id: "citadel_worker",
        model: "side_ordinary_man",
        world: "w5_citadel",
        pos: [taxWalker.x, 0.02, taxWalker.z],
        yaw: -0.35,
        walkPhase: f < 250 ? f * 0.22 : 0,
        strideAmp: f < 250 ? 0.42 : 0,
        armRaiseR: f > 240 && f < 480 ? -0.55 : 0,
      },
      {
        id: "elder_counsel",
        model: "side_wise_elder",
        world: "w5_citadel",
        pos: [-1.55, 0.24, -3.55],
        yaw: 0.85,
      },
      {
        id: "citadel_merchant",
        model: "side_wealthy_man",
        world: "w5_citadel",
        pos: [1.95, 0.02, -0.45],
        yaw: -0.75,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 880 && f < 1300) {
      out.push({ kind: "sparkle", world: "w5_citadel", pos: [3.5, 1.15, -2.4], t01: clamp01((f - 880) / 420), scale: 1.0 });
    }
    if (f >= 1880) {
      out.push({ kind: "sparkle", world: "w5_citadel", pos: [3.5, 1.20, -2.4], t01: clamp01((f - 1880) / 130), scale: 1.1 });
    }
    return out;
  },
};
