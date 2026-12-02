// Cast choreography for "The Three Fishermen" — UPGRADED V2:
//   Characters ACTIVELY work with props: fishing rods, spatulas, pouches, mugs, fish, nets, pointing.
//   Every shot has purposeful body language: strolling, tilting, waving, interacting.
//
//   - F1 (Pleasure): top hat + navy coat + bright red neck scarf
//   - F2 (Security): ribbed navy knit beanie + grey-blue sweater
//   - F3 (Growth): bright yellow waterproof fisherman hat + yellow rain slicker
//   - Merchant: brown apron & market cap
import * as THREE from "three";
import { Pool, Actor, Fx, Place, FxPlace, CamInfo, Stage, SU } from "../tacoma/cast";
import { Pen, Outfit, Expr, FrontOpts, bodyFront, SKINS, INK, fxBlob, fxStars } from "../tacoma/toon";
import { FPS, FisherState, SHOTS, EMPTY_MORNING_T, F3_IDEA_T, CATCH_20_T, OFFER_JOB_T, COOK_T, SELL_1_T, FEAST_T, F2_SELL_T, CHEST_COIN_T, BUY_GEAR_T } from "./story";

export { Pool, Actor, Fx, SU };
export type { Place, FxPlace, CamInfo, Stage };

const q = (v: number, n = 24) => Math.round(v * n) / n;
const hh = (i: number, k = 1) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const tier = (d: number): [number, number, number] =>
  d < 3.5 ? [1800, 3000, 3.0] : d < 7.0 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

export const F1_OUTFIT: Outfit = {
  jacket: "#243045", pants: "#1c202b", boots: "#181412", hat: "tophat",
  tie: "#d63834", skin: SKINS[0], buttons: "#e8c45a",
};
export const F2_OUTFIT: Outfit = {
  jacket: "#3a4d66", pants: "#2b3545", boots: "#1f1814", hat: "cap", cap: "#2f3d52",
  skin: SKINS[1], buttons: "#d6dde6",
};
export const F3_OUTFIT: Outfit = {
  jacket: "#f5c224", pants: "#395273", boots: "#2a2016", hat: "cap", cap: "#f5c224",
  skin: SKINS[0], buttons: "#fff1a8",
};
export const MERCHANT_OUTFIT: Outfit = {
  jacket: "#7d4f32", pants: "#362d28", boots: "#241913", hat: "cap", cap: "#5e3d28",
  moustache: "#4d3222", skin: SKINS[2], buttons: "#e8c45a", build: "stout",
};

const SUN = new THREE.Vector3(0.5, 0.8, -0.4).normalize();
const tmp = new THREE.Vector3();
const light2D = (cam: CamInfo) => Math.round(Math.atan2(-SUN.y, SUN.dot(cam.right)) / (Math.PI / 4)) * (Math.PI / 4);

const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-50 * hh(i, 9));
  for (let n = 0; s <= f && n < 300; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(18 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};

/** F1 red scarf loop around collar */
const drawF1Scarf = (p: Pen) => {
  p.poly([[252, 414], [348, 414], [344, 444], [256, 444]], "#d93b34", 4);
  p.poly([[298, 434], [326, 434], [334, 515], [304, 515]], "#d93b34", 4);
};

/** F2 knitted fisherman beanie dome + ribbed brim at y = 250 */
const drawF2Beanie = (p: Pen) => {
  p.g.save();
  p.g.fillStyle = "#344966";
  p.g.strokeStyle = INK;
  p.g.lineWidth = 4.5;
  p.g.beginPath(); p.g.arc(300, 260, 106, Math.PI, Math.PI * 2); p.g.fill(); p.g.stroke();
  p.g.fillStyle = "#283952";
  p.g.beginPath(); p.g.roundRect(190, 238, 220, 34, 14); p.g.fill(); p.g.stroke();
  for (let x = 212; x <= 388; x += 22) {
    p.g.beginPath(); p.g.moveTo(x, 240); p.g.lineTo(x, 270); p.g.stroke();
  }
  p.g.restore();
};

/** F3 bright yellow fisherman wide-brim sou'wester hat + raincoat straps */
const drawF3Slicker = (p: Pen, holdNet = false) => {
  p.g.save();
  p.g.fillStyle = "#f5c224";
  p.g.strokeStyle = INK;
  p.g.lineWidth = 4.5;
  p.g.beginPath(); p.g.arc(300, 256, 108, Math.PI, Math.PI * 2); p.g.fill(); p.g.stroke();
  p.g.beginPath(); p.g.ellipse(300, 256, 146, 22, 0, 0, Math.PI * 2); p.g.fill(); p.g.stroke();
  p.g.restore();
  // Bib straps & central zipper stripe
  p.stroke([[266, 448], [266, 585]], 10, "#d49b12");
  p.stroke([[334, 448], [334, 585]], 10, "#d49b12");
  if (holdNet) {
    p.band([[388, 540], [450, 465]], "#7a5228", 10, 2.5, "round");
  }
};

/** Merchant cream butcher apron */
const drawMerchantApron = (p: Pen) => {
  p.poly([[252, 468], [348, 468], [358, 665], [242, 665]], "#f4ebd8", 4);
};

const fishMan = (
  cam: CamInfo, who: "F1" | "F2" | "F3" | "MCH",
  x: number, y: number, z: number, expr: Expr, t: number,
  extra: {
    wave?: number; prop?: FrontOpts["prop"]; facing?: -1 | 0 | 1; scale?: number;
    holdNet?: boolean; mode?: FrontOpts["mode"]; tilt?: number; headTilt?: number;
  } = {},
): Place => {
  const sc = extra.scale ?? 1;
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.15, z)) / sc;
  const [w, h, k] = tier(d);
  const light = light2D(cam);
  const idx = who === "F1" ? 1 : who === "F2" ? 2 : who === "F3" ? 3 : 4;
  const b = lidAt(t, idx);
  const o = who === "F1" ? F1_OUTFIT : who === "F2" ? F2_OUTFIT : who === "F3" ? F3_OUTFIT : MERCHANT_OUTFIT;
  const fac = extra.facing ?? 0;
  const md = extra.mode ?? "stand";
  const tl = extra.tilt ?? 0;
  const ht = extra.headTilt ?? 0;
  return {
    key: `FS|${who}|${expr}|${extra.wave ?? "n"}|${JSON.stringify(extra.prop ?? "n")}|${extra.holdNet ? 1 : 0}|${b}|${light}|${fac}|${md}|${tl}|${ht}`,
    x, y, z, scale: sc, size: [w, h, k],
    draw: (p) => {
      bodyFront(p, o, {
        mode: md, expr, wave: extra.wave, prop: extra.prop, blink: b, light,
        facing: fac, seed: 40 + idx, tilt: tl, headTilt: ht,
      });
      if (who === "F1") drawF1Scarf(p);
      else if (who === "F2") drawF2Beanie(p);
      else if (who === "F3") drawF3Slicker(p, extra.holdNet);
      else drawMerchantApron(p);
    },
  };
};

const fxIdeaNetBoat = (p: Pen) => {
  const g = p.g;
  g.save();
  g.fillStyle = "#ffffff"; g.strokeStyle = "#241726"; g.lineWidth = 8;
  g.beginPath(); g.ellipse(128, 108, 108, 72, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  // Cute net grid + mini boat inside thought cloud
  g.strokeStyle = "#9c6b36"; g.lineWidth = 4;
  g.beginPath(); g.ellipse(90, 108, 28, 24, -0.2, 0, Math.PI * 2); g.stroke();
  g.fillStyle = "#2e6ba6"; g.strokeStyle = "#241726"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(132, 118); g.lineTo(192, 118); g.lineTo(180, 138); g.lineTo(142, 138); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#f5f0e1"; g.beginPath(); g.moveTo(162, 76); g.lineTo(162, 114); g.lineTo(186, 114); g.closePath(); g.fill(); g.stroke();
  g.restore();
};

const fxJobOfferBubble = (p: Pen) => {
  const g = p.g;
  g.save();
  g.fillStyle = "#ffffff"; g.strokeStyle = "#241726"; g.lineWidth = 8;
  g.beginPath(); g.roundRect(14, 24, 228, 130, 34); g.fill(); g.stroke();
  g.fillStyle = "#2e6ba6"; g.strokeStyle = "#241726"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(36, 98); g.lineTo(96, 98); g.lineTo(84, 122); g.lineTo(48, 122); g.closePath(); g.fill(); g.stroke();
  g.fillStyle = "#241726"; g.font = "bold 44px sans-serif"; g.textAlign = "center"; g.fillText("+ $=", 128, 104);
  g.fillStyle = "#62b0e8"; g.beginPath(); g.ellipse(196, 98, 28, 14, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  g.restore();
};

const fxCoinBurst = (p: Pen, k: number) => {
  const g = p.g;
  g.save();
  for (let i = 0; i < 6; i++) {
    const x = 60 + i * 28, y = 180 - 110 * ((k + i * 0.16) % 1);
    g.fillStyle = "#ffd21f"; g.strokeStyle = "#4d320a"; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  g.restore();
};

const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  out.fx.push({
    key: "blob|contact|#6f697a", cw: 128, ch: 128, draw: (p) => fxBlob(p, "#6f697a"),
    x, y: y + 0.02, z, w: 0.9 * sc, h: 0.9 * sc, flat: true, soft: true,
  });
};

export function stage(id: number, t: number, st: FisherState, cam: CamInfo): Stage {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];

  // ---- Shot 1: Hook + Equal 10 Fish Start ----
  // All three fishermen ACTIVELY FISHING with rods — animated cast/reel cycle
  if (s.mode === "hook") {
    const caught = t >= 7.2;
    // Rod animation: gentle cast-reel cycle. Each fisherman has a slightly different phase.
    const rodK1 = caught ? 0.7 : q(0.5 + 0.4 * Math.sin(t * 2.2), 20);         // F1: slow patient cast
    const rodK2 = caught ? 0.6 : q(0.5 + 0.45 * Math.sin(t * 2.8 + 1.2), 20);  // F2: slightly faster rhythm
    const rodK3 = caught ? 0.8 : q(0.5 + 0.35 * Math.sin(t * 3.4 + 2.5), 20);  // F3: eager quicker tempo

    // On catch moment: excited reactions — F1 holds fish trophy, F2 waves, F3 grins and punches air
    if (caught) {
      out.places.push(fishMan(cam, "F1", 1.55, 0, -1.8, "smile", t, { facing: 1, prop: "fish", tilt: -3, mode: "stroll" }));
      out.places.push(fishMan(cam, "F2", 0.0, 0, -1.8, "smile_closed", t, { facing: 0, prop: ["rod", rodK2], wave: q(Math.sin(t * 5), 18) }));
      out.places.push(fishMan(cam, "F3", -1.55, 0, -1.8, "grin", t, { facing: -1, prop: "fish", tilt: -4, mode: "stroll" }));
    } else {
      out.places.push(fishMan(cam, "F1", 1.55, 0, -1.8, "nervous", t, { facing: 1, prop: ["rod", rodK1] }));
      out.places.push(fishMan(cam, "F2", 0.0, 0, -1.8, "nervous", t, { facing: 0, prop: ["rod", rodK2] }));
      out.places.push(fishMan(cam, "F3", -1.55, 0, -1.8, "smile", t, { facing: -1, prop: ["rod", rodK3] }));
    }
    for (const px of [1.55, 0.0, -1.55]) blob(out, px, 0, -1.8);

    // Sparkle stars on the 10-fish catch moment
    if (caught && t < 9.0) {
      const u = Math.min(1, (t - 7.2) / 1.5);
      out.fx.push({ key: `st10|${q(u, 12)}`, cw: 260, ch: 180, draw: (p) => fxStars(p, u), x: 0.0, y: 2.5, z: -1.6, w: 2.2, h: 1.0, soft: true });
    }
    return out;
  }

  // ---- Shot 2: Fisherman 1 (Cook 2 -> Sell 8 -> Feast Spend All -> Next Morning Empty) ----
  if (s.mode === "f1_cycle") {
    if (t >= EMPTY_MORNING_T) {
      // Sad F1 standing alone on pier, slumped posture
      out.places.push(fishMan(cam, "F1", 1.55, 0, -1.8, "stern", t, { facing: 0, tilt: 6, headTilt: 4 }));
      blob(out, 1.55, 0, -1.8);
      return out;
    }
    // Market zone: cooking -> selling -> feasting
    if (t < COOK_T + 0.8) {
      // F1 cooking at campfire with spatula — animated flip cycle
      const spatK = q(0.5 + 0.45 * Math.sin(t * 4.5), 20);
      out.places.push(fishMan(cam, "F1", 3.8, 0, -1.6, "grin", t, { prop: ["spatula", spatK], tilt: -3, mode: "stroll" }));
      out.places.push(fishMan(cam, "MCH", 0.15, 0, -0.4, "smile", t, { facing: 1, mode: "stand" }));
      blob(out, 3.8, 0, -1.6); blob(out, 0.15, 0, -0.4);
    } else if (t < FEAST_T) {
      // F1 at market selling to merchant — animated gestures
      const wv = q(Math.sin(t * 5), 18);
      out.places.push(fishMan(cam, "F1", -0.4, 0, -1.6, "grin", t, { wave: wv, facing: 1, mode: "stroll" }));
      out.places.push(fishMan(cam, "MCH", 0.15, 0, -0.4, "smile", t, { facing: -1, prop: "pouch", mode: "stand" }));
      blob(out, -0.4, 0, -1.6); blob(out, 0.15, 0, -0.4);
      // Coin burst during selling
      if (t >= SELL_1_T && t <= SELL_1_T + 1.8) {
        out.fx.push({ key: `coin|${q(t % 1, 12)}`, cw: 240, ch: 220, draw: (p) => fxCoinBurst(p, (t * 1.4) % 1), x: -0.1, y: 1.6, z: -1.1, w: 1.5, h: 1.4, soft: true });
      }
    } else {
      // F1 feasting — holding mug, laughing, waving
      out.places.push(fishMan(cam, "F1", -3.7, 0, -1.6, "laugh", t, { prop: "mug", wave: q(Math.sin(t * 7), 20), tilt: -2, mode: "stroll" }));
      out.places.push(fishMan(cam, "MCH", 0.15, 0, -0.4, "smile", t, { facing: 1, mode: "stand" }));
      blob(out, -3.7, 0, -1.6); blob(out, 0.15, 0, -0.4);
      // Bigger coin burst during the feast spending spree
      out.fx.push({ key: `coin|${q(t % 1, 12)}`, cw: 240, ch: 220, draw: (p) => fxCoinBurst(p, (t * 1.4) % 1), x: -3.5, y: 1.6, z: -1.1, w: 1.5, h: 1.4, soft: true });
    }
    return out;
  }

  // ---- Shot 3: Fisherman 2 (Cook 2 -> Sell 8 -> Save Chest -> Repeat Routine) ----
  if (s.mode === "f2_cycle") {
    if (t < F2_SELL_T) {
      // F2 cooking at campfire with spatula
      const spatK = q(0.5 + 0.4 * Math.sin(t * 3.8), 20);
      out.places.push(fishMan(cam, "F2", 3.8, 0, -1.6, "smile", t, { prop: ["spatula", spatK], tilt: -2, mode: "stroll" }));
      out.places.push(fishMan(cam, "MCH", 0.15, 0, -0.4, "smile", t, { facing: 1, mode: "stand" }));
      blob(out, 3.8, 0, -1.6); blob(out, 0.15, 0, -0.4);
    } else if (t < CHEST_COIN_T - 0.3) {
      // F2 at market selling — calm, businesslike
      out.places.push(fishMan(cam, "F2", -0.4, 0, -1.6, "smile", t, { facing: 1, mode: "stroll" }));
      out.places.push(fishMan(cam, "MCH", 0.15, 0, -0.4, "smile_closed", t, { facing: -1, prop: "pouch", mode: "stand" }));
      blob(out, -0.4, 0, -1.6); blob(out, 0.15, 0, -0.4);
    } else {
      // F2 at savings chest — bending to put coins in, holding pouch
      out.places.push(fishMan(cam, "F2", -3.8, 0, -1.6, "smile_closed", t, { prop: "pouch", tilt: -6, mode: "stand", facing: 0 }));
      out.places.push(fishMan(cam, "MCH", 0.15, 0, -0.4, "smile", t, { facing: 1, mode: "stand" }));
      blob(out, -3.8, 0, -1.6); blob(out, 0.15, 0, -0.4);
      // Coin burst as money goes into chest
      out.fx.push({ key: `c2|${q(t % 1, 12)}`, cw: 240, ch: 220, draw: (p) => fxCoinBurst(p, (t * 1.2) % 1), x: -4.2, y: 1.4, z: -1.1, w: 1.4, h: 1.3, soft: true });
    }
    return out;
  }

  // ---- Shot 4: Fisherman 3 Idea -> Buys Gear -> Hauls 20 Fish Boat Catch ----
  if (s.mode === "f3_gear") {
    if (t < BUY_GEAR_T - 1.5) {
      // F3 on pier thinking, then gets the idea — head tilt, then excited grin
      const thinking = t < F3_IDEA_T;
      const expr: Expr = thinking ? "nervous" : "grin";
      const ht = thinking ? 6 : 0;
      const tl = thinking ? 3 : -2;
      out.places.push(fishMan(cam, "F3", -1.55, 0, -1.8, expr, t, {
        facing: 1, headTilt: ht, tilt: tl,
        // After idea: excited pointing gesture
        prop: !thinking ? "pointing" : undefined,
        wave: !thinking ? q(Math.sin(t * 6), 20) : undefined,
      }));
      blob(out, -1.55, 0, -1.8);
      if (t >= F3_IDEA_T) {
        out.fx.push({ key: "f3idea", cw: 256, ch: 220, draw: fxIdeaNetBoat, x: -1.55, y: 2.85, z: -1.7, w: 1.65, h: 1.4, soft: true });
      }
      return out;
    }
    if (t < 33.4) {
      // F3 buying gear from merchant — animated handshake/wave, merchant holding pouch
      const wv = q(Math.sin(t * 6), 20);
      out.places.push(fishMan(cam, "F3", -0.5, 0, -1.6, "grin", t, { wave: wv, facing: 1, mode: "stroll" }));
      out.places.push(fishMan(cam, "MCH", 0.4, 0, -0.5, "grin", t, { facing: -1, prop: "pouch", mode: "stroll" }));
      blob(out, -0.5, 0, -1.6); blob(out, 0.4, 0, -0.5);
      return out;
    }
    // Boat deck hauling 20 fish with net! — two-arm net haul animation
    const netK = q(0.3 + 0.4 * Math.sin(t * 3.5), 20); // rhythmic hauling motion
    out.places.push(fishMan(cam, "F3", 0.55, 0.45, 0.1, "laugh", t, {
      prop: ["net", netK], holdNet: true, scale: 1.05, tilt: -6, mode: "stroll",
    }));
    if (t >= CATCH_20_T) {
      const u = Math.min(1, Math.max(0, (t - CATCH_20_T) / 1.1));
      out.fx.push({ key: `st20|${q(u, 12)}`, cw: 260, ch: 180, draw: (p) => fxStars(p, u), x: -0.6, y: 2.3, z: 0.2, w: 1.5, h: 1.0, soft: true });
    }
    return out;
  }

  // ---- Shot 5: Expanding Boat Fleet & Offering Fisherman 1 a Job ----
  if (s.mode === "fleet") {
    if (t < 42.2) {
      // F3 proudly strolling past his growing fleet — confident walk with pointing
      out.places.push(fishMan(cam, "F3", -1.45, 0, -1.6, "grin", t, {
        prop: "pointing", facing: 1, mode: "stroll", tilt: -3,
      }));
      blob(out, -1.45, 0, -1.6);
    } else {
      // F3 offering job to F1 — F3 points at boats, F1 reluctant then accepts
      const accepted = t >= OFFER_JOB_T + 0.6;
      out.places.push(fishMan(cam, "F1", 1.15, 0, -1.6, accepted ? "smile" : "stern", t, {
        facing: -1, tilt: accepted ? -2 : 4, headTilt: accepted ? 0 : 5,
        mode: accepted ? "stroll" : "stand",
      }));
      out.places.push(fishMan(cam, "F3", -1.15, 0, -1.6, "grin", t, {
        prop: "pointing", facing: 1, mode: "stroll",
        wave: q(Math.sin(t * 5), 18),
      }));
      blob(out, 1.15, 0, -1.6); blob(out, -1.15, 0, -1.6);
      out.fx.push({ key: "jobB", cw: 256, ch: 180, draw: fxJobOfferBubble, x: 0.0, y: 2.75, z: -1.5, w: 1.85, h: 1.3, soft: true });
    }
    return out;
  }

  // ---- Shot 6 & Shot 7: Final Explanatory Split & Business Triumph on Sunset Pier ----
  // Characters use subtle stroll mode for natural weight-shift, varied expressions, props
  const isSummary = s.mode === "summary";
  out.places.push(fishMan(cam, "F1", 1.55, 0, -1.8, st.f1HappyJob ? "smile" : "stern", t, {
    facing: 1,
    tilt: st.f1HappyJob ? -2 : 4,
    mode: "stroll",
    // F1 holds mug when happy (got the job), slumps when sad
    prop: st.f1HappyJob ? "mug" : undefined,
  }));
  out.places.push(fishMan(cam, "F2", 0.0, 0, -1.8, "smile_closed", t, {
    facing: 0,
    mode: "stroll",
    prop: "pouch", // F2 always with his savings pouch — the security guy
    tilt: -1,
  }));
  out.places.push(fishMan(cam, "F3", -1.55, 0, -1.8, "laugh", t, {
    facing: -1, scale: 1.06,
    mode: "stroll",
    prop: "pointing", // F3 confidently pointing to his fleet
    wave: q(Math.sin(t * 6), 24),
    tilt: -3,
  }));
  for (const px of [1.55, 0.0, -1.55]) blob(out, px, 0, -1.8);
  return out;
}
