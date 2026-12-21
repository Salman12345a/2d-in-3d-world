/**
 * Part 08 (`07:25..08:29`, `1931f`): Whip #5 (`f=0..6`) -> `w1_cemetery` Heritage Hall ->
 * Continuous Portal Glide #2 (`startFrame: 804, durationFrames: 36, strength: 0`, swap `f=822`)
 * zooming directly into `"OUR ANCESTORS"` frame -> pulling out of matching frame inside `w6_modern`
 * Warm Loft Study Room -> gliding out Glass Balcony onto `PRIZE HALL`-grade Wet Dusk Neon Boulevard!
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, clamp01, smooth01, ActorFrame, RoleActorFrame, FxFrame } from "../shared/types";
import { LEAD_MINDDOODLER } from "../shared/cast_presets";
import { PART_07_END } from "./part_07";

export const PART_08_FRAMES = 1931;

const PART_08_WHIPS = [
  { startFrame: 0, durationFrames: 6, fromWorld: "w4_farms", toWorld: "w1_cemetery", dir: "right" as const, strength: 0.17 },
  { startFrame: 804, durationFrames: 36, fromWorld: "w1_cemetery", toWorld: "w6_modern", dir: "right" as const, strength: 0 },
];

export const PART_08_SPEC: PartSpec = {
  id: "part_08",
  totalFrames: PART_08_FRAMES,
  initialWorld: "w4_farms",
  whips: PART_08_WHIPS,
  camAt: (f) => {
    if (f < 3) {
      return { pos: PART_07_END.camPos, look: PART_07_END.camLook, roll: 0, fov: PART_07_END.fov };
    }
    if (f < 822) {
      return evalCam(f, [
        [3, [0.00, 2.15, 3.85], [0.00, 0.95, -0.45], 40, 0],
        [360, [-0.95, 1.65, 2.75], [-1.45, 0.85, -0.10], 39, 0],
        [540, [0.95, 1.65, 2.75], [1.45, 0.85, -0.10], 39, 0],
        [700, [0.00, 1.98, -0.85], [0.00, 2.02, -4.54], 38, 0],
        [821, [0.00, 2.02, -3.45], [0.00, 2.02, -4.54], 36, 0], // Fills viewport inside "OUR ANCESTORS" frame
      ]);
    }
    return evalCam(f, [
      [822, [0.00, 2.02, -2.45], [0.00, 2.02, -3.54], 36, 0], // Exact Portal Match inside Modern Loft Study Room!
      [960, [-0.45, 1.82, 1.45], [-0.15, 1.15, -2.15], 39, 0],
      [1120, [-1.45, 1.75, 2.25], [1.65, 1.18, -0.85], 39, 0], // Reveals Lead + Study Desk + Neon Glass Balcony
      [1340, [2.15, 1.82, 1.95], [6.45, 1.35, -0.15], 40, 0], // Glides out Chrome Balcony onto Wet Dusk Boulevard
      [1580, [5.85, 2.05, 4.25], [10.45, 1.45, -0.15], 40, 0],
      [1930, [4.25, 3.85, 7.65], [11.20, 1.95, 0.00], 42, 0], // Poetic crane pull-back across illuminated storefronts!
    ]);
  },
  dofAt: (f) => {
    if (f < 822) {
      return evalDof(f, [
        [0, [0, 0.95, -0.45], 7],
        [380, [-2.2, 0.55, 0.0], 10],
        [780, [0, 2.02, -4.54], 12],
      ]);
    }
    return evalDof(f, [
      [822, [0, 2.02, -3.54], 10],
      [1050, [-0.25, 1.15, -1.65], 10],
      [1380, [6.5, 1.2, -0.2], 9],
      [1930, [9.2, 1.2, 0.0], 6],
    ]);
  },
  moodAt: (f) =>
    evalMood(f, [
      [0, 0.35, 0.65, 0],
      [40, 0.25, 0.75, 0],
      [821, 0.28, 0.72, 0],
      [822, 0.35, 0.65, 0],
      [1300, 0.15, 0.25, 0.60],
      [1930, 0.10, 0.20, 0.70],
    ]),
  keyOverrideAt: (f) =>
    f < 822
      ? { keyPos: [2.8, 5.1, 3.6], keyColor: "#ffe6b8", keyIntensity: 1.05, hemiIntensity: 0.72, ambientLift: [0.30, 0.28, 0.24], envIntensity: 0.78 }
      : f < 1260
        ? { keyPos: [-2.2, 3.9, 2.2], keyColor: "#ffe2aa", keyIntensity: 1.08, hemiIntensity: 0.75, ambientLift: [0.32, 0.30, 0.26], envIntensity: 0.78 }
        : { keyColor: "#8cb4f5", keyIntensity: 1.15, hemiIntensity: 0.65, ambientLift: [0.24, 0.25, 0.32], envIntensity: 0.92 },
  actorsAt: (f): ActorFrame[] => {
    if (f >= 3 && f < 822) {
      const lx = evalPath(f, [
        [3, 0.0, 0.25],
        [360, -0.55, 0.10],
        [520, 0.55, 0.10],
        [720, -1.25, -0.65], // Step gracefully aside before portrait portal zoom
        [821, -1.35, -0.85],
      ]);
      const walkA = (f > 220 && f < 560) || (f > 600 && f < 720);
      const dA = (Math.abs(lx.x) + Math.abs(lx.z - 0.25)) * 0.85;
      return [{
        id: "lead",
        world: "w1_cemetery",
        outfit: LEAD_MINDDOODLER,
        pos: [lx.x, 0.02, lx.z],
        mode: walkA ? "walk" : "stand",
        prop: "none",
        expr: Math.sin(f * 0.20) > 0.25 ? "curious" : "determined",
        talk: true,
        facing: f < 460 ? -1 : f < 680 ? 1 : 0,
        look: f < 460 ? -0.45 : f < 680 ? 0.45 : 0,
        headTilt: !walkA ? 0.05 * Math.sin(f * 0.04) : 0,
        phase: walkA ? dA : 0,
        blink: f % 130 < 4,
        seed: 8,
      }];
    }
    if (f >= 822) {
      const lp = evalPath(f, [
        [822, 0.75, -0.55],
        [1080, 1.45, -0.25],
        [1420, 6.25, -0.15],
        [1930, 8.15, 0.10],
      ]);
      const w = f > 1080 && f < 1480;
      const dB = Math.abs(lp.x - 0.75) * 0.65;
      const yLift = lp.x < 3.85 ? 0.14 : 0.02; // Loft floor sits at y=0.14, dusk street at y=0
      const openM = f < 1890 && Math.sin(f * 0.20) > 0.25;
      return [{
        id: "lead",
        world: "w6_modern",
        outfit: LEAD_MINDDOODLER,
        pos: [lp.x, yLift, lp.z],
        mode: w ? "walk" : "stand",
        prop: "none",
        expr: f >= 1620 ? (openM ? "smile" : "happy") : (openM ? "curious" : "determined"),
        talk: f < 1890,
        facing: w ? 1 : f < 1050 ? -1 : 0,
        look: w ? 0.4 : f < 1050 ? -0.3 : 0,
        headTilt: !w ? 0.05 * Math.sin(f * 0.04) : 0,
        phase: w ? dB : 0,
        blink: f % 140 < 4,
        seed: 88,
      }];
    }
    return [];
  },
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f < 822) return [];
    const tWalk = smooth01(clamp01((f - 1320) / 480));
    return [
      {
        id: "mod_rich_parent",
        model: "side_intelligent_woman",
        world: "w6_modern",
        pos: [9.45, 0.12, -2.35], // On illuminated Cafe sidewalk
        yaw: -0.95,
        talk: f < 1550,
      },
      {
        id: "mod_boy_heir",
        model: "side_young_boy",
        world: "w6_modern",
        pos: [7.65 + 1.25 * tWalk, 0.02, -1.65],
        yaw: -0.65,
        walkPhase: tWalk > 0.05 && tWalk < 0.99 ? f * 0.24 : 0,
        strideAmp: tWalk > 0.05 && tWalk < 0.99 ? 0.42 : 0,
      },
      {
        id: "mod_poor_mom",
        model: "side_ordinary_woman",
        world: "w6_modern",
        pos: [9.85, 0.12, 1.95], // Outside illuminated City Bakery
        yaw: -1.15,
      },
      {
        id: "mod_girl_challenger",
        model: "side_young_girl",
        world: "w6_modern",
        pos: [7.25 + 1.15 * tWalk, 0.02, 1.55],
        yaw: -0.75,
        walkPhase: tWalk > 0.05 && tWalk < 0.99 ? f * 0.24 : 0,
        strideAmp: tWalk > 0.05 && tWalk < 0.99 ? 0.42 : 0,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 360 && f < 500) {
      out.push({ kind: "sparkle", world: "w1_cemetery", pos: [-2.2, 0.55, 0.0], t01: clamp01((f - 360) / 140), scale: 0.95 });
    }
    return out;
  },
};
