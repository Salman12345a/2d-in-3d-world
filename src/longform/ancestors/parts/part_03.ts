/**
 * Part 03 (`01:50..02:48`, 1726f) — Scarcity, Failed Hunt, Ankle Injury & Tribal Sharing.
 * Multi-World Switching:
 *   - f=0..233: `w2_camp` (continuous handoff from `PART_02_END` -> food runs out -> hunters leave camp)
 *   - f=234..240: 6f WHIP PAN (`w2_camp -> w3_hunt`)
 *   - f=240..1253: `w3_hunt` (continuous stalk -> gazelles bolt -> slip/injure ankle -> sunset limp)
 *   - f=1254..1260: 6f WHIP PAN (`w3_hunt -> w2_camp` firelit dusk!)
 *   - f=1260..1725: `w2_camp` (continuous firelit sharing -> hands off smoothly into Part 04!)
 */
import {
  TRIBAL_HERO, TRIBAL_HUNTER, TRIBAL_GATHERER, TRIBAL_ELDER,
} from "../shared/toon";
import {
  PartSpec, CamKey, DofKey, MoodKey, PathKey,
  evalCamKeys, evalDofKeys, evalMoodKeys, evalPathXZ,
} from "../shared/types";
import { PART_02_END } from "./part_02";

export const PART_03_FRAMES = 1726;

const CAM_KEYS: CamKey[] = [
  // Continuous exact start matching PART_02_END!
  [0,    PART_02_END.camPos, PART_02_END.camLook, 40],
  [90,   [-2.20, 1.85,  4.80], [-1.60, 1.10,  1.65], 40], // looks down at empty wicker food basket!
  [233,  [-1.90, 1.95,  1.80], [-0.80, 1.35, -3.50], 40], // hunters walking out trail
  // World 3 Hunt (`w3_hunt`) after whip at f=234..240
  [241,  [-1.80, 1.85,  2.60], [-0.40, 1.35, -4.50], 40],
  [410,  [-1.40, 1.65, -4.50], [ 0.20, 1.25,-15.50], 39], // spot gazelles in distance!
  [540,  [-1.85, 1.75, -6.20], [ 2.40, 1.30,-17.50], 40], // gazelles startled & flee east
  [655,  [-1.95, 1.48, -9.20], [ 0.15, 0.90,-13.60], 40], // Hero slips on uneven rocky slope!
  [950,  [-1.85, 1.58, -5.60], [ 0.05, 1.05,-10.20], 40], // Hero limps painfully back at dusk
  [1253, [-2.10, 1.65, -2.50], [-0.15, 1.05, -6.50], 40],
  // Return Whip (`f=1254..1260`) -> Warm Firelit Sharing Camp (`w2_camp`)
  [1261, [-2.85, 1.85,  4.25], [-0.90, 1.30,  0.40], 40],
  [1460, [-2.55, 1.82,  3.95], [-0.35, 1.25,  0.25], 40], // ally brings warm food + sits by fire
  [1725, [-2.30, 1.85,  3.80], [-0.20, 1.28,  0.20], 40],
];

const HERO_W2_LEAVE: PathKey[] = [
  [0,   PART_02_END.heroXZ[0], PART_02_END.heroXZ[1], PART_02_END.crouch01],
  [95,  -1.65, 1.85, 0.35],
  [180, -1.25, 0.40, 0.00],
  [236, -0.80,-3.50, 0.00],
];

const HERO_W3_HUNT: PathKey[] = [
  [238, -0.60, -1.20, 0.00],
  [410, -0.35, -8.20, 0.42], // crouching low behind ambush rocks
  [585, -0.10,-12.50, 0.20], // rushes forward after startled herd
  [648,  0.10,-13.60, 0.72], // smooth crouch slump holding injured ankle!
  [745,  0.05,-11.50, 0.38], // begins limping slowly back
  [1050,-0.15, -7.40, 0.48],
  [1256,-0.20, -6.60, 0.65], // sits exhausted before camp return whip
];

const HERO_W2_RETURN: PathKey[] = [
  [1258,-2.40, 1.65, 0.35],
  [1415,-1.25, 0.95, 0.55], // helped to log beside roaring fire
  [1725,-1.10, 0.85, 0.58],
];

const DOF_KEYS: DofKey[] = [
  [0,    PART_02_END.heroXZ[0] ? [-1.35, 1.35, 1.35] : [0, 1.2, 0], 7],
  [95,   [-1.70, 0.75, 2.05], 11],
  [410,  [ 0.20, 1.20,-17.5],  7],
  [655,  [ 0.10, 0.75,-13.6], 11],
  [1265, [-1.15, 1.20, 0.85],  8],
  [1725, [-0.50, 1.25, 0.40],  8],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.80, 0.20, 0.00],
  [240,  0.55, 0.45, 0.00], // arid heat rising in savanna
  [720,  0.08, 0.88, 0.04], // sunset limp
  [1260, 0.00, 0.72, 0.28], // warm firelit twilight sharing!
  [1725, 0.00, 0.72, 0.28],
];

export const PART_03_END = {
  world: "w2_camp" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  heroXZ: [-1.10, 0.85] as [number, number],
  crouch01: 0.58,
  mood: MOOD_KEYS[MOOD_KEYS.length - 1],
};

export const PART_03_SPEC: PartSpec = {
  id: "part_03",
  totalFrames: PART_03_FRAMES,
  initialWorld: "w2_camp",
  whips: [
    { startFrame: 234, durationFrames: 6, fromWorld: "w2_camp", toWorld: "w3_hunt", dir: "left", strength: 0.16 },
    { startFrame: 1254, durationFrames: 6, fromWorld: "w3_hunt", toWorld: "w2_camp", dir: "right", strength: 0.16 },
  ],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  actorsAt: (f) => {
    const hw2a = evalPathXZ(HERO_W2_LEAVE, f);
    const hw3 = evalPathXZ(HERO_W3_HUNT, f);
    const hw2b = evalPathXZ(HERO_W2_RETURN, f);
    const sharer = evalPathXZ([[1260, 1.8, -0.4], [1370, -0.3, 0.75], [1725, -0.25, 0.75]], f);

    const inHunt = f >= 237 && f < 1257;
    if (inHunt) {
      const hurt = f >= 625;
      return [
        {
          id: "hero",
          world: "w3_hunt",
          outfit: TRIBAL_HERO,
          pos: [hw3.x, 0, hw3.z],
          yaw: hw3.walking ? hw3.yaw : Math.PI,
          mode: hurt && !hw3.walking ? "despair" : hw3.walking ? "walk" : "crouch",
          crouch01: hw3.crouch01,
          prop: "spear",
          phase: hw3.walking ? f * 0.11 : f * 0.04,
          expr: hurt ? "sad" : undefined,
          seed: 10,
        },
        {
          id: "hunter_1",
          world: "w3_hunt",
          outfit: TRIBAL_HUNTER,
          pos: [1.1, 0, -7.8],
          yaw: Math.PI,
          mode: f >= 505 && f < 630 ? "point" : "crouch",
          crouch01: 0.38,
          prop: "spear",
          phase: f * 0.06,
          seed: 44,
        },
      ];
    }

    if (f < 237) {
      return [
        {
          id: "hero",
          world: "w2_camp",
          outfit: TRIBAL_HERO,
          pos: [hw2a.x, 0, hw2a.z],
          yaw: hw2a.walking ? hw2a.yaw : 0.4,
          mode: hw2a.walking ? "walk" : f < 140 ? "shock" : "stand",
          crouch01: hw2a.crouch01,
          prop: f >= 165 ? "spear" : null,
          phase: f * 0.12,
          seed: 10,
        },
        {
          id: "hunter_ally",
          world: "w2_camp",
          outfit: TRIBAL_HUNTER,
          pos: [0.3, 0, -2.5],
          yaw: Math.PI,
          mode: "walk",
          prop: "spear",
          phase: f * 0.12,
          seed: 44,
        },
      ];
    }

    // Returning firelit camp sharing (`f >= 1257`)
    return [
      {
        id: "hero",
        world: "w2_camp",
        outfit: TRIBAL_HERO,
        pos: [hw2b.x, 0, hw2b.z],
        yaw: 0.65,
        mode: hw2b.walking ? "walk" : "rest",
        crouch01: hw2b.crouch01,
        prop: f >= 1450 ? "loaf" : null,
        phase: f * 0.06,
        expr: f >= 1460 ? "smile" : "sad",
        seed: 10,
      },
      {
        id: "food_sharer",
        world: "w2_camp",
        outfit: TRIBAL_GATHERER,
        pos: [sharer.x, 0, sharer.z],
        yaw: -1.2,
        mode: sharer.walking ? "walk" : "offer",
        prop: f < 1445 ? "bread_basket" : null,
        phase: f * 0.12,
        expr: "smile",
        seed: 33,
      },
      {
        id: "camp_elder",
        world: "w2_camp",
        outfit: TRIBAL_ELDER,
        pos: [1.5, 0, -0.9],
        yaw: -0.75,
        mode: "rest",
        crouch01: 0.45,
        phase: f * 0.05,
        talk: f >= 1580,
        seed: 22,
      },
    ];
  },
  fxAt: (f) => f >= 315 && f < 405 ? [{ kind: "sweat", world: "w3_hunt", pos: [-0.15, 1.9, -7.8], t01: ((f - 315) % 24) / 24 }] : [],
};
