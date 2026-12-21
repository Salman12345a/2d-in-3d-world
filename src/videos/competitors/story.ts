/**
 * Storyboard, Camera Choreography & Living 2D Character Acting for "Competitors"
 * (`src/videos/competitors/story.ts`).
 * Total duration: 1308 frames @ 30fps (43.60 s), synced precisely to `voice/competitors/words_clean.json`.
 */
import {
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

export const TOTAL = 1308;

export const SHOTS = [
  { id: 1, name: "secret_celebration", world: "street", a: 0, b: 112 },
  { id: 2, name: "nobody_understood", world: "street", a: 112, b: 156 },
  { id: 3, name: "paid_advertising", world: "street", a: 156, b: 272 },
  { id: 4, name: "wife_furious", world: "street", a: 272, b: 396 },
  { id: 5, name: "shop2_and_close", world: "street", a: 396, b: 546 },
  { id: 6, name: "lost_everything", world: "street", a: 546, b: 608 },
  { id: 7, name: "enormous_shipment", world: "street", a: 608, b: 704 },
  { id: 8, name: "nowhere_to_store", world: "street", a: 704, b: 782 },
  { id: 9, name: "approach_warehouse", world: "warehouse", a: 782, b: 868 },
  { id: 10, name: "doors_open_shock", world: "warehouse", a: 868, b: 948 },
  { id: 11, name: "merchant_reveal", world: "warehouse", a: 948, b: 984 },
  { id: 12, name: "secret_investment", world: "warehouse", a: 984, b: 1066 },
  { id: 13, name: "rental_income_grew", world: "warehouse", a: 1066, b: 1170 },
  { id: 14, name: "benefited_success", world: "warehouse", a: 1170, b: 1308 },
] as const;

export const WHIPS: WorldWhip[] = [
  { startFrame: 782, durationFrames: 6, fromWorld: "street", toWorld: "warehouse", dir: "right" },
];

const MERCHANT: Outfit = {
  ...LEAD_MINDDOODLER,
  jacket: "#15888d",
  sleeves: "#f5ebd6",
  apron: "#9d7244",
  belt: "#4a2e1b",
  hat: "hair",
  hair: "#734422",
  glasses: true,
};

const COMPETITOR: Outfit = {
  ...SIDE_OUTFITS.wealthyMan,
  jacket: "#b4243b",
  sleeves: "#cb3a52",
  cravat: "#f2ca52",
  hat: "tophat",
  hair: "#61412b",
  moustache: "#4e3325",
};

const WIFE: Outfit = {
  ...SIDE_OUTFITS.intelligentWoman,
  jacket: "#42689c",
  dress: "#355582",
  scarf: "#e8b84b",
  glasses: false,
};

// Continuous vertical 9:16 glides — zero static holds, unobstructed market & warehouse sight-lines
const CAM_KEYS: CamKey[] = [
  // Beat 1a (`0..58`): Rival makes a lively sale at Rival Emporium (`x=+2.55`)
  [0, [2.15, 1.92, 4.45], [2.45, 1.24, -0.65], 50, -0.02],
  [57, [1.35, 1.82, 4.15], [1.95, 1.22, -0.80], 48, 0.01],
  // Beat 1b (`58..112`): Glide left onto Merchant secretly celebrating (`"secretly celebrated"`, `f=67..98`)
  [60, [-1.95, 1.88, 3.85], [-2.55, 1.24, -1.10], 48, 0.02],
  [111, [-2.35, 1.72, 2.55], [-2.60, 1.32, -1.25], 44, -0.01],
  // Beat 2 (`112..156`): Pull out to confused villagers (`"Nobody understood why."`)
  [112, [-0.65, 1.98, 5.25], [-1.15, 1.28, 0.95], 50, -0.02],
  [155, [-0.95, 1.88, 4.65], [-1.25, 1.28, 0.85], 47, 0.01],
  // Beat 3 (`156..272`): Rival empty counter -> Merchant places Big Sale Ad Sign (`f=216+`)
  [156, [2.45, 1.86, 4.25], [2.55, 1.24, -1.10], 49, 0.02],
  [215, [1.85, 1.80, 4.10], [2.15, 1.22, -0.85], 48, -0.01],
  [222, [-0.45, 2.02, 7.05], [0.00, 1.24, 1.25], 54, -0.02],
  [271, [-0.15, 1.94, 6.25], [0.10, 1.24, 1.15], 51, 0.02],
  // Beat 4 (`272..396`): Furious Wife confrontation at Merchant's shop (`"Your own business is dying..."`)
  [272, [-2.05, 1.84, 3.55], [-2.42, 1.26, -0.35], 47, -0.02],
  [334, [-1.98, 1.80, 3.35], [-2.36, 1.32, -0.40], 48, 0.02],
  [395, [-2.05, 1.82, 3.40], [-2.38, 1.30, -0.40], 48, -0.01],
  // Beat 5a (`396..508`): Crowd explodes + Rival opens Shop #2 (`f=445+`)
  [396, [2.85, 2.15, 5.65], [3.55, 1.32, -0.45], 52, 0.02],
  [448, [4.65, 2.15, 5.45], [5.75, 1.38, -0.25], 51, -0.02],
  [507, [5.15, 1.95, 4.45], [6.05, 1.42, -0.20], 47, 0.02],
  // Beat 5b & 6 (`508..608`): Merchant forced to close -> boards up `"CLOSED"` (`f=518`), walks away
  [508, [-2.35, 1.90, 3.65], [-2.65, 1.35, -0.85], 49, -0.02],
  [552, [-1.55, 1.96, 4.95], [-2.45, 1.36, -0.65], 50, 0.01],
  [607, [-1.15, 2.02, 5.45], [-2.15, 1.35, -0.35], 50, -0.02],
  // Beat 7 & 8 (`608..782`): Enormous crate shipment blocks Rival's shop (`f=608..782`)
  [608, [2.65, 2.20, 5.95], [2.75, 1.35, 0.55], 52, 0.02],
  [703, [2.35, 1.98, 5.15], [2.55, 1.26, 0.85], 50, -0.02],
  [781, [2.10, 1.86, 4.65], [2.45, 1.20, 0.85], 48, 0.01],
  // Beat 9 (`782..868` — WAREHOUSE): Desperate Competitor runs across courtyard to grand Storage Warehouse
  [782, [1.55, 2.25, 7.65], [0.05, 1.95, 0.25], 53, -0.02],
  [867, [0.45, 1.92, 5.25], [0.00, 1.78, 0.15], 49, 0.02],
  // Beat 10 (`868..948`): Twin Oak Doors swing open (`f=868..904`) -> glide inside, reverse reaction shot on Competitor
  [868, [0.35, 1.86, 4.85], [0.00, 1.65, -1.25], 49, 0.01],
  [904, [0.10, 1.78, 1.55], [0.00, 1.48, -3.50], 47, -0.01],
  [908, [-0.52, 1.76, -3.15], [0.15, 1.38, -0.55], 49, 0.02],
  [947, [-0.35, 1.70, -2.65], [0.20, 1.38, -0.55], 46, -0.02],
  // Beat 11 (`948..984`): Reveal — `"It was the merchant."` standing behind golden storage desk
  [948, [-0.28, 1.78, -1.85], [0.00, 1.40, -4.65], 45, -0.01],
  [983, [-0.12, 1.72, -2.35], [0.00, 1.42, -4.65], 42, 0.01],
  // Beat 12 (`984..1066`): Pan past stocked storage bays + Property Deed wall art (`"secretly invested his savings"`)
  [984, [-1.45, 2.02, -1.35], [-1.35, 1.65, -5.85], 49, 0.02],
  [1065, [0.85, 1.94, -1.45], [0.45, 1.62, -5.65], 48, -0.02],
  // Beat 13 (`1066..1170`): Rival expansion crates roll into bays & coin stacks rise on desk (`"rental income grew"`)
  [1066, [1.55, 2.02, -0.85], [0.25, 1.35, -3.65], 51, 0.02],
  [1169, [0.65, 1.86, -1.55], [-0.05, 1.34, -3.95], 47, -0.02],
  // Beat 14 (`1170..1308`): Hero closing portrait (`"benefited from his success"`) — framed cleanly above caption zone
  [1170, [-0.36, 1.88, -1.25], [0.00, 1.44, -3.65], 47, -0.02],
  [1308, [-0.12, 1.82, -1.78], [0.00, 1.46, -3.65], 44, 0.01],
];

const DOF_KEYS: DofKey[] = [
  [0, [2.45, 1.25, -0.65], 8],
  [60, [-2.6, 1.3, -1.2], 10],
  [112, [-1.15, 1.28, 0.95], 8],
  [156, [2.55, 1.25, -1.1], 9],
  [222, [0.1, 1.18, 1.15], 8],
  [272, [-2.5, 1.3, -0.45], 11],
  [396, [4.8, 1.35, -0.3], 5],
  [508, [-2.6, 1.35, -0.85], 9],
  [608, [2.65, 1.3, 0.6], 7],
  [704, [2.55, 1.25, 0.6], 10],
  [782, [0.0, 1.65, 0.3], 6],
  [908, [0.55, 1.34, -0.55], 12],
  [948, [0.0, 1.42, -4.65], 11],
  [984, [-0.8, 1.6, -5.6], 7],
  [1066, [0.0, 1.35, -3.9], 7],
  [1170, [0.0, 1.42, -4.15], 10],
];

const MOOD_KEYS: MoodKey[] = [
  [0, 0.84, 0.16, 0.0],     // crisp bright morning market
  [272, 0.72, 0.28, 0.0],   // warm bustling late morning
  [508, 0.30, 0.45, 0.25],  // cool overcast sadness when shop closes
  [608, 0.65, 0.35, 0.0],   // bright crisp morning on enormous shipment
  [782, 0.72, 0.28, 0.0],   // well-lit daylight arrival at grand storage warehouse
  [948, 0.28, 0.72, 0.0],   // warm golden triumph glow inside warehouse
  [1170, 0.32, 0.68, 0.0],  // bright celebratory sunlit ending
];

const PATH_MERCHANT_STREET: PathKey[] = [
  [0, -2.55, -1.75, 0],
  [60, -2.60, -1.35, 0],
  [156, -1.65, 0.85, 0],
  [215, -0.95, 1.65, 0],
  [254, -0.92, 1.62, 0],
  [272, -2.85, -0.35, 0],
  [505, -2.85, -0.35, 0],
  [538, -2.65, 0.65, 0],
  [607, -4.35, 2.25, 0],
];

const PATH_RIVAL_STREET: PathKey[] = [
  [0, 2.55, -1.65, 0],
  [156, 2.55, -1.65, 0],
  [445, 6.08, 0.55, 0],
  [505, 6.08, 0.55, 0],
  [605, 2.55, 1.85, 0],
  [781, 2.35, 2.05, 0],
];

const PATH_RIVAL_WH: PathKey[] = [
  [782, 1.35, 6.25, 0],
  [855, 0.45, 1.75, 0],
  [908, 0.55, -0.55, 0],
  [1066, 0.65, -2.55, 0],
  [1170, 1.35, -3.15, 0],
  [1308, 1.75, -2.45, 0],
];

const PATH_BUYER_RUSH_1: PathKey[] = [[396, -1.5, 2.1, 0], [460, 2.2, 0.4, 0], [540, 5.4, 1.2, 0]];
const PATH_BUYER_RUSH_2: PathKey[] = [[396, 1.2, 3.2, 0], [460, 3.2, 0.8, 0], [540, 6.4, 1.6, 0]];

export function actorsAt(f: number): ActorFrame[] {
  const out: ActorFrame[] = [];
  const breath = Math.sin(f * 0.08);
  const cyc = f * 0.038;

  // --- WORLD: STREET (`0..786`) ---
  if (f <= 786) {
    const m = evalIntentPath(PATH_MERCHANT_STREET, f, 0);
    const r = evalIntentPath(PATH_RIVAL_STREET, f, 0);

    // Merchant in street
    let mMode = m.walking ? "walk" : "stand";
    let mProp: ActorFrame["prop"] = null;
    let mExpr = "calm";
    let mTilt = 0;
    let mAnchor: ActorFrame["anchor"] = f < 130 || (f >= 270 && f <= 525) ? "porch" : "floor";
    let mLookAt: [number, number, number] | undefined = [2.5, 1.3, -1.5];

    if (f < 58) {
      mExpr = "smile";
      mProp = "coin_pouch";
    } else if (f < 112) {
      mMode = "reach";
      mExpr = "grin";
      mTilt = -4;
      mLookAt = [-2.35, 1.5, 2.5];
    } else if (f < 215) {
      mMode = m.walking ? "walk" : "stand";
      mProp = "coinBag";
      mExpr = "determined";
    } else if (f < 272) {
      mMode = "point";
      mProp = "pointing";
      mExpr = "happy";
      mLookAt = [2.4, 1.3, -1.2];
    } else if (f < 396) {
      mMode = "stand";
      mExpr = "calm";
      mLookAt = [-2.05, 1.35, -0.35];
    } else if (f < 518) {
      mMode = "stand";
      mExpr = "neutral";
    } else {
      mMode = m.walking ? "walk" : "slump";
      mProp = "emptyPockets";
      mExpr = "sad";
      mTilt = 7;
    }

    out.push({
      id: "merchant_street",
      world: "street",
      outfit: MERCHANT,
      pos: [m.x, 0, m.z],
      anchor: mAnchor,
      yaw: m.walking ? m.yaw : undefined,
      lookAt: m.walking ? undefined : mLookAt,
      mode: mMode,
      prop: mProp,
      phase: cyc,
      expr: mExpr,
      tilt: mTilt,
      breathe: breath,
      blink: f % 92 < 4,
      seed: 10,
    });

    // Competitor in street
    let rMode = r.walking ? "walk" : "stand";
    let rProp: ActorFrame["prop"] = null;
    let rExpr = "smug";
    let rTilt = 0;
    const rAnchor: ActorFrame["anchor"] = f < 445 ? "porch" : f < 560 ? "porch" : "floor";
    let rLookAt: [number, number, number] | undefined = [1.8, 1.3, 4.2];
    if (f < 112) {
      rMode = "count";
      rProp = "coinBag";
      rExpr = "grin";
    } else if (f < 215) {
      rMode = "slump";
      rExpr = "nervous";
      rTilt = 5;
    } else if (f < 396) {
      rMode = "stand";
      rExpr = "curious";
      rLookAt = [-0.05, 1.1, 1.75];
    } else if (f < 606) {
      rMode = r.walking ? "walk" : "laugh";
      rProp = "coinBag";
      rExpr = "laugh";
    } else if (f < 704) {
      rMode = "shock";
      rExpr = f < 662 ? "amazed" : "shock";
      rLookAt = [2.6, 1.8, 0.7];
    } else {
      rMode = "despair";
      rExpr = "despair";
      rTilt = -5;
      rLookAt = [2.25, 1.4, 4.1];
    }

    out.push({
      id: "competitor_street",
      world: "street",
      outfit: COMPETITOR,
      pos: [r.x, 0, r.z],
      anchor: rAnchor,
      yaw: r.walking ? r.yaw : undefined,
      lookAt: r.walking ? undefined : rLookAt,
      mode: rMode,
      prop: rProp,
      phase: cyc,
      expr: rExpr,
      tilt: rTilt,
      sweat: f >= 704 ? 1.0 : f >= 156 && f < 215 ? 0.6 : 0,
      blink: f % 88 < 4,
      seed: 14,
    });

    // Wife confronting Merchant (`272..405`)
    if (f >= 270 && f <= 410) {
      const bounce = f >= 320 && f <= 388 ? Math.abs(Math.sin(f * 0.28)) * 0.04 : 0;
      out.push({
        id: "wife",
        world: "street",
        outfit: WIFE,
        pos: [-2.05, bounce, -0.35],
        anchor: "porch",
        lookAt: [-2.85, 1.35, -0.35],
        mode: f >= 320 ? "scowl" : "point",
        prop: f >= 320 ? "pointing" : null,
        expr: "furious",
        talk: f >= 322 && f <= 384,
        headTilt: Math.sin(f * 0.35) * 4,
        tilt: -5,
        seed: 22,
      });
    }

    // Shoppers in Beat 1 (`0..70`) — positioned left so Rival counter stays clearly visible beside her
    if (f < 75) {
      out.push({
        id: "shopper_early",
        world: "street",
        outfit: SIDE_OUTFITS.ordinaryWoman,
        pos: [1.62, 0, 0.55],
        anchor: "floor",
        lookAt: [2.75, 1.35, -1.45],
        mode: "reach",
        prop: "coin_pouch",
        expr: "happy",
        seed: 31,
      });
    }

    // Confused villagers in Beat 2 (`108..162`) + Gossip villagers in Beat 6 (`544..610`)
    if ((f >= 108 && f <= 165) || (f >= 544 && f <= 610)) {
      const lookX = f < 200 ? -2.4 : -3.4;
      out.push(
        { id: "vil1", world: "street", outfit: SIDE_OUTFITS.ordinaryMan, pos: [-1.15, 0, 1.25], anchor: "floor", lookAt: [lookX, 1.3, 1.15], mode: "shock", expr: f < 200 ? "curious" : "sad", headTilt: 6, seed: 34 },
        { id: "vil2", world: "street", outfit: SIDE_OUTFITS.elderlyWoman, pos: [-0.25, 0, 1.65], anchor: "floor", lookAt: [lookX, 1.3, 1.35], mode: "stand", expr: f < 200 ? "curious" : "regretful", headTilt: -5, seed: 35 },
      );
    }

    // Customer crowd responding to the Paid Ad (`225..280`) & Shop #2 Rush (`396..550`)
    if (f >= 225 && f <= 280) {
      out.push(
        { id: "ad_cust1", world: "street", outfit: SIDE_OUTFITS.ordinaryMan, pos: [0.85, 0, 1.45], anchor: "floor", lookAt: [2.55, 1.3, -1.6], mode: "walk", phase: cyc, expr: "eager", seed: 38 },
        { id: "ad_cust2", world: "street", outfit: SIDE_OUTFITS.youngBoy, pos: [1.55, 0, 2.05], anchor: "floor", lookAt: [2.55, 1.3, -1.6], mode: "walk", phase: cyc + 0.4, expr: "happy", seed: 39 },
      );
    }
    if (f >= 396 && f <= 550) {
      const b1 = evalIntentPath(PATH_BUYER_RUSH_1, f, 0);
      const b2 = evalIntentPath(PATH_BUYER_RUSH_2, f, 0);
      out.push(
        { id: "rush1", world: "street", outfit: SIDE_OUTFITS.ordinaryMan, pos: [b1.x, 0, b1.z], anchor: "floor", yaw: b1.yaw, mode: "walk", phase: cyc * 1.15, expr: "eager", seed: 41 },
        { id: "rush2", world: "street", outfit: SIDE_OUTFITS.ordinaryWoman, pos: [b2.x, 0, b2.z], anchor: "floor", yaw: b2.yaw, mode: "walk", phase: cyc * 1.15 + 0.3, expr: "excited", seed: 42 },
      );
    }
  }

  // --- WORLD: WAREHOUSE (`778..1308`) ---
  if (f >= 778) {
    const rw = evalIntentPath(PATH_RIVAL_WH, f, 0);
    let rwMode = rw.walking ? "walk" : "stand";
    let rwExpr = "nervous";
    let rwProp: ActorFrame["prop"] = null;
    let rwLookAt: [number, number, number] | undefined = [0, 1.5, -4.5];
    let rwTilt = 0;

    if (f < 868) {
      rwMode = rw.walking ? "walk" : "crouch";
      rwExpr = "nervous";
      rwTilt = 7;
    } else if (f < 948) {
      rwMode = "shock";
      rwExpr = "shock";
      rwLookAt = [-0.6, 1.5, -3.5];
      rwTilt = -4;
    } else if (f < 1066) {
      rwMode = "stand";
      rwExpr = "amazed";
      rwLookAt = [0, 1.4, -4.85];
    } else if (f < 1170) {
      rwMode = rw.walking ? "walk" : "carry";
      rwProp = "coinBag";
      rwExpr = "strain";
      rwLookAt = [0, 1.4, -4.45];
    } else {
      rwMode = "stand";
      rwExpr = "busy";
      rwProp = "blueprint";
      rwLookAt = [0, 1.4, -4.45];
    }

    out.push({
      id: "competitor_wh",
      world: "warehouse",
      outfit: COMPETITOR,
      pos: [rw.x, 0, rw.z],
      anchor: f >= 904 ? "porch" : "floor",
      yaw: rw.walking ? rw.yaw : undefined,
      lookAt: rw.walking ? undefined : rwLookAt,
      mode: rwMode,
      prop: rwProp,
      phase: cyc * 1.1,
      expr: rwExpr === "busy" ? "determined" : rwExpr,
      tilt: rwTilt,
      sweat: f >= 782 && f <= 948 ? 0.9 : 0,
      seed: 14,
    });

    // Merchant Revealed Inside the Warehouse (`900..1308`)
    const mZ = f < 1170 ? -4.85 : -3.45;
    let mwMode = "stand";
    let mwProp: ActorFrame["prop"] = "blueprint";
    let mwExpr = "proud";
    if (f >= 1066 && f < 1170) {
      mwMode = "count";
      mwProp = "coinBag";
      mwExpr = "happy";
    } else if (f >= 1170) {
      mwMode = "count";
      mwProp = "coinBag";
      mwExpr = "proud";
    }
    out.push({
      id: "merchant_wh",
      world: "warehouse",
      outfit: MERCHANT,
      pos: [0.0, 0, mZ],
      anchor: "porch",
      lookAt: f >= 1170 ? [-0.1, 1.5, -1.8] : [0.45, 1.35, -0.8],
      mode: mwMode,
      prop: mwProp,
      phase: cyc,
      expr: mwExpr,
      breathe: breath,
      blink: f % 90 < 4,
      seed: 10,
    });

    // Expansion Crate Helpers hauling Rival's growing stock inside (`f >= 1066`)
    if (f >= 1066) {
      const haulerWalk = Math.sin((f - 1066) * 0.04) * 1.2;
      out.push(
        { id: "helper1", world: "warehouse", outfit: SIDE_OUTFITS.youngInnovator, pos: [-1.85 + haulerWalk * 0.2, 0, -1.75], anchor: "porch", lookAt: [-1.85, 1.2, -2.55], mode: "walkCarry", prop: "lantern", phase: cyc, expr: "determined", seed: 51 },
        { id: "helper2", world: "warehouse", outfit: SIDE_OUTFITS.ordinaryMan, pos: [2.35 - haulerWalk * 0.25, 0, -1.65], anchor: "porch", lookAt: [1.95, 1.2, -2.45], mode: "work", phase: cyc + 0.4, expr: "happy", seed: 52 },
      );
    }
  }

  return out;
}

export function fxAt(f: number): FxFrame[] {
  const out: FxFrame[] = [];
  if (f >= 64 && f <= 110) {
    out.push({ kind: "sparkle", world: "street", pos: [-2.6, 1.55, -1.3], t01: ((f - 64) % 24) / 24, scale: 1.15 });
  }
  if (f >= 706 && f <= 780) {
    out.push({ kind: "sweat", world: "street", pos: [2.45, 1.65, 2.05], t01: ((f - 706) % 20) / 20, scale: 1.1 });
  }
  if (f >= 908 && f <= 948) {
    out.push({ kind: "sweat", world: "warehouse", pos: [0.55, 1.62, -0.55], t01: ((f - 908) % 20) / 20, scale: 1.05 });
  }
  if (f >= 954 && f <= 1306) {
    const zSpark = f < 1170 ? -4.55 : -3.45;
    out.push({ kind: "sparkle", world: "warehouse", pos: [0.0, 1.52, zSpark], t01: ((f - 954) % 28) / 28, scale: 1.2 });
  }
  return out;
}

export const COMPETITORS_SPEC: PartSpec = {
  id: "competitors",
  totalFrames: TOTAL,
  initialWorld: "street",
  whips: WHIPS,
  camAt: (f) => evalCamKeys(CAM_KEYS, f),
  dofAt: (f) => evalDofKeys(DOF_KEYS, f, evalCamKeys(CAM_KEYS, f).look),
  moodAt: (f) => evalMoodKeys(MOOD_KEYS, f),
  actorsAt,
  fxAt,
  toneMapping: "aces",
  grain: 0.0,
};
