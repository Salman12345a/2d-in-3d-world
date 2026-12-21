/**
 * Part 01 (`00:00..00:52`, 1568f) — Cold Hook & The Modern Time Bargain (`w1_modern`).
 * Ends with outgoing whip half (`f=1564..1567`) sweeping cleanly into Part 02's prehistoric dawn!
 */
import { MODERN_ALEX, TRIBAL_HUNTER } from "../shared/toon";
import {
  PartSpec, CamKey, DofKey, MoodKey, PathKey,
  evalCamKeys, evalDofKeys, evalMoodKeys, evalPathXZ, smooth01, lerp,
} from "../shared/types";

export const PART_01_FRAMES = 1568;

// Cold hook past blurred coffee mug/books (`z=2.3`) -> Alex in bed (`-3.4, -3.3`) -> open fridge (`3.8, -4.1`)
// -> power outage flicker (`f=305..450`) -> Desk clockwork/hours chart (`0.65, -4.25`) -> window & whip out (`1564..1567`)
const CAM_KEYS: CamKey[] = [
  [0,    [-0.75, 1.48,  3.15], [-2.55, 1.42, -3.20], 40],
  [90,   [-1.15, 1.65,  0.40], [-3.00, 1.55, -3.25], 40],
  [215,  [-0.95, 1.72, -0.35], [-2.10, 1.50, -3.40], 40],
  [280,  [ 1.35, 1.78, -0.55], [ 2.70, 1.55, -3.75], 40],
  [445,  [ 1.95, 1.72, -0.95], [ 3.05, 1.48, -3.85], 39],
  [650,  [-0.15, 1.95, -0.80], [ 0.45, 2.05, -4.40], 40],
  [980,  [-0.90, 2.10, -1.05], [-0.45, 2.15, -4.55], 40],
  [1215, [ 0.45, 1.92, -1.30], [ 0.65, 1.55, -4.25], 38],
  [1425, [ 1.65, 2.05, -0.85], [ 1.15, 1.65, -3.65], 40],
  [1567, [ 2.10, 2.10, -0.55], [ 1.45, 1.68, -3.45], 40],
];

const HERO_PATH: PathKey[] = [
  [0,   -2.10, -2.55, 0.20],
  [115, -2.05, -2.55, 0.05],
  [225, -1.05, -2.85, 0.00],
  [295,  2.20, -3.20, 0.00], // walks over to open empty fridge!
  [455,  2.15, -3.20, 0.00],
  [650,  0.10, -3.35, 0.00], // turns toward wall tally chart 8/12/16
  [995, -1.10, -3.40, 0.00], // stone-tools poster -> AI desk
  [1220, 0.15, -3.35, 0.00],
  [1430, 0.95, -3.10, 0.00], // closes eyes imagining world without money
  [1567, 1.05, -3.00, 0.00],
];

const DOF_KEYS: DofKey[] = [
  [0,   [-2.40, 1.55, -3.10], 12],
  [220, [-2.30, 1.55, -3.05],  9],
  [280, [ 2.80, 1.50, -3.75],  9],
  [650, [ 0.50, 2.25, -4.60],  7],
  [1215,[ 0.55, 1.55, -4.15], 10],
  [1567,[ 1.05, 1.55, -3.05],  8],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.85, 0.00, 0.15],
  [295,  0.85, 0.00, 0.15],
  [325,  0.15, 0.00, 0.85], // power & light drop cleanly at "electricity is gone"
  [460,  0.15, 0.00, 0.85],
  [540,  0.75, 0.05, 0.20],
  [1380, 0.45, 0.35, 0.20],
  [1567, 0.35, 0.45, 0.20],
];

export const PART_01_SPEC: PartSpec = {
  id: "part_01",
  totalFrames: PART_01_FRAMES,
  initialWorld: "w1_modern",
  // Outgoing 4f of an 8f whip across the seam into Part 02's ancient camp
  whips: [{ startFrame: 1564, durationFrames: 8, fromWorld: "w1_modern", toWorld: "w2_camp", dir: "right", strength: 0.17 }],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  concaveGainAt: () => 0.22,
  actorsAt: (f) => {
    const h = evalPathXZ(HERO_PATH, f);
    const inBed = f < 115;
    const shockedFridge = f >= 290 && f < 465;
    const lostControl = f >= 1230 && f < 1430;
    const mode = inBed ? "rest" : h.walking ? "walk" : shockedFridge ? "shock" : lostControl ? "despair" : "stand";
    const prop = f >= 80 && f < 220 ? "phone" : shockedFridge ? "empty_plate" : null;
    const blink = (f % 118 >= 4 && f % 118 <= 7) || f >= 1455;
    const distWalked = Math.abs(h.x + 2.4) + Math.abs(h.z + 3.1);
    return [
      {
        id: "alex",
        world: "w1_modern",
        outfit: MODERN_ALEX,
        pos: [h.x, 0, h.z],
        yaw: h.walking ? h.yaw : f < 460 ? 0.35 : Math.PI,
        mode,
        crouch01: h.crouch01,
        prop,
        phase: h.walking ? distWalked * 0.9 : f * 0.04,
        headTilt: f >= 470 && f < 645 ? 0.18 * Math.sin(f * 0.09) : 0,
        expr: shockedFridge ? "gasp" : f >= 133 && f < 230 ? "smile" : undefined,
        blink,
        look: lerp(-0.2, 0.25, smooth01((f - 240) / 120)),
        seed: 101,
      },
      // Brief shadow-memory silhouette of ancestor beside stone spear wall at f=995..1140
      ...(f >= 990 && f < 1180 ? [{
        id: "shadow_ancestor",
        world: "w1_modern" as const,
        outfit: TRIBAL_HUNTER,
        pos: [-2.4, 0, -4.35] as [number, number, number],
        yaw: 0.2,
        mode: "work" as const,
        prop: "spear" as const,
        phase: f * 0.08,
        scale: 0.92,
        seed: 202,
      }] : []),
    ];
  },
  fxAt: (f) => f >= 310 && f < 395 ? [{ kind: "sweat", world: "w1_modern", pos: [2.15, 2.05, -3.15], t01: ((f - 310) % 24) / 24, scale: 0.9 }] : [],
};
