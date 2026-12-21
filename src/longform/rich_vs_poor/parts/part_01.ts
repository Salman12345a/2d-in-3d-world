/**
 * Part 01 (`00:00..00:56`, `1675f`): Twin Ancient Graves Hook -> `whip` (`f=1186..1192`) -> `w2_camp`.
 */
import { PartSpec, evalCam, evalDof, evalMood, evalPath, clamp01, smooth01, ActorFrame, RoleActorFrame, FxFrame } from "../shared/types";
import { LEAD_MINDDOODLER } from "../shared/cast_presets";

export const PART_01_FRAMES = 1675;

const PART_01_WHIPS = [
  { startFrame: 1186, durationFrames: 6, fromWorld: "w1_cemetery", toWorld: "w2_camp", dir: "right" as const, strength: 0.17 },
];

export const PART_01_END = {
  world: "w2_camp" as const,
  camPos: [0.85, 1.68, 3.85] as [number, number, number],
  camLook: [1.15, 0.85, 0.25] as [number, number, number],
  fov: 39,
  mood: { day: 1, golden: 0, twilight: 0 },
  heroX: -0.65,
  heroZ: 1.15,
};

export const PART_01_SPEC: PartSpec = {
  id: "part_01",
  totalFrames: PART_01_FRAMES,
  initialWorld: "w1_cemetery",
  whips: PART_01_WHIPS,
  camAt: (f) => {
    if (f < 1189) {
      return evalCam(f, [
        [0, [0.30, 1.62, 3.25], [-0.95, 0.92, 0.05], 40, 0],
        [135, [0.20, 1.58, 2.85], [-1.35, 0.86, -0.05], 40, 0],
        [360, [-0.15, 1.62, 2.85], [-1.38, 0.86, -0.10], 40, 0],
        [455, [-0.30, 1.58, 2.75], [1.35, 0.86, -0.05], 40, 0],
        [680, [0.15, 1.65, 2.95], [1.35, 0.86, -0.10], 40, 0],
        [940, [0.05, 2.25, 4.15], [0.00, 1.05, -0.45], 41, 0],
        [1188, [-0.30, 1.75, 2.45], [0.00, 1.15, -0.55], 39, 0],
      ]);
    }
    return evalCam(f, [
      [1189, [0.15, 1.88, 4.15], [0.55, 0.88, 0.10], 40, 0],
      [1440, [1.45, 1.75, 3.85], [0.85, 0.85, 0.25], 39, 0],
      [1674, PART_01_END.camPos, PART_01_END.camLook, PART_01_END.fov, 0],
    ]);
  },
  dofAt: (f) => {
    if (f < 1189) {
      return evalDof(f, [
        [0, [-2.2, 0.45, 0.0], 6],
        [180, [-2.2, 0.45, 0.0], 10],
        [470, [2.2, 0.40, 0.0], 10],
        [860, [0.0, 0.85, -0.25], 7],
        [1188, [0.0, 1.15, -0.55], 11],
      ]);
    }
    return evalDof(f, [
      [1189, [0.55, 0.85, 0.25], 8],
      [1674, [1.15, 0.85, 0.25], 10],
    ]);
  },
  keyOverrideAt: (f) =>
    f < 1189
      ? { keyPos: [2.8, 5.1, 3.6], keyColor: "#ffe8bc", keyIntensity: 1.05, hemiIntensity: 0.72, ambientLift: [0.30, 0.28, 0.24], envIntensity: 0.78 }
      : { keyColor: "#ffd498", keyIntensity: 1.35, hemiIntensity: 0.78, ambientLift: [0.28, 0.26, 0.22], envIntensity: 0.85 },
  moodAt: (f) =>
    evalMood(f, [
      [0, 0.15, 0.85, 0],
      [1188, 0.25, 0.75, 0],
      [1190, 1.0, 0.0, 0],
      [1674, 1.0, 0.0, 0],
    ]),
  actorsAt: (f): ActorFrame[] => {
    if (f >= 1190) return [];
    const leadPath = evalPath(f, [
      [0, -0.35, 0.35, 0],
      [150, -0.58, -0.25, 0],
      [360, -0.58, -0.20, 0],
      [520, 0.56, -0.25, 0],
      [820, 0.42, -0.15, 0],
      [1189, 0.0, 0.25, 0],
    ]);
    const walk = (f > 20 && f < 155) || (f > 365 && f < 525) || (f > 860 && f < 1165);
    const look = f < 390 ? -0.45 : f < 780 ? 0.45 : 0.0;
    const facing: -1 | 0 | 1 = f < 390 ? -1 : f < 780 ? 1 : 0;
    const speakOpen = f < 1140 && (Math.sin(f * 0.22) > 0.25);
    const expr =
      f >= 460 && f < 740
        ? (speakOpen ? "gasp" : "shock")
        : f >= 740 && f < 1100
          ? (speakOpen ? "curious" : "determined")
          : (speakOpen ? "curious" : "smile");
    const mode = walk ? "walk" : f < 365 ? "survey" : f >= 460 && f < 740 ? "shock" : "stand";
    const distPhase = (Math.abs(leadPath.x + 0.35) + Math.abs(leadPath.z - 0.35)) * 0.85;
    return [{
      id: "lead",
      world: "w1_cemetery",
      outfit: LEAD_MINDDOODLER,
      pos: [leadPath.x, 0.04, leadPath.z],
      mode,
      prop: f < 365 ? "blueprint" : "none",
      expr,
      talk: true,
      facing,
      look,
      headTilt: !walk ? 0.06 * Math.sin(f * 0.045) : 0,
      phase: walk ? distPhase : 0,
      blink: f % 140 < 4,
      seed: 1,
    }];
  },
  roleActorsAt: (f): RoleActorFrame[] => {
    if (f < 1189) return [];
    const t = clamp01((f - 1189) / 485);
    const px = -2.2 + 1.55 * smooth01(t);
    const walking = t > 0.05 && t < 0.92;
    return [
      {
        id: "camp_ancestor",
        model: "ancestor_prehistoric",
        world: "w2_camp",
        pos: [px, 0.012, PART_01_END.heroZ],
        yaw: 0.45,
        walkPhase: walking ? f * 0.24 : 0,
        strideAmp: walking ? 0.46 : 0,
        headYaw: 0.3 * Math.sin(f * 0.05),
        talk: true,
      },
      {
        id: "camp_woman",
        model: "side_ordinary_woman",
        world: "w2_camp",
        pos: [2.55, 0.012, 1.05],
        yaw: -0.85,
        headYaw: -0.25,
        talk: f > 1420,
      },
      {
        id: "camp_man",
        model: "side_ordinary_man",
        world: "w2_camp",
        pos: [-1.75, 0.012, -0.85],
        yaw: 0.6,
        headYaw: 0.15,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 135 && f < 340) {
      out.push({ kind: "sparkle", world: "w1_cemetery", pos: [-2.2, 0.55, 0.0], t01: clamp01((f - 135) / 205), scale: 1.0 });
    }
    if (f >= 475 && f < 560) {
      out.push({ kind: "sweat", world: "w1_cemetery", pos: [0.58, 1.92, -0.25], t01: clamp01((f - 475) / 85), scale: 0.78 });
    }
    return out;
  },
};
