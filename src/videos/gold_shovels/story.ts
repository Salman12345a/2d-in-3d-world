/**
 * Storyboard, Camera Choreography & Living 2D Character Acting for "Gold Vs Shovels"
 * (`src/videos/gold_shovels/story.ts`).
 * Total duration: 1245 frames @ 30fps (41.50 s), synced precisely to `voice/gold_shovels/words_clean.json`.
 */
import {
  BROTHER,
  LEAD_MINDDOODLER,
  SIDE_OUTFITS,
  evalCamKeys,
  evalDofKeys,
  evalIntentPath,
  evalMoodKeys,
  type ActorFrame,
  type CamKey,
  type DofKey,
  type FxFrame,
  type MoodKey,
  type Outfit,
  type PartSpec,
  type PathKey,
  type WorldWhip,
} from "../../shorts_pbr";

export const TOTAL = 1245;

export const SHOTS = [
  { id: 1, name: "gold_rush", world: "mountain", a: 0, b: 75 },
  { id: 2, name: "buying_shovels", world: "shop", a: 75, b: 168 },
  { id: 3, name: "brother_laughs", world: "shop", a: 168, b: 313 },
  { id: 4, name: "nobody_bought", world: "shop", a: 313, b: 378 },
  { id: 5, name: "sleep_in_shop", world: "shop", a: 378, b: 472 },
  { id: 6, name: "gold_discovered", world: "mountain", a: 472, b: 555 },
  { id: 7, name: "hundreds_arrive", world: "shop", a: 555, b: 614 },
  { id: 8, name: "nothing_to_dig", world: "mountain", a: 614, b: 694 },
  { id: 9, name: "shovels_sold", world: "shop", a: 694, b: 758 },
  { id: 10, name: "selling_equipment", world: "shop", a: 758, b: 866 },
  { id: 11, name: "empty_pockets", world: "shop", a: 866, b: 1012 },
  { id: 12, name: "successful_biz", world: "shop", a: 1012, b: 1122 },
  { id: 13, name: "everyone_gold", world: "mountain", a: 1122, b: 1172 },
  { id: 14, name: "selling_opportunity", world: "shop", a: 1172, b: 1245 },
] as const;

export const WHIPS: WorldWhip[] = [
  { startFrame: 75, durationFrames: 6, fromWorld: "mountain", toWorld: "shop", dir: "right" },
  { startFrame: 472, durationFrames: 6, fromWorld: "shop", toWorld: "mountain", dir: "left" },
  { startFrame: 555, durationFrames: 6, fromWorld: "mountain", toWorld: "shop", dir: "right" },
  { startFrame: 614, durationFrames: 6, fromWorld: "shop", toWorld: "mountain", dir: "left" },
  { startFrame: 694, durationFrames: 6, fromWorld: "mountain", toWorld: "shop", dir: "right" },
  { startFrame: 1122, durationFrames: 6, fromWorld: "shop", toWorld: "mountain", dir: "left" },
  { startFrame: 1170, durationFrames: 6, fromWorld: "mountain", toWorld: "shop", dir: "right" },
];

const MERCHANT: Outfit = {
  ...LEAD_MINDDOODLER,
  jacket: "#1f7a6e",
  sleeves: "#f5ebd6",
  apron: "#b88248",
  belt: "#4a2e1b",
  hat: "cap",
  cap: "#5c3b22",
  glasses: false,
};

const SMUG_BROTHER: Outfit = {
  ...BROTHER,
  hat: "hair",
  hair: "#6e4226",
  jacket: "#d99b26",
};

// Continuous vertical 9:16 glides — balanced portrait framing keeping characters clear of posts & frame edges
const CAM_KEYS: CamKey[] = [
  // Beat 1 (`0..75`): Mountain rush tracking behind miners running toward mine tunnel
  [0, [0.35, 2.30, 6.2], [-0.15, 1.25, -2.5], 54, 0.02],
  [74, [-0.25, 1.95, 3.8], [-0.25, 1.25, -3.5], 50, -0.02],
  // Beat 2 (`75..168`): Shop porch — merchant stacking shovels clearly visible
  [75, [-1.55, 1.95, 5.4], [-1.75, 1.25, 0.4], 50, -0.02],
  [167, [-1.85, 1.78, 4.1], [-1.75, 1.25, 0.5], 46, 0.01],
  // Beat 3 (`168..313`): Brother laughs ("gold under the ground, pieces of iron?") — BOTH brothers framed!
  [168, [-0.55, 1.90, 5.95], [-0.55, 1.22, 0.80], 50, 0.02],
  [245, [-0.50, 1.84, 5.45], [-0.55, 1.24, 0.80], 48, -0.02],
  [312, [-0.60, 1.88, 5.75], [-0.55, 1.22, 0.75], 49, 0.01],
  // Beat 4 (`313..378`): Empty dusty street & lonely counter ("nobody bought his shovels")
  [313, [-0.1, 1.92, 4.6], [-0.45, 1.28, -2.5], 50, 0],
  [377, [-0.25, 1.82, 2.5], [-0.45, 1.24, -3.1], 48, -0.01],
  // Beat 5 (`378..472`): Inside shop warm twilight ("sleep inside his little shop")
  [378, [0.55, 1.75, -0.8], [1.85, 0.92, -4.4], 48, 0.02],
  [471, [1.05, 1.48, -2.15], [2.15, 0.82, -4.6], 44, -0.01],
  // Beat 6 (`472..555`): Mountain discovery pan glowing gold ("someone had discovered gold!")
  [472, [1.45, 1.75, 2.1], [0.45, 1.12, -1.9], 49, -0.02],
  [554, [1.10, 1.52, 0.85], [0.50, 1.08, -1.7], 44, 0.02],
  // Beat 7 (`555..614`): Boomtown dawn street rush ("Hundreds of people arrived overnight!")
  [555, [0.2, 2.45, 6.8], [0.0, 1.35, 0.2], 54, -0.02],
  [613, [-0.4, 2.05, 5.1], [0.0, 1.35, -0.4], 50, 0.02],
  // Beat 8 (`614..694`): Mountain hard rock helplessness ("nothing to dig with") — all 3 prospectors centered
  [614, [-0.25, 1.88, 3.65], [0.05, 1.12, -2.0], 50, 0.02],
  [693, [0.05, 1.74, 2.85], [0.05, 1.10, -2.0], 46, -0.02],
  // Beat 9 (`694..758`): Within hours every shovel sold — joyful storefront surge
  [694, [-1.35, 1.86, 5.5], [-1.65, 1.26, 0.6], 51, -0.02],
  [757, [-1.65, 1.78, 4.5], [-1.70, 1.28, 0.6], 48, 0.01],
  // Beat 10 (`758..866`): Sweep right across boots, ropes, pickaxes ("boots, ropes, and mining equipment")
  [758, [1.25, 1.85, 5.15], [1.85, 1.16, 0.1], 51, 0.02],
  [865, [1.85, 1.76, 4.45], [1.95, 1.14, 0.2], 48, -0.02],
  // Beat 11 (`866..1012`): Months later defeated miners & brother with empty pockets
  [866, [0.35, 2.05, 6.85], [0.1, 1.24, 2.1], 52, -0.02],
  [1011, [-0.25, 1.88, 5.85], [0.15, 1.24, 2.0], 48, 0.02],
  // Beat 12 (`1012..1122`): Prosperous shopkeeper push-in ("built a successful business")
  [1012, [-0.2, 1.82, 4.9], [-0.1, 1.38, -0.8], 49, -0.01],
  [1121, [-0.08, 1.68, 3.3], [-0.1, 1.44, -0.6], 43, 0.01],
  // Beat 13 (`1122..1170`): Quick contrast — tired miners hammering rocks ("Everyone was searching for gold")
  [1122, [0.8, 1.95, 3.8], [-0.3, 1.22, -2.5], 50, 0.02],
  [1169, [0.35, 1.82, 2.8], [-0.3, 1.22, -2.8], 47, -0.01],
  // Beat 14 (`1170..1245`): Final hero portrait ("He was selling them the opportunity to find it.")
  [1170, [-0.35, 1.80, 4.2], [-0.1, 1.36, 0.2], 46, -0.02],
  [1245, [-0.12, 1.72, 2.95], [-0.05, 1.44, 0.2], 41, 0.01],
];

const DOF_KEYS: DofKey[] = [
  [0, [-0.2, 1.2, -3.0], 4],
  [75, [-1.5, 1.2, 0.5], 8],
  [168, [0.2, 1.3, 0.9], 10],
  [313, [-0.45, 1.2, -3.1], 7],
  [378, [2.15, 0.85, -4.6], 11],
  [472, [0.55, 1.05, -1.7], 12],
  [555, [0.0, 1.3, 0.2], 4],
  [614, [-0.15, 1.1, -2.0], 9],
  [694, [-1.5, 1.3, 0.5], 8],
  [758, [2.2, 1.15, -0.1], 9],
  [866, [0.1, 1.25, 2.3], 9],
  [1012, [-0.1, 1.4, -0.6], 8],
  [1122, [-0.3, 1.2, -2.5], 6],
  [1172, [-0.05, 1.4, 0.2], 10],
];

const MOOD_KEYS: MoodKey[] = [
  [0, 0.35, 0.65, 0.0],     // crisp morning rush
  [75, 0.82, 0.18, 0.0],    // bright morning storefront
  [325, 0.45, 0.45, 0.10],  // late afternoon quiet
  [378, 0.04, 0.16, 0.80],  // cozy lamp-lit twilight inside shop
  [472, 0.06, 0.24, 0.70],  // lantern gold discovery dusk
  [555, 0.20, 0.75, 0.05],  // golden sunrise crowd surge
  [614, 0.70, 0.30, 0.0],   // harsh daylight canyon
  [694, 0.86, 0.14, 0.0],   // bright sunny sellout boom
  [866, 0.18, 0.48, 0.34],  // moody cooling afternoon for defeated miners
  [1012, 0.25, 0.75, 0.0],  // warm golden triumph sunset
  [1122, 0.10, 0.35, 0.55], // contrast diggers dusk
  [1172, 0.18, 0.78, 0.04], // golden closing portrait
];

// Actor motion paths
const PATH_MERCHANT_SHOP: PathKey[] = [
  [75, -2.25, 0.85, 0],
  [125, -1.65, 0.62, 0],
  [310, -1.45, 0.62, 0],
  [335, -0.45, -2.45, 0],
  [380, 1.45, -4.15, 0],
  [405, 2.20, -4.40, 0], // climbs to cot
  [555, -0.45, -1.10, 0],
  [595, -0.55, 0.75, 0],
  [700, -1.35, 0.68, 0],
  [780, 1.45, 0.62, 0],
  [1010, -0.15, 0.68, 0],
  [1245, -0.05, 0.55, 0],
];

const PATH_M1_RUSH: PathKey[] = [[0, -1.0, 1.6, 0], [74, -0.45, -2.6, 0]];
const PATH_M2_RUSH: PathKey[] = [[0, 0.85, 2.1, 0], [74, 0.25, -2.2, 0]];
const PATH_M3_RUSH: PathKey[] = [[0, -0.15, 0.5, 0], [74, -0.35, -3.3, 0]];

const PATH_CROWD_1: PathKey[] = [[555, -3.2, 2.8, 0], [613, 2.2, 2.3, 0]];
const PATH_CROWD_2: PathKey[] = [[555, 2.9, 3.3, 0], [613, -1.8, 2.6, 0]];
const PATH_CROWD_3: PathKey[] = [[555, -1.5, 4.1, 0], [613, 1.1, 1.9, 0]];
const PATH_CROWD_4: PathKey[] = [[555, 1.4, 4.4, 0], [613, -0.9, 3.1, 0]];

const PATH_BROTHER: PathKey[] = [
  [168, 0.35, 0.95, 0],
  [312, 0.35, 0.95, 0],
  [866, 1.35, 2.35, 0],
  [975, 0.45, 2.25, 0],
  [1012, 0.25, 2.25, 0],
];

const PATH_WEARY_1: PathKey[] = [[866, -1.45, 2.55, 0], [1011, 0.85, 2.65, 0]];
const PATH_WEARY_2: PathKey[] = [[866, -0.55, 2.95, 0], [1011, 1.35, 2.95, 0]];

export function actorsAt(f: number): ActorFrame[] {
  const out: ActorFrame[] = [];
  const breath = Math.sin(f * 0.08);
  const cyc = f * 0.038;

  // --- WORLD: MOUNTAIN (`0..75`, `472..555`, `614..694`, `1122..1172`) ---
  if (f < 82) {
    const m1 = evalIntentPath(PATH_M1_RUSH, f, 3.1);
    const m2 = evalIntentPath(PATH_M2_RUSH, f, 3.1);
    const m3 = evalIntentPath(PATH_M3_RUSH, f, 3.1);
    out.push(
      { id: "rush1", world: "mountain", outfit: SIDE_OUTFITS.ordinaryMan, pos: [m1.x, 0, m1.z], anchor: "floor", yaw: m1.yaw, mode: "walk", prop: "pickaxe", phase: cyc, expr: "eager", tilt: 7, seed: 1 },
      { id: "rush2", world: "mountain", outfit: SIDE_OUTFITS.youngInnovator, pos: [m2.x, 0, m2.z], anchor: "floor", yaw: m2.yaw, mode: "walk", prop: "goldPan", phase: cyc + 0.3, expr: "excited", tilt: 6, seed: 2 },
      { id: "rush3", world: "mountain", outfit: SIDE_OUTFITS.skeptic, pos: [m3.x, 0, m3.z], anchor: "floor", yaw: m3.yaw, mode: "walk", prop: "lantern", phase: cyc + 0.6, expr: "greedy", tilt: 8, seed: 3 },
    );
  }
  if (f >= 468 && f <= 562) {
    const bounce = Math.abs(Math.sin(f * 0.24)) * 0.06;
    out.push(
      { id: "finder", world: "mountain", outfit: SIDE_OUTFITS.youngInnovator, pos: [0.55, bounce, -1.55], lookAt: [1.2, 1.5, 0.6], mode: "reach", prop: "goldPan", expr: "amazed", talk: true, headTilt: -6, seed: 4 },
      { id: "onlooker1", world: "mountain", outfit: SIDE_OUTFITS.ordinaryMan, pos: [-0.35, 0, -2.05], anchor: "floor", lookAt: [0.55, 0.9, -1.55], mode: "shock", expr: "shock", headTilt: 5, seed: 5 },
      { id: "onlooker2", world: "mountain", outfit: SIDE_OUTFITS.ordinaryWoman, pos: [1.32, 0, -2.15], anchor: "floor", lookAt: [0.55, 0.9, -1.55], mode: "shock", expr: "surprised", seed: 6 },
    );
  }
  if (f >= 610 && f <= 700) {
    const strainPhase = Math.sin(f * 0.16) * 4;
    out.push(
      { id: "stuck1", world: "mountain", outfit: SIDE_OUTFITS.ordinaryMan, pos: [-0.65, 0, -2.05], anchor: "floor", lookAt: [-1.1, 0.6, -2.2], mode: "crouch", prop: "blistered", expr: "strain", headTilt: strainPhase, sweat: 1, seed: 7 },
      { id: "stuck2", world: "mountain", outfit: SIDE_OUTFITS.skeptic, pos: [0.15, 0, -1.85], anchor: "floor", lookAt: [-0.1, 1.4, 2.0], mode: "despair", prop: "emptyPockets", expr: "despair", sweat: 0.8, seed: 8 },
      { id: "stuck3", world: "mountain", outfit: SIDE_OUTFITS.ordinaryWoman, pos: [0.88, 0, -2.25], anchor: "floor", lookAt: [-0.2, 1.2, 1.5], mode: "slump", expr: "sad", seed: 9 },
    );
  }
  if (f >= 1118 && f <= 1180) {
    out.push(
      { id: "digger1", world: "mountain", outfit: SIDE_OUTFITS.skeptic, pos: [-0.85, 0, -2.55], anchor: "floor", lookAt: [-1.5, 0.9, -3.5], mode: "hammer", prop: "pickaxe", phase: cyc, expr: "strain", tilt: 5, sweat: 1, seed: 10 },
      { id: "digger2", world: "mountain", outfit: SIDE_OUTFITS.ordinaryMan, pos: [0.55, 0, -2.15], anchor: "floor", lookAt: [0.55, 0.6, -2.5], mode: "crouch", prop: "goldPan", expr: "tired", sweat: 0.7, seed: 11 },
    );
  }

  // --- WORLD: SHOP (`75..478`, `555..620`, `694..1128`, `1170..1245`) ---
  if (f >= 72) {
    const m = evalIntentPath(PATH_MERCHANT_SHOP, f, 0);
    const isSleep = f >= 395 && f <= 476;
    const isSelling = f >= 694 && f <= 868;
    const isProud = f >= 1012;

    let mMode = m.walking ? "walk" : "stand";
    let mProp: ActorFrame["prop"] = null;
    let mExpr = "calm";
    let mTilt = 0;
    let mPos: [number, number, number] = [m.x, 0, m.z];
    let mAnchor: ActorFrame["anchor"] = "porch";
    let mLookAt: [number, number, number] | undefined = [0.2, 1.4, 3.8];

    if (f < 168) {
      mMode = m.walking ? "walkCarry" : "stand";
      mProp = f < 135 ? "coinBag" : "shovel";
      mExpr = "determined";
    } else if (f < 313) {
      mMode = "stand";
      mProp = "shovel";
      mExpr = "calm";
      mLookAt = [0.55, 1.35, 1.05];
    } else if (f < 395) {
      mMode = m.walking ? "walk" : "slump";
      mExpr = "weary";
    } else if (isSleep) {
      mPos = [2.25, 0, -4.55];
      mAnchor = "cot";
      mMode = f < 415 ? "bedSit" : "sleep";
      mExpr = "sleep";
      mTilt = -12;
      mLookAt = [1.0, 1.2, -2.5];
    } else if (f >= 555 && f < 620) {
      mMode = "shock";
      mExpr = "surprised";
      mLookAt = [0.2, 1.2, 3.5];
    } else if (isSelling) {
      mMode = m.walking ? "walk" : "reach";
      mProp = f < 758 ? "shovel" : f < 820 ? "boots" : f < 840 ? "rope" : "pickaxe";
      mExpr = "happy";
      mTilt = 4;
    } else if (f >= 866 && f < 1012) {
      mMode = "stand";
      mProp = "coinBag";
      mExpr = "calm";
      mLookAt = [0.5, 1.2, 2.5];
    } else if (isProud) {
      mMode = f >= 1172 ? "count" : "stand";
      mProp = "coinBag";
      mExpr = f >= 1172 ? "proud" : "happy";
    }

    out.push({
      id: "merchant",
      world: "shop",
      outfit: MERCHANT,
      pos: mPos,
      anchor: mAnchor,
      yaw: m.walking ? m.yaw : undefined,
      lookAt: mLookAt,
      mode: mMode,
      prop: mProp,
      phase: cyc,
      expr: mExpr,
      tilt: mTilt,
      breathe: breath,
      blink: f % 95 < 4,
      seed: 12,
    });
  }

  // Brother laughing (`168..313`) & returning with empty pockets (`866..1012`)
  if (f >= 165 && f <= 316) {
    const b = evalIntentPath(PATH_BROTHER, f, -1.6);
    const chuckle = Math.sin(f * 0.45) * 3;
    out.push({
      id: "brother",
      world: "shop",
      outfit: SMUG_BROTHER,
      pos: [b.x, 0, b.z],
      anchor: "porch",
      lookAt: [-1.45, 1.35, 0.62],
      mode: f >= 205 ? "laugh" : "smug",
      prop: "goldPan",
      expr: f >= 180 ? "laugh" : "smug",
      talk: f >= 216 && f <= 302,
      headTilt: -5 + chuckle,
      tilt: -4,
      seed: 14,
    });
  }

  if (f >= 866 && f <= 1015) {
    const b2 = evalIntentPath(PATH_BROTHER, f, -1.6);
    const w1 = evalIntentPath(PATH_WEARY_1, f, 1.6);
    const w2 = evalIntentPath(PATH_WEARY_2, f, 1.6);
    out.push(
      { id: "brother_broke", world: "shop", outfit: SMUG_BROTHER, pos: [b2.x, 0, b2.z], anchor: "floor", yaw: b2.walking ? b2.yaw : undefined, lookAt: [-0.15, 1.35, 0.68], mode: b2.walking ? "walk" : "slump", prop: "emptyPockets", phase: cyc * 0.7, expr: "regretful", tilt: 8, sweat: 0.6, seed: 14 },
      { id: "weary1", world: "shop", outfit: SIDE_OUTFITS.ordinaryMan, pos: [w1.x, 0, w1.z], anchor: "floor", yaw: w1.yaw, mode: "walk", prop: "emptyPockets", phase: cyc * 0.65, expr: "despair", tilt: 10, sweat: 1, seed: 15 },
      { id: "weary2", world: "shop", outfit: SIDE_OUTFITS.skeptic, pos: [w2.x, 0, w2.z], anchor: "floor", yaw: w2.yaw, mode: "walk", prop: "blistered", phase: cyc * 0.65 + 0.4, expr: "pained", tilt: 9, seed: 16 },
    );
  }

  // Boomtown Dawn Rush Crowd (`555..616`)
  if (f >= 554 && f <= 618) {
    const c1 = evalIntentPath(PATH_CROWD_1, f, 1.5);
    const c2 = evalIntentPath(PATH_CROWD_2, f, -1.5);
    const c3 = evalIntentPath(PATH_CROWD_3, f, 1.2);
    const c4 = evalIntentPath(PATH_CROWD_4, f, -1.2);
    out.push(
      { id: "cr1", world: "shop", outfit: SIDE_OUTFITS.ordinaryMan, pos: [c1.x, 0, c1.z], anchor: "floor", yaw: c1.yaw, mode: "walk", phase: cyc * 1.2, expr: "eager", seed: 21 },
      { id: "cr2", world: "shop", outfit: SIDE_OUTFITS.ordinaryWoman, pos: [c2.x, 0, c2.z], anchor: "floor", yaw: c2.yaw, mode: "walk", phase: cyc * 1.2 + 0.25, expr: "excited", seed: 22 },
      { id: "cr3", world: "shop", outfit: SIDE_OUTFITS.wealthyMan, pos: [c3.x, 0, c3.z], anchor: "floor", yaw: c3.yaw, mode: "walk", phase: cyc * 1.2 + 0.5, expr: "greedy", seed: 23 },
      { id: "cr4", world: "shop", outfit: SIDE_OUTFITS.guard, pos: [c4.x, 0, c4.z], anchor: "floor", yaw: c4.yaw, mode: "walk", phase: cyc * 1.2 + 0.75, expr: "determined", seed: 24 },
    );
  }

  // Happy Buyers carrying away shovels, boots, ropes & pickaxes (`694..868`, `1012..1124`)
  if (f >= 694 && f <= 868) {
    const tBuy = (f - 694) / 174;
    out.push(
      { id: "buy1", world: "shop", outfit: SIDE_OUTFITS.ordinaryMan, pos: [-2.35 + tBuy * 0.45, 0, 1.45], anchor: "porch", lookAt: [-0.8, 1.35, 2.2], mode: "walk", prop: "shovel", phase: cyc, expr: "happy", seed: 31 },
      { id: "buy2", world: "shop", outfit: SIDE_OUTFITS.ordinaryWoman, pos: [0.55 + tBuy * 0.8, 0, 1.35], anchor: "porch", lookAt: [1.55, 1.35, 1.8], mode: "walk", prop: f > 795 ? "boots" : "shovel", phase: cyc + 0.3, expr: "excited", seed: 32 },
      { id: "buy3", world: "shop", outfit: SIDE_OUTFITS.youngInnovator, pos: [2.75 - tBuy * 0.3, 0, 2.15], anchor: "floor", lookAt: [1.45, 1.35, 0.62], mode: "stand", prop: f > 820 ? "rope" : "pickaxe", expr: "grin", seed: 33 },
    );
  }
  if (f >= 1012) {
    const stroll = Math.sin((f - 1012) * 0.025) * 1.1;
    out.push(
      { id: "custA", world: "shop", outfit: SIDE_OUTFITS.ordinaryMan, pos: [-1.85 + stroll * 0.5, 0, 1.15], anchor: "porch", lookAt: [-0.15, 1.35, 0.68], mode: "stand", prop: "shovel", expr: "happy", seed: 41 },
      { id: "custB", world: "shop", outfit: SIDE_OUTFITS.ordinaryWoman, pos: [1.65 - stroll * 0.4, 0, 1.10], anchor: "porch", lookAt: [-0.15, 1.35, 0.68], mode: "stand", prop: "boots", expr: "smile", seed: 42 },
    );
  }

  return out;
}

export function fxAt(f: number): FxFrame[] {
  const out: FxFrame[] = [];
  if (f >= 474 && f <= 554) {
    out.push({ kind: "sparkle", world: "mountain", pos: [0.58, 1.05, -1.52], t01: ((f - 474) % 24) / 24, scale: 1.25 });
  }
  if (f >= 1176 && f <= 1244) {
    out.push({ kind: "sparkle", world: "shop", pos: [-0.08, 1.35, 0.65], t01: ((f - 1176) % 30) / 30, scale: 1.1 });
  }
  if (f >= 618 && f <= 692) {
    out.push({ kind: "sweat", world: "mountain", pos: [-0.72, 1.48, -2.0], t01: ((f - 618) % 20) / 20, scale: 1.0 });
  }
  return out;
}

export const GOLD_SHOVELS_SPEC: PartSpec = {
  id: "gold_shovels",
  totalFrames: TOTAL,
  initialWorld: "mountain",
  whips: WHIPS,
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  actorsAt,
  fxAt,
  toneMapping: "aces",
  grain: 0.015,
};
