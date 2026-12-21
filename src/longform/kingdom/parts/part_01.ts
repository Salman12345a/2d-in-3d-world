/**
 * Part 01 (`00:00..01:11`, `2141f`, `w1_bridge`):
 * 100% Continuous Unbroken Camera Flow:
 *   Tollhouse Gallery (`five_kingdoms` curiosity map) -> gliding across stone bridge
 *   to Milo's crooked cart & donkey -> keeper toll argument -> look down at river cracks
 *   & sweep to `ferry_disaster` wall painting -> Milo parks sideways & 100 carts back up!
 */
import {
  evalCamKeys, evalDofKeys, evalIntentPath, evalMoodKeys,
  type ActorFrame, type CamKey, type DofKey, type FxFrame, type MoodKey, type PartSpec,
} from "../../pbr_base/types";
import { beatPulse, BRIDGE_KEEPER, DRIVER_A, DRIVER_B, MILO_FARMER, recoilEnvelope } from "../shared/cast";

export const PART_01_FRAMES = 2141;

const CAM_KEYS: CamKey[] = [
  // Opening curiosity push across Tollhouse Gallery exhibits (`five_kingdoms` -> `wheat_seal` teaser)
  [0,    [ 4.25, 2.38, -2.55], [ 4.30, 2.28, -6.60], 39],
  [230,  [ 5.95, 2.32, -2.25], [ 6.85, 2.25, -6.60], 39],
  // Continuous unbroken crane/glide out onto the bridge as Milo's leaning cart enters from left
  [330,  [ 2.10, 2.55,  4.45], [-2.55, 1.25,  0.15], 42],
  [650,  [-1.10, 2.05,  4.35], [-2.45, 1.15,  0.15], 40],
  // Tracking alongside Milo & Keeper (`Two extra coins per cart`)
  [900,  [ 1.35, 1.92,  4.10], [ 0.55, 1.25,  0.15], 40],
  [1120, [ 1.65, 1.85,  3.75], [ 0.95, 1.25, -0.05], 39],
  // Continuous swoop past bridge parapet (`cracks under arch`) up to `ferry_disaster` painting inside Tollhouse!
  [1245, [ 1.95, 2.35,  3.85], [ 5.85, 2.15, -5.85], 40],
  [1370, [ 4.65, 2.35, -1.85], [ 6.45, 2.25, -6.60], 38],
  // Glide back down onto Keeper checking book (`Exactly what we borrowed`)
  [1515, [ 1.85, 1.92,  3.65], [ 1.20, 1.26,  0.10], 39],
  [1630, [ 1.15, 1.88,  4.15], [ 0.35, 1.24,  0.10], 40],
  // Pull back continuously as Milo parks cart sideways & angry cart drivers queue up behind him!
  [1725, [-1.45, 2.25,  5.65], [-1.35, 1.18, -0.15], 42],
  [1920, [-3.35, 2.55,  6.25], [-2.85, 1.22, -0.15], 42],
  [2140, [-4.15, 2.75,  6.55], [-2.95, 1.22, -0.15], 42],
];

const DOF_KEYS: DofKey[] = [
  [0,    [4.30, 2.28, -6.60], 0],
  [2140, [-2.95, 1.22, -0.15], 0],
];

const MOOD_KEYS: MoodKey[] = [
  [0,    0.88, 0.12, 0.00], // bright crisp morning valley
  [1130, 0.72, 0.28, 0.00], // warm river flashback mood
  [1500, 0.86, 0.14, 0.00],
  [2140, 0.82, 0.18, 0.00],
];

const MILO_PATH = [
  [0,    -5.25, 0.25],
  [640,  -4.65, 0.25],
  [880,  -0.35, 0.25],
  [1625, -0.35, 0.25],
  [1695, -0.85, 0.85],
  [2140, -0.95, 0.85],
] as const;

const DRIVER1_PATH = [
  [1720, -5.85, 0.85],
  [1830, -3.55, 0.75],
  [2140, -3.55, 0.75],
] as const;

export const PART_01_SPEC: PartSpec = {
  id: "part_01",
  totalFrames: PART_01_FRAMES,
  initialWorld: "w1_bridge",
  whips: [],
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  keyOverrideAt: () => ({
    keyPos: [6.0, 10.5, 8.0],
    keyColor: "#ffe9c8",
    keyIntensity: 1.50,
    hemiIntensity: 0.86,
    ambientLift: [0.32, 0.32, 0.30],
    envIntensity: 0.88,
  }),
  actorsAt: (f): ActorFrame[] => {
    const m = evalIntentPath(MILO_PATH, f, Math.PI / 2);
    const d1 = evalIntentPath(DRIVER1_PATH, f, Math.PI / 2);
    const protestLook = beatPulse(f, 975, 10, 80, 14);
    const lookRiver = beatPulse(f, 1130, 14, 150, 16);
    const startle = recoilEnvelope(f, 1600, 28);

    const mExpr =
      f < 900 ? "curious"
      : f < 1035 ? "stern"
      : f < 1540 ? "curious"
      : f < 1630 ? "shock"
      : "determined";

    const mMode = m.walking
      ? "walk"
      : f >= 975 && f < 1040 ? "point"
      : f >= 1630 ? "smug"
      : f >= 1130 && f < 1370 ? "crouch"
      : "stand";

    const keeperTalk = (f >= 925 && f <= 985) || (f >= 1015 && f <= 1105) || (f >= 1410 && f <= 1525) || (f >= 1600 && f <= 1638);
    const kMode = f >= 1555 && f < 1615 ? "inspect" : keeperTalk ? "point" : "stand";
    const kExpr = f >= 1600 && f < 1645 ? "smug" : f >= 1760 ? "annoyed" : "neutral";

    const out: ActorFrame[] = [
      {
        id: "milo",
        world: "w1_bridge",
        outfit: MILO_FARMER,
        pos: [m.x, 0, m.z],
        anchor: "porch",
        yaw: m.walking ? m.yaw : undefined,
        lookAt: m.walking ? undefined : lookRiver > 0.3 ? [0.2, -0.5, 2.5] : [1.85, 1.3, -0.15],
        mode: mMode,
        prop: f >= 1860 ? "blueprint" : null,
        talk: (f >= 965 && f <= 982) || (f >= 1378 && f <= 1405) || (f >= 1555 && f <= 1585),
        expr: mExpr,
        tilt: startle * -6 + protestLook * -3,
        phase: m.phase,
        breathe: Math.sin(f * 0.08),
        blink: f % 94 < 4,
        seed: 1,
      },
      {
        id: "keeper",
        world: "w1_bridge",
        outfit: BRIDGE_KEEPER,
        pos: [1.85, 0, -0.15],
        anchor: "porch",
        lookAt: [m.x, 1.35, m.z],
        mode: kMode,
        prop: f >= 1550 ? "blueprint" : "coin_pouch",
        talk: keeperTalk,
        expr: kExpr,
        breathe: Math.sin(f * 0.075 + 1.1),
        blink: (f + 30) % 102 < 4,
        seed: 2,
      },
    ];

    if (f >= 1720) {
      out.push(
        {
          id: "driver1",
          world: "w1_bridge",
          outfit: DRIVER_A,
          pos: [d1.x, 0, d1.z],
          anchor: "porch",
          yaw: d1.walking ? d1.yaw : undefined,
          lookAt: d1.walking ? undefined : [m.x, 1.35, m.z],
          mode: d1.walking ? "walk" : f >= 1900 ? "point" : "scowl",
          prop: f >= 1875 ? "blueprint" : null,
          expr: f >= 2060 ? "furious" : "stern",
          phase: d1.phase,
          breathe: Math.sin(f * 0.08),
          blink: (f + 12) % 88 < 4,
          seed: 3,
        },
        {
          id: "driver2",
          world: "w1_bridge",
          outfit: DRIVER_B,
          pos: [-4.55, 0, -0.95],
          anchor: "porch",
          lookAt: [m.x, 1.35, m.z],
          mode: f >= 1900 ? "reach" : "stand",
          expr: f >= 1900 ? "eager" : "stern",
          breathe: Math.sin(f * 0.07),
          blink: (f + 45) % 90 < 4,
          seed: 4,
        },
      );
    }

    return out;
  },
  fxAt: (f): FxFrame[] => {
    const out: FxFrame[] = [];
    if (f >= 1605 && f <= 1650) {
      out.push({ kind: "sweat", world: "w1_bridge", pos: [-0.35, 1.78, 0.25], t01: ((f - 1605) % 20) / 20, scale: 1.0 });
    }
    return out;
  },
};
