/**
 * Part 05 (`04:18..05:15`, `1704f`): Portal Glide #1 (`f=0..36`, WhipBlur = 0, midpoint f=18)
 * straight through `w4_farms` Carved Royal Gatehouse (`z = -7.6`) into enclosed `w5_citadel`
 * Vaulted Crimson & Travertine Royal Atrium (`z = +7.6` matching entry tunnel -> King Dais).
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, RoleActorFrame } from "../shared/types";

export const PART_05_FRAMES = 1704;

const PART_05_WHIPS = [
  { startFrame: 0, durationFrames: 36, fromWorld: "w4_farms", toWorld: "w5_citadel", dir: "right" as const, strength: 0 },
];

export const PART_05_END = {
  world: "w5_citadel" as const,
  camPos: [1.35, 1.88, 0.85] as [number, number, number],
  camLook: [-0.25, 1.18, -3.95] as [number, number, number],
  fov: 39,
  mood: { day: 0.45, golden: 0.55, twilight: 0 },
};

export const PART_05_SPEC: PartSpec = {
  id: "part_05",
  totalFrames: PART_05_FRAMES,
  initialWorld: "w4_farms",
  whips: PART_05_WHIPS,
  camAt: (f) => {
    if (f < 18) {
      return evalCam(f, [
        [0, [0.25, 2.25, 5.20], [0.00, 1.25, -4.50], 40, 0],
        [17, [0.00, 1.98, -7.25], [0.00, 1.85, -14.00], 40, 0],
      ]);
    }
    return evalCam(f, [
      [18, [0.00, 1.98, 7.25], [0.00, 1.85, -4.00], 40, 0],
      [90, [0.00, 1.95, 2.85], [0.00, 1.25, -4.15], 40, 0],
      [260, [0.00, 1.92, 1.75], [0.00, 1.22, -4.15], 40, 0],
      [620, [-2.55, 2.05, 1.85], [0.25, 1.12, -3.85], 40, 0],
      [980, [0.25, 2.45, 4.45], [0.00, 1.28, -1.65], 41, 0],
      [1340, [-1.75, 1.78, 1.35], [-0.95, 1.18, -3.75], 38, 0],
      [1703, PART_05_END.camPos, PART_05_END.camLook, PART_05_END.fov, 0],
    ]);
  },
  dofAt: (f) =>
    evalDof(f, [
      [0, [0, 1.35, -4.5], 7],
      [120, [0, 1.22, -4.15], 9],
      [620, [0.25, 1.12, -3.85], 8],
      [1340, [-0.95, 1.18, -3.75], 10],
      [1703, [-0.25, 1.18, -3.95], 10],
    ]),
  moodAt: (f) =>
    evalMood(f, [
      [0, 0.25, 0.75, 0],
      [300, 0.65, 0.35, 0],
      [1200, 0.55, 0.45, 0],
      [1703, 0.45, 0.55, 0],
    ]),
  keyOverrideAt: (f) =>
    f < 18
      ? null
      : { keyPos: [-3.4, 5.2, 3.6], keyColor: "#ffe4b2", keyIntensity: 1.12, hemiIntensity: 0.74, ambientLift: [0.31, 0.28, 0.24], envIntensity: 0.82 },
  actorsAt: () => [],
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f < 18) {
      return [
        { id: "farm_a", model: "side_ordinary_man", world: "w4_farms", pos: [-2.25, 0.02, -1.45], yaw: -0.35 },
        { id: "farm_b", model: "side_wealthy_man", world: "w4_farms", pos: [1.25, 0.02, -2.15], yaw: -0.45, armRaiseR: -0.7 },
        { id: "worker_woman", model: "side_ordinary_woman", world: "w4_farms", pos: [-1.56, 0.02, -0.95], yaw: 0.4 },
        { id: "worker_innov", model: "side_young_innovator", world: "w4_farms", pos: [1.85, 0.02, -0.98], yaw: -0.6 },
      ];
    }
    const chief = evalPath(f, [
      [18, 0.0, -4.05],
      [650, -0.35, -3.75],
      [1250, -0.95, -3.35],
      [1703, 0.0, -4.05],
    ]);
    return [
      {
        id: "king",
        model: "side_powerful_man",
        world: "w5_citadel",
        pos: [chief.x, chief.z < -3.45 ? 0.48 : 0.24, chief.z],
        yaw: 0.15 * Math.sin(f * 0.03),
        walkPhase: (f > 580 && f < 1300) || f > 1520 ? f * 0.20 : 0,
        strideAmp: (f > 580 && f < 1300) || f > 1520 ? 0.34 : 0,
        armRaiseR: f > 1180 ? -0.65 : 0,
        talk: true,
      },
      {
        id: "elder_counsel",
        model: "side_wise_elder",
        world: "w5_citadel",
        pos: [-1.55, 0.24, -3.55],
        yaw: 0.85,
        headYaw: -0.2 + 0.15 * Math.sin(f * 0.04),
        talk: f > 1200 && f < 1470,
      },
      {
        id: "pal_guard",
        model: "side_skeptic",
        world: "w5_citadel",
        pos: [-1.85, 0.02, 2.95],
        yaw: 0.25,
        headYaw: 0.35 * Math.sin(f * 0.045),
      },
      {
        id: "citadel_merchant",
        model: "side_wealthy_man",
        world: "w5_citadel",
        pos: [1.95, 0.02, -0.45],
        yaw: -0.75,
        talk: f > 550 && f < 950,
      },
      {
        id: "citadel_worker",
        model: "side_ordinary_man",
        world: "w5_citadel",
        pos: [0.95 + 0.55 * Math.sin(f * 0.015), 0.02, 0.95],
        yaw: -0.5,
        walkPhase: f * 0.20,
        strideAmp: 0.34,
      },
    ];
  },
};
