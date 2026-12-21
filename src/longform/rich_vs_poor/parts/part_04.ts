/**
 * Part 04 (`03:05..04:18`, `2184f`): Continuous `w4_farms` grain loan -> debt -> land transfer (`0` whips).
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, RoleActorFrame } from "../shared/types";
import { PART_03_END } from "./part_03";

export const PART_04_FRAMES = 2184;

export const PART_04_SPEC: PartSpec = {
  id: "part_04",
  totalFrames: PART_04_FRAMES,
  initialWorld: "w4_farms",
  whips: [],
  camAt: (f) =>
    evalCam(f, [
      [0, PART_03_END.camPos, PART_03_END.camLook, PART_03_END.fov, 0],
      [210, [-2.65, 1.55, 2.25], [-4.85, 0.92, -4.65], 38, 0],
      [440, [0.45, 1.65, 2.85], [2.45, 0.90, -1.95], 38, 0],
      [780, [-1.55, 1.75, 4.15], [-3.25, 0.85, -1.85], 39, 0],
      [1080, [0.25, 2.55, 6.25], [0.25, 0.88, -2.55], 40, 0],
      [1540, [3.15, 2.05, 4.85], [-0.85, 0.85, -2.15], 39, 0],
      [1920, [-1.55, 2.35, 5.85], [0.00, 1.05, -3.55], 41, 0],
      [2183, [0.25, 2.25, 5.20], [0.00, 1.25, -4.50], 40, 0],
    ]),
  dofAt: (f) =>
    evalDof(f, [
      [0, [-3.95, 0.88, -2.45], 10],
      [260, [-4.85, 0.92, -4.65], 11],
      [480, [2.45, 0.90, -1.95], 11],
      [1080, [0.25, 0.88, -2.55], 7],
      [2183, [0.25, 0.95, -2.45], 8],
    ]),
  moodAt: (f) =>
    evalMood(f, [
      [0, 0.28, 0.72, 0],
      [260, 0.35, 0.20, 0.45],
      [900, 0.75, 0.25, 0],
      [1750, 0.45, 0.55, 0],
      [2183, 0.25, 0.75, 0],
    ]),
  actorsAt: () => [],
  roleActorsAt: (f): RoleActorFrame[] => {
    const fa = evalPath(f, [
      [0, -2.35, -1.85],
      [190, -2.45, -2.85],
      [340, 1.25, -1.85],
      [580, -2.15, -1.65],
      [940, -1.45, -1.25],
      [2183, -2.25, -1.45],
    ]);
    const fb = evalPath(f, [
      [0, 1.95, -1.55],
      [360, 1.95, -1.85],
      [980, 0.95, -1.25],
      [1480, -0.45, -1.85],
      [2183, 1.25, -2.15],
    ]);
    const out: RoleActorFrame[] = [
      {
        id: "farm_a",
        model: "side_ordinary_man",
        world: "w4_farms",
        pos: [fa.x, 0.02, fa.z],
        yaw: f > 200 && f < 460 ? 1.3 : f > 800 && f < 1050 ? 1.2 : -0.35,
        walkPhase: (f < 360 || (f > 540 && f < 960) || (f > 1350 && f < 1680)) ? f * 0.22 : 0,
        strideAmp: (f < 360 || (f > 540 && f < 960) || (f > 1350 && f < 1680)) ? 0.42 : 0,
        headPitch: f > 620 && f < 920 ? 0.3 : 0,
        talk: f > 220 && f < 460,
      },
      {
        id: "farm_b",
        model: "side_wealthy_man",
        world: "w4_farms",
        pos: [fb.x, 0.02, fb.z],
        yaw: f < 1100 ? -1.25 : -0.45,
        walkPhase: (f > 850 && f < 1500) || (f > 1750 && f < 2100) ? f * 0.20 : 0,
        strideAmp: (f > 850 && f < 1500) || (f > 1750 && f < 2100) ? 0.36 : 0,
        armRaiseR: (f > 370 && f < 510) || (f > 1050 && f < 1300) ? -0.7 : 0,
        talk: true,
      },
    ];
    if (f >= 1100) {
      const wx = -2.2 + 0.65 * Math.sin(f * 0.015);
      out.push(
        {
          id: "worker_woman",
          model: "side_ordinary_woman",
          world: "w4_farms",
          pos: [wx, 0.02, -0.95],
          yaw: 0.4,
          walkPhase: f * 0.18,
          strideAmp: 0.30,
        },
        {
          id: "worker_innov",
          model: "side_young_innovator",
          world: "w4_farms",
          pos: [1.85, 0.02, -1.05 + 0.35 * Math.cos(f * 0.018)],
          yaw: -0.6,
          walkPhase: f * 0.2,
          strideAmp: 0.32,
        }
      );
    }
    return out;
  },
};
