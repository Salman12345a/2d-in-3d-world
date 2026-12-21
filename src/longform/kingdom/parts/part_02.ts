/**
 * Part 02 (`01:11..02:13`, `1842f`, `w2_workshop`):
 * 100% Continuous Unbroken Camera Flow inside the Mason's Courtyard & Bank Street:
 *   Milo follows the money into the Stone Workshop -> reveals `builder_mother` wall portrait
 *   & 100-coin Bond -> pans across to `ROYAL BANK` (`five_kingdoms`) -> glides back inside
 *   onto Milo & Builder Daughter -> pushes toward dark back doorway right as Mother speaks!
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { beatPulse, BUILDER_DAUGHTER, MILO_FARMER, recoilEnvelope } from "../shared/cast";

export const PART_02_FRAMES = 1842;

const CAM_KEYS: CamKey[] = [
  // Follow Milo entering Stone Mason's Courtyard toward Workshop Porch (`0..360`)
  [0,    [-4.35, 2.05,  4.85], [-2.25, 1.35, -1.65], 40],
  [210,  [-3.25, 1.88,  2.65], [-2.15, 1.35, -2.45], 39],
  [410,  [-2.15, 1.92,  1.65], [-1.95, 1.85, -4.65], 40],
  // Smooth crane onto `builder_mother` oil portrait & Royal Bond document (`410..880`)
  [540,  [-1.95, 2.32, -0.35], [-1.95, 2.32, -4.85], 38],
  [820,  [-1.65, 2.05,  0.65], [-1.75, 1.55, -3.20], 39],
  // Continuous pan right out across to `ROYAL BANK` & `five_kingdoms` wall map (`880..1360`)
  [1040, [ 1.25, 2.15,  3.25], [ 4.35, 1.85, -1.65], 41],
  [1310, [ 2.85, 2.05,  3.65], [ 4.25, 1.95, -0.85], 40],
  // Glide seamlessly back into Workshop for the family debt dialogue (`1360..1720`)
  [1495, [-0.55, 1.85,  1.75], [-2.10, 1.38, -2.45], 39],
  [1715, [-1.45, 1.82,  1.25], [-2.75, 1.38, -2.85], 39],
  // Dramatic push toward back doorway alcove (`From the back of the workshop came a voice`)
  [1841, [-2.25, 1.80,  0.65], [-4.35, 1.42, -4.65], 38],
];

const DOF_KEYS: DofKey[] = [
  [0,    [-2.15, 1.35, -2.45], 0],
  [1841, [-4.35, 1.42, -4.65], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.84, 0.16, 0.00], // warm afternoon stone courtyard
  [880,  0.76, 0.24, 0.00],
  [1841, 0.65, 0.35, 0.00],
];

const MILO_PATH = [
  [0,    -3.85,  2.15],
  [195,  -2.65, -0.95],
  [1480, -2.65, -0.95],
  [1841, -2.65, -0.95],
] as const;

export const PART_02_END = {
  world: "w2_workshop" as const,
  camPos: CAM_KEYS[CAM_KEYS.length - 1][1],
  camLook: CAM_KEYS[CAM_KEYS.length - 1][2],
  fov: 38,
  miloPos: [-2.65, 0.14, -0.95] as [number, number, number],
  daughterPos: [-1.15, 0.14, -1.35] as [number, number, number],
};

export const PART_02_SPEC: PartSpec = {
  id: "part_02",
  totalFrames: PART_02_FRAMES,
  initialWorld: "w2_workshop",
  whips: [],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: () => ({
    keyPos: [4.5, 9.2, 6.5],
    keyColor: "#ffdfb4",
    keyIntensity: 1.45,
    hemiIntensity: 0.84,
    ambientLift: [0.31, 0.31, 0.30],
    envIntensity: 0.86,
  }),
  actorsAt: (f): ActorFrame[] => {
    const m = evalIntentPath(MILO_PATH, f, 0.3);
    const pointBank = beatPulse(f, 1270, 12, 75, 16);
    const shockWhole = recoilEnvelope(f, 270, 32);
    const lookDoor = beatPulse(f, 1775, 10, 60, 10);

    const mTalk = (f >= 195 && f <= 255) || (f >= 275 && f <= 345) || (f >= 1130 && f <= 1225) || (f >= 1370 && f <= 1455) || (f >= 1720 && f <= 1765);
    const dTalk = (f >= 255 && f <= 274) || (f >= 355 && f <= 920) || (f >= 1245 && f <= 1300) || (f >= 1500 && f <= 1705);

    const dLook: [number, number, number] =
      pointBank > 0.3 ? [4.4, 1.5, -1.5]
      : lookDoor > 0.3 ? [-4.6, 1.4, -4.6]
      : [m.x, 1.35, m.z];

    return [
      {
        id: "milo",
        world: "w2_workshop",
        outfit: MILO_FARMER,
        pos: [m.x, 0, m.z],
        anchor: m.z < 0.2 ? "porch" : "floor",
        yaw: m.walking ? m.yaw : undefined,
        lookAt: m.walking ? undefined : lookDoor > 0.3 ? [-4.6, 1.4, -4.6] : [-1.15, 1.35, -1.35],
        mode: m.walking ? "walk" : f >= 1670 && f < 1775 ? "crouch" : "stand",
        prop: f >= 820 && f < 1100 ? "blueprint" : null,
        talk: mTalk,
        expr: f >= 275 && f < 360 ? "shock" : f >= 1675 && f < 1775 ? "nervous" : "curious",
        tilt: shockWhole * -6,
        phase: m.phase,
        breathe: Math.sin(f * 0.08),
        blink: f % 92 < 4,
        seed: 1,
      },
      {
        id: "daughter",
        world: "w2_workshop",
        outfit: BUILDER_DAUGHTER,
        pos: [-1.15, 0, -1.35],
        anchor: "porch",
        lookAt: dLook,
        mode: pointBank > 0.3 ? "point" : f >= 1495 && f < 1660 ? "count" : "stand",
        prop: f >= 500 && f < 980 ? "blueprint" : null,
        talk: dTalk,
        expr: f >= 1500 ? "smug" : "calm",
        breathe: Math.sin(f * 0.075 + 0.8),
        blink: (f + 22) % 98 < 4,
        seed: 5,
      },
    ];
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 272 && f <= 335) {
      out.push({ kind: "sweat", world: "w2_workshop", pos: [-2.65, 1.78, -0.95], t01: ((f - 272) % 20) / 20, scale: 1.0 });
    }
    return out;
  },
};
