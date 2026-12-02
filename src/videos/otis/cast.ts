// Elisha Otis 1854 cast choreography: Elisha Otis hero, rigging assistant with swinging steel axe,
// flanking 1854 Victorian spectators with cue-timed shock/relief/cheer reactions, 1880s passenger cab riders, and 2D VFX.
import * as THREE from "three";
import {
  Pool, Actor, Fx, Place, FxPlace, CamInfo, Stage, SU,
} from "../tacoma/cast";
import {
  Pen, Outfit, Expr, FrontOpts, SideOpts, bodyFront, bodySide, townsfolk, KID, SKINS, INK, mix,
  fxBurst, fxStars, fxRing, fxContact, fxBlob,
} from "../tacoma/toon";
import {
  FPS, CATWALK_Y, CITY_X, ElevState, SHOTS, V3, smooth, clamp01,
  DEMO_SNAP_T, DEMO_HIT_T, MECH_BREAK_T, MECH_LOCK_T, AXE_CUT_T, LIVE_DROP0, LIVE_STOP_T,
} from "./story";

export { Pool, Actor, Fx, SU };
export type { Place, FxPlace, CamInfo, Stage };

const LEAD = 2 / FPS;
const q = (v: number, n = 24) => Math.round(v * n) / n;
const hh = (i: number, k = 1) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const tier = (d: number): [number, number, number] =>
  d < 3.5 ? [1800, 3000, 3.0] : d < 7.0 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

export const OTIS: Outfit = {
  jacket: "#323b4f", pants: "#2b2f3a", boots: "#1e1814", hat: "tophat",
  tie: "#b8363a", moustache: "#4d382b", build: "stout", skin: SKINS[0], buttons: "#e8c45a",
};
export const ASSISTANT: Outfit = {
  jacket: "#b5653f", pants: "#3a3e4c", boots: "#2a201a", hat: "cap", cap: "#4d5563", skin: SKINS[1], buttons: "#d6cab0",
};
const SPECTATORS: Outfit[] = Array.from({ length: 12 }, (_, i) => townsfolk(i));

const SUN = new THREE.Vector3(0.5, 0.8, -0.4).normalize();
const tmp = new THREE.Vector3();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(18 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (
  cam: CamInfo, who: Who, x: number, y: number, z: number,
  fo: FrontOpts, scale = 1, side = false, so: SideOpts = {}, mirror = false,
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const light = light2D(cam, mirror), seed = 100 + who.i;
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror,
    draw: (p) => (side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

/** Rigging assistant drawn with an unmistakable raised curved steel axe angled SCREEN-RIGHT (+x) toward the center rope */
const drawAssistantAxe = (p: Pen, light: number, axeK: number, expr: Expr, blink: number | boolean) => {
  bodyFront(p, ASSISTANT, { mode: "stand", expr, prop: null, blink, light, facing: 1, seed: 77 });
  const k = clamp01(axeK);
  // swing from raised shoulder (-65 deg left-up) horizontally across SCREEN RIGHT (+55 deg) straight through the rope!
  const ang = ((-65 + 120 * k) * Math.PI) / 180;
  const shx = 342, shy = 490;
  const hx = shx + 36 + 24 * Math.sin(ang), hy = shy + 28 - 38 * Math.cos(ang);
  p.stroke([[shx, shy], [shx + 22, shy + 16], [hx, hy]], 12, mix(ASSISTANT.jacket, INK, 0.5));
  p.dot(hx, hy, 12.5, INK);
  const ux = Math.sin(ang), uy = -Math.cos(ang);
  const tx = hx + ux * 124, ty = hy + uy * 124;
  // wooden axe haft
  p.band([[hx - ux * 18, hy - uy * 18], [tx, ty]], "#8a5a34", 11, 3.2, "round");
  // shiny steel curved axe head facing chop direction (+x)
  const nx = uy, ny = -ux;
  p.poly([
    [tx - ux * 22, ty - uy * 22],
    [tx + ux * 6, ty + uy * 6],
    [tx + ux * 22 + nx * 48, ty + uy * 22 + ny * 48],
    [tx - ux * 12 + nx * 54, ty - uy * 12 + ny * 54],
    [tx - ux * 34 + nx * 38, ty - uy * 34 + ny * 38],
  ], "#c8d4e4", 4.5);
  // sharp highlight edge on axe blade
  p.stroke([[tx + ux * 18 + nx * 46, ty + uy * 18 + ny * 46], [tx - ux * 30 + nx * 38, ty - uy * 30 + ny * 38]], 4.5, "#ffffff");
};

const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  out.fx.push({
    key: "blob|contact|#6f697a", cw: 128, ch: 128, draw: (p) => fxBlob(p, "#6f697a"),
    x, y: y + 0.018, z, w: 0.6 * sc, h: 0.45 * sc, flat: true, rot: 0,
  });
};

const sparkBurst = (out: Stage, t: number, t0: number, at: V3, keyTag: string, dur = 0.28, size = 1.1) => {
  const dt = t - t0;
  if (dt < 0 || dt > dur) return;
  const k = dt / dur;
  out.fx.push({
    key: `burst|${keyTag}|${q(k, 12)}`, cw: 240, ch: 240, draw: (p) => fxBurst(p, k),
    x: at[0], y: at[1], z: at[2], w: size, h: size, soft: true,
  });
  out.fx.push({
    key: `ring|${keyTag}|${q(k, 12)}`, cw: 240, ch: 240, draw: (p) => fxRing(p, k),
    x: at[0], y: at[1], z: at[2], w: size * 1.15, h: size * 1.15, soft: true,
  });
};

// Spectator positions tightened around [-4.6..+4.6] so portrait 9:16 framing captures crowd + tower cleanly
const CROWD_SPOTS: [number, number, boolean][] = [
  [-2.4, -4.0, false], [-3.5, -2.8, false], [-4.5, -4.4, true],  [-2.6, -1.5, false],
  [-3.8, -0.6, false], [-4.8, -2.0, false], [-2.5, 1.0, false],  [-3.9, 2.0, true],
  [2.4, -3.8, false],  [3.6, -2.6, false],  [4.6, -4.2, false],  [2.7, -1.2, true],
  [3.9, -0.4, false],  [4.9, -1.8, false],  [2.6, 1.1, false],   [4.0, 2.1, false],
];

export const stage = (id: number, t: number, elev: ElevState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t);

  // ---- Crystal Palace Interior Shots (1..5) ----
  if (s.light === "interior") {
    // Ground spectators in both side wings (calm unless cued by fear, axe cut, or sudden catch relief!)
    const showCrowd = s.mode !== "mech";
    if (showCrowd) {
      const fear = s.mode === "unsafe" && tau >= 13.8 - LEAD && tau < DEMO_HIT_T;
      const shock = (s.mode === "unsafe" && tau >= DEMO_HIT_T - LEAD)
        || (s.mode === "live" && tau >= LIVE_DROP0 - LEAD && tau < LIVE_STOP_T - LEAD);
      const cheer = s.mode === "live" && tau >= LIVE_STOP_T - LEAD;
      const waveNow = s.mode === "hook" || cheer;
      CROWD_SPOTS.forEach(([x, z, isKid], i) => {
        const o = isKid ? KID : SPECTATORS[i % SPECTATORS.length];
        const sc = isKid ? 0.72 : 1.0;
        let expr: Expr = "neutral";
        if (shock) expr = "shock";
        else if (fear) expr = i % 2 ? "nervous" : "pained";
        else if (cheer) expr = i % 3 === 0 ? "laugh" : "grin";
        else if (s.mode === "palace" && i % 4 === 0) expr = "smile";
        const hop = cheer && isKid ? Math.max(0, Math.sin(t * 9 + i)) * 0.16 : 0;
        const wave = waveNow && (shock || cheer || i % 3 === 0) ? q(Math.sin(t * 10 + i), 24) : undefined;
        out.places.push(person(
          cam, { i: i + 10, o, okey: isKid ? "kid" : `sp${i % 12}` },
          x, hop, z,
          { mode: "stand", expr, wave, blink: lidAt(t, i + 10), facing: x < 0 ? 1 : -1 },
          sc,
        ));
        blob(out, x, 0, z, sc);
      });
    }

    // Elisha Otis himself
    if (elev.hasOtis) {
      let expr: Expr = "neutral";
      let wave: number | undefined;
      let prop: FrontOpts["prop"] = null;
      if (s.mode === "hook") {
        expr = "neutral";
      } else if (s.mode === "mech") {
        expr = t < 22.8 ? "smile" : "grin";
        prop = "blueprint";
      } else if (s.mode === "live") {
        if (tau < AXE_CUT_T) { expr = "smile"; wave = tau < 38.5 ? q(Math.sin(t * 6), 24) : undefined; }
        else if (tau < LIVE_STOP_T) expr = "neutral";
        else { expr = "grin"; wave = q(Math.sin(t * 7), 24); }
      }
      out.places.push(person(
        cam, { i: 1, o: OTIS, okey: "otis" },
        -0.35, elev.platY + 0.12, 0.08,
        { mode: "stand", expr, wave, prop, blink: lidAt(t, 1), facing: 1 },
        1.04,
      ));
    }

    // Assistant with swinging axe on the upper timber catwalk in front of the right post (x = 1.85, z = -0.35)
    if (s.mode === "hook" || s.mode === "live") {
      const aExpr: Expr = elev.axeK > 0.4 && elev.axeK < 0.95 ? "stern" : "nervous";
      const light = light2D(cam, false);
      const b = lidAt(t, 2);
      const axX = 1.92, axY = CATWALK_Y, axZ = -0.35;
      const d = cam.pos.distanceTo(tmp.set(axX, axY + 1.2, axZ));
      const [w, h, k] = tier(d);
      out.places.push({
        key: `ASST|${q(elev.axeK, 20)}|${aExpr}|${b}|${light}`,
        x: axX, y: axY, z: axZ, scale: 1.0, size: [w, h, k],
        draw: (p) => drawAssistantAxe(p, light, elev.axeK, aExpr, b),
      });
    }

    // Spark / snap / crash VFX cards
    if (s.mode === "unsafe") {
      sparkBurst(out, tau, DEMO_SNAP_T, [0, elev.platY + 2.5, 0], "usnap", 0.3, 1.3);
      if (elev.crashDust > 0.01) {
        for (const sx of [-1.0, 0, 1.0]) {
          out.fx.push({
            key: `dust|${q(elev.crashDust, 12)}`, cw: 240, ch: 240, draw: (p) => fxBurst(p, 1 - elev.crashDust),
            x: sx, y: 0.7, z: -0.6, w: 2.2, h: 1.8, soft: true,
          });
        }
      }
    }
    if (s.mode === "mech") {
      sparkBurst(out, t, MECH_BREAK_T, [0, elev.platY + 2.8, 0], "mbreak", 0.25, 1.0);
      sparkBurst(out, t, MECH_LOCK_T, [-1.25, elev.platY + 2.45, -0.15], "mlockL", 0.35, 1.1);
      sparkBurst(out, t, MECH_LOCK_T, [1.25, elev.platY + 2.45, -0.15], "mlockR", 0.35, 1.1);
    }
    if (s.mode === "live") {
      sparkBurst(out, t, AXE_CUT_T, [0, elev.platY + 2.95, 0], "lcut", 0.3, 1.25);
      sparkBurst(out, t, LIVE_STOP_T, [-1.25, elev.platY + 2.45, -0.15], "llockL", 0.38, 1.3);
      sparkBurst(out, t, LIVE_STOP_T, [1.25, elev.platY + 2.45, -0.15], "llockR", 0.38, 1.3);
      if (t >= LIVE_STOP_T && t <= LIVE_STOP_T + 1.2) {
        const u = clamp01((t - LIVE_STOP_T) / 1.2);
        out.fx.push({
          key: `stars|${q(u, 15)}`, cw: 280, ch: 180, draw: (p) => fxStars(p, u),
          x: -0.35, y: elev.platY + 2.55, z: -0.2, w: 1.3, h: 0.85, soft: true,
        });
      }
    }
    return out;
  }

  // ---- Beat 6: 1880s Practical Brass Passenger Elevator Cab (x = CITY_X) ----
  if (s.mode === "passenger") {
    for (const [i, ox, ex] of [[61, -0.45, "smile"], [62, 0.45, "smile_closed"]] as const) {
      out.places.push(person(
        cam, { i, o: SPECTATORS[i % SPECTATORS.length], okey: `sp${i % 12}` },
        CITY_X + ox, elev.passCabY + 0.14, -1.0,
        { mode: "stand", expr: ex, blink: lidAt(t, i), facing: ox < 0 ? 1 : -1 },
        0.92,
      ));
    }
    return out;
  }

  // ---- Beat 7: Towering Skyscrapers + Rooftop Otis Triumph ----
  const roofY = 16 + 38 * elev.skyGrow;
  out.places.push(person(
    cam, { i: 1, o: OTIS, okey: "otis" },
    CITY_X - 0.35, roofY + 0.12, -1.0,
    { mode: "stand", expr: "grin", wave: q(Math.sin(t * 6), 24), blink: lidAt(t, 1), facing: 1 },
    1.10,
  ));
  if (elev.skyGrow > 0.75) {
    const u = ((t - 55.6) * 0.8) % 1;
    out.fx.push({
      key: `finStars|${q(u, 15)}`, cw: 280, ch: 180, draw: (p) => fxStars(p, u),
      x: CITY_X - 0.6, y: roofY + 2.6, z: -0.3, w: 1.5, h: 0.95, soft: true,
    });
  }
  return out;
};
