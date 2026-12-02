// Cast choreography for "The Engineer Who Froze the Ground":
// Engineer (top hat + dark navy coat + blueprint/pointer), Miners (yellow hard hat + orange safety vest + pickaxe),
// Modern Tunnel Engineers (white hard hat + lime high-vis vest + tablet), and cryo/water/rock VFX cards.
import * as THREE from "three";
import { Pool, Actor, Fx, Place, FxPlace, CamInfo, Stage, SU } from "../tacoma/cast";
import {
  Pen, Outfit, Expr, FrontOpts, SideOpts, bodyFront, bodySide, SKINS, INK, mix,
  fxBurst, fxStars, fxBlob,
} from "../tacoma/toon";
import { FPS, FreezeState, SHOTS, V3, FLOOD_T, PIPE_SEAT_T, ICE_JOIN_T } from "./story";

export { Pool, Actor, Fx, SU };
export type { Place, FxPlace, CamInfo, Stage };

const q = (v: number, n = 24) => Math.round(v * n) / n;
const hh = (i: number, k = 1) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const tier = (d: number): [number, number, number] =>
  d < 3.5 ? [1800, 3000, 3.0] : d < 7.0 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

export const FREEZE_ENG: Outfit = {
  jacket: "#2b364a", pants: "#222632", boots: "#1c1714", hat: "tophat",
  tie: "#b8363a", build: "stout", skin: SKINS[0], buttons: "#e8c45a",
};

const MINER_BASE = (i: number): Outfit => ({
  jacket: i % 2 ? "#e87e24" : "#f08d2e",
  pants: "#3a455a", boots: "#2a201a", hat: "cap", cap: "#f2c12e",
  skin: SKINS[i % SKINS.length], buttons: "#d9e2ec",
});

const MOD_BASE = (i: number): Outfit => ({
  jacket: "#a4db32", pants: "#2c384a", boots: "#20242c", hat: "cap", cap: "#f2f5f8",
  skin: SKINS[(i + 1) % SKINS.length], buttons: "#dbe8ff", glasses: i === 0,
});

const SUN = new THREE.Vector3(0.5, 0.8, -0.4).normalize();
const tmp = new THREE.Vector3();
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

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
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

/** Crisp safety hard-hat brim & chest vest stripes overlay aligned to bodyFront coordinates */
const drawWorkerOverlay = (p: Pen, hardColor: string, vestStripe: string, tool: "none" | "pick" | "pointer" | "tablet", swing = 0) => {
  p.g.save();
  p.g.fillStyle = hardColor;
  p.g.strokeStyle = INK;
  p.g.lineWidth = 4;
  p.g.beginPath(); p.g.arc(300, 256, 106, Math.PI, Math.PI * 2); p.g.fill(); p.g.stroke();
  p.g.beginPath(); p.g.ellipse(300, 258, 126, 18, 0, 0, Math.PI * 2); p.g.fill(); p.g.stroke();
  p.g.restore();

  // High-vis vest stripes properly over chest torso (chin ~425 .. hip ~620)
  p.stroke([[258, 455], [258, 600]], 11, vestStripe);
  p.stroke([[342, 455], [342, 600]], 11, vestStripe);
  p.stroke([[242, 560], [358, 560]], 9, vestStripe);

  if (tool === "pick") {
    const ang = -0.6 + 1.15 * Math.sin(swing * Math.PI);
    const hx = 395, hy = 520;
    const ux = Math.sin(ang), uy = -Math.cos(ang);
    const tx = hx + ux * 115, ty = hy + uy * 115;
    p.band([[hx - ux * 14, hy - uy * 14], [tx, ty]], "#8a5a34", 10, 3, "round");
    const nx = uy, ny = -ux;
    p.stroke([[tx - nx * 46, ty - ny * 46], [tx + nx * 46, ty + ny * 46]], 11, "#7c8ca1");
  } else if (tool === "tablet") {
    p.poly([[360, 510], [438, 500], [446, 575], [368, 585]], "#243040", 4.5);
    p.poly([[368, 517], [430, 509], [436, 567], [374, 575]], "#6de4ff", 2);
  }
};

const drawEngineerPointer = (p: Pen, light: number, expr: Expr, blink: number | boolean, ptAng = -0.45) => {
  bodyFront(p, FREEZE_ENG, { mode: "stand", expr, prop: "blueprint", blink, light, facing: 1, seed: 101 });
  const hx = 408, hy = 515;
  const tx = hx + Math.cos(ptAng) * 145, ty = hy + Math.sin(ptAng) * 145;
  p.band([[hx, hy], [tx, ty]], "#241726", 6, 1.5, "round");
};

const fxCryoMist = (p: Pen, seed: number) => {
  p.g.save();
  for (let i = 0; i < 6; i++) {
    const x = 60 + ((seed * 37 + i * 33) % 140), y = 75 + ((seed * 19 + i * 27) % 110);
    const r = 32 + (i % 3) * 16;
    const gr = p.g.createRadialGradient(x, y, 4, x, y, r);
    gr.addColorStop(0, "rgba(185, 248, 255, 0.72)");
    gr.addColorStop(0.55, "rgba(120, 224, 255, 0.36)");
    gr.addColorStop(1, "rgba(120, 224, 255, 0)");
    p.g.fillStyle = gr;
    p.g.beginPath(); p.g.arc(x, y, r, 0, Math.PI * 2); p.g.fill();
  }
  p.g.restore();
};

const fxSplashJet = (p: Pen, phase: number) => {
  p.g.save();
  for (let i = 0; i < 8; i++) {
    const a = -0.9 + i * 0.25 + 0.15 * Math.sin(phase * 6 + i);
    const x = 128 + Math.sin(a) * (35 + 48 * ((phase + i * 0.13) % 1));
    const y = 210 - Math.cos(a) * (40 + 110 * ((phase + i * 0.13) % 1));
    p.g.fillStyle = i % 2 ? "#8fe6ff" : "#35b4e8";
    p.g.beginPath(); p.g.arc(x, y, 10 + (i % 3) * 5, 0, Math.PI * 2); p.g.fill();
  }
  p.g.restore();
};

const fxQuestionBubble = (p: Pen) => {
  p.g.save();
  p.g.fillStyle = "#ffffff";
  p.g.strokeStyle = "#241726";
  p.g.lineWidth = 8;
  p.g.beginPath(); p.g.ellipse(128, 105, 84, 58, 0, 0, Math.PI * 2); p.g.fill(); p.g.stroke();
  p.g.fillStyle = "#241726";
  p.g.font = "bold 76px sans-serif";
  p.g.textAlign = "center";
  p.g.textBaseline = "middle";
  p.g.fillText("?", 128, 110);
  p.g.restore();
};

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

const minerPlace = (
  cam: CamInfo, idx: number, x: number, y: number, z: number,
  expr: Expr, t: number, tool: "none" | "pick" = "none", wave?: number, scale = 0.96, facing: -1 | 0 | 1 = 0,
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z)) / scale;
  const [w, h, k] = tier(d);
  const light = light2D(cam, false);
  const b = lidAt(t, idx + 10);
  const o = MINER_BASE(idx);
  const sw = tool === "pick" ? q((t * 1.4 + idx * 0.35) % 1, 16) : 0;
  return {
    key: `MN|${idx}|${expr}|${tool}|${sw}|${wave ?? "n"}|${b}|${light}|${facing}`,
    x, y, z, scale, size: [w, h, k],
    draw: (p) => {
      bodyFront(p, o, { mode: "stand", expr, wave, blink: b, light, facing, seed: 200 + idx });
      drawWorkerOverlay(p, "#f3bd28", "#fff099", tool, sw);
    },
  };
};

const modEngPlace = (
  cam: CamInfo, idx: number, x: number, y: number, z: number,
  t: number, expr: Expr, facing: -1 | 0 | 1,
): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.1, z));
  const [w, h, k] = tier(d);
  const light = light2D(cam, false);
  const b = lidAt(t, idx + 30);
  const o = MOD_BASE(idx);
  return {
    key: `MD|${idx}|${expr}|${b}|${light}|${facing}`,
    x, y, z, scale: 0.98, size: [w, h, k],
    draw: (p) => {
      bodyFront(p, o, { mode: "stand", expr, blink: b, light, facing, seed: 300 + idx });
      drawWorkerOverlay(p, "#f5f8fc", "#eaff99", idx === 0 ? "tablet" : "none", 0);
    },
  };
};

const blob = (out: Stage, x: number, y: number, z: number, sc = 1) => {
  out.fx.push({
    key: "blob|contact|#6f697a", cw: 128, ch: 128, draw: (p) => fxBlob(p, "#6f697a"),
    x, y: y + 0.02, z, w: 0.9 * sc, h: 0.9 * sc, flat: true, soft: true,
  });
};

export function stage(id: number, t: number, st: FreezeState, cam: CamInfo): Stage {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1];

  // ---- Shot 1: Hook (Surface quarry rim, Engineer + skeptical miners + chiller cryo mist) ----
  if (s.mode === "hook") {
    out.places.push(person(
      cam, { i: 1, o: FREEZE_ENG, okey: "eng" },
      -1.85, 0, -7.2,
      { mode: "stand", expr: t < 2.2 ? "smile" : "grin", prop: "blueprint", blink: lidAt(t, 1), facing: 1 },
      1.04,
    ));
    blob(out, -1.85, 0, -7.2, 1.04);
    out.places.push(minerPlace(cam, 1, -0.45, 0, -7.3, "nervous", t, "none", undefined, 0.96, -1));
    out.places.push(minerPlace(cam, 2, 0.45, 0, -7.2, "stern", t, "none", undefined, 0.95, -1));
    blob(out, -0.45, 0, -7.3); blob(out, 0.45, 0, -7.2);

    if (st.chillerOn > 0.05) {
      for (let i = 0; i < 4; i++) {
        out.fx.push({
          key: `cryo|${Math.floor(t * 6 + i)}`, cw: 240, ch: 220, draw: (p) => fxCryoMist(p, i + Math.floor(t * 4)),
          x: 3.1 + Math.sin(t * 1.8 + i) * 0.6, y: 0.9 + (i % 2) * 0.5, z: -6.4 - i * 0.35,
          w: 2.1 * st.chillerOn, h: 1.7 * st.chillerOn, soft: true,
        });
      }
    }
    return out;
  }

  // ---- Shot 2: Timber Mine Tunnel Dig & Sudden Groundwater Flood ----
  if (s.mode === "flood") {
    const flooded = t >= FLOOD_T;
    out.places.push(minerPlace(cam, 1, -1.6, 0, 2.2, flooded ? "shock" : "stern", t, flooded ? "none" : "pick", flooded ? q(Math.sin(t * 14), 20) : undefined, 0.98, 1));
    out.places.push(minerPlace(cam, 2, 0.2, 0, 4.1, flooded ? "pained" : "stern", t, flooded ? "none" : "pick", flooded ? q(Math.sin(t * 12 + 1), 20) : undefined, 0.96, -1));
    out.places.push(minerPlace(cam, 3, 1.7, 0, 2.4, flooded ? "shock" : "nervous", t, "none", flooded ? q(Math.sin(t * 15 + 2), 20) : undefined, 0.95, -1));
    for (const [mx, mz] of [[-1.6, 2.2], [0.2, 4.1], [1.7, 2.4]]) blob(out, mx, 0, mz);

    if (st.floodBurst > 0.05) {
      const ph = (t * 2.2) % 1;
      for (const sx of [-1.2, 0.0, 1.3]) {
        out.fx.push({
          key: `jet|${q(ph, 12)}`, cw: 256, ch: 256, draw: (p) => fxSplashJet(p, ph),
          x: sx, y: 1.4, z: 3.6, w: 2.6 * st.floodBurst, h: 2.8 * st.floodBurst, soft: true,
        });
      }
    }
    return out;
  }

  // ---- Shot 3: Blueprint Idea -> Pipe Ring Installation -> Cold Machine ----
  if (s.mode === "idea") {
    const ptAng = -0.35 + 0.14 * Math.sin(t * 3.5);
    const dE = cam.pos.distanceTo(tmp.set(-2.3, 1.2, -7.2));
    const [we, he, ke] = tier(dE);
    out.places.push({
      key: `EP|${q(ptAng, 16)}|${lidAt(t, 1)}|${light2D(cam, false)}`,
      x: -2.3, y: 0, z: -7.2, scale: 1.02, size: [we, he, ke],
      draw: (p) => drawEngineerPointer(p, light2D(cam, false), t < 13.8 ? "grin" : "smile", lidAt(t, 1), ptAng),
    });
    out.places.push(minerPlace(cam, 1, 0.4, 0, -7.0, "nervous", t, "none", undefined, 0.96, -1));
    out.places.push(minerPlace(cam, 2, 1.2, 0, -7.2, "nervous", t, "none", undefined, 0.95, -1));
    if (t < 14.3) {
      out.fx.push({ key: "qmark", cw: 256, ch: 200, draw: fxQuestionBubble, x: 0.8, y: 2.55, z: -7.1, w: 1.15, h: 0.9, soft: true });
    }
    // Pipe crew around ring perimeter
    out.places.push(minerPlace(cam, 3, -4.6, 0, -3.2, "smile", t, "none", undefined, 0.92, 1));
    out.places.push(minerPlace(cam, 4, 4.6, 0, -3.0, "smile", t, "none", undefined, 0.92, -1));

    if (st.pipeDropY > 0 && st.pipeDropY < 0.25) {
      out.fx.push({ key: "pseat", cw: 200, ch: 200, draw: (p) => fxBurst(p, (t - (PIPE_SEAT_T - 0.15)) / 0.3), x: 2.3, y: 1.1, z: -4.9, w: 1.8, h: 1.8, soft: true });
    }
    if (st.chillerOn > 0.05) {
      for (let i = 0; i < 6; i++) {
        out.fx.push({
          key: `chill|${Math.floor(t * 7 + i)}`, cw: 240, ch: 220, draw: (p) => fxCryoMist(p, i + Math.floor(t * 5)),
          x: 2.9 + (i - 2.5) * 0.55, y: 0.8 + (i % 3) * 0.4, z: -6.3 + Math.sin(t * 2 + i) * 0.4,
          w: 2.3 * st.chillerOn, h: 1.8 * st.chillerOn, soft: true,
        });
      }
    }
    return out;
  }

  // ---- Shot 4: Above Ground Calm ("nothing seemed to happen") ----
  if (s.mode === "calm") {
    out.places.push(person(
      cam, { i: 1, o: FREEZE_ENG, okey: "eng" },
      -1.2, 0, -6.9,
      { mode: "stand", expr: "smile_closed", prop: "blueprint", blink: lidAt(t, 1), facing: 1 },
      1.02,
    ));
    out.places.push(minerPlace(cam, 1, -0.05, 0, -6.7, "nervous", t, "none", undefined, 0.96, -1));
    out.places.push(minerPlace(cam, 2, 0.9, 0, -6.9, "stern", t, "none", undefined, 0.96, -1));
    out.fx.push({ key: "qcalm", cw: 256, ch: 200, draw: fxQuestionBubble, x: 0.45, y: 2.55, z: -6.8, w: 1.05, h: 0.82, soft: true });
    blob(out, -1.2, 0, -6.9); blob(out, -0.05, 0, -6.7); blob(out, 0.9, 0, -6.9);
    return out;
  }

  // ---- Shot 5: Underground Macro Ice Crystallization ----
  if (s.mode === "macro") {
    if (Math.abs(t - ICE_JOIN_T) < 0.45) {
      const u = Math.max(0, Math.min(1, (t - ICE_JOIN_T + 0.15) / 0.6));
      for (const sx of [-1.2, 1.2]) {
        out.fx.push({
          key: `locksp|${q(u, 15)}`, cw: 260, ch: 200, draw: (p) => fxStars(p, u),
          x: sx, y: 3.1, z: 0.2, w: 1.8, h: 1.2, soft: true,
        });
      }
    }
    return out;
  }

  // ---- Shot 6: Safe Excavation Inside Ice Wall -> Split Problem/Protection Board ----
  if (s.mode === "fortress") {
    if (!st.splitMode) {
      out.places.push(minerPlace(cam, 1, -2.0, 0, 0.8, "grin", t, "pick", undefined, 0.98, 1));
      out.places.push(minerPlace(cam, 2, 0.1, 0, 1.8, "laugh", t, "none", q(Math.sin(t * 7), 20), 0.95, 0));
      out.places.push(minerPlace(cam, 3, 2.0, 0, 0.6, "grin", t, "pick", undefined, 0.96, -1));
      blob(out, -2.0, 0, 0.8); blob(out, 0.1, 0, 1.8); blob(out, 2.0, 0, 0.6);
      out.places.push(person(
        cam, { i: 1, o: FREEZE_ENG, okey: "eng" },
        -0.4, 4.3, 3.6,
        { mode: "stand", expr: "grin", wave: q(Math.sin(t * 5), 20), prop: "blueprint", blink: lidAt(t, 1), facing: 1 },
        1.0,
      ));
    } else {
      const ptAng = -0.25 + 0.12 * Math.sin(t * 4);
      const dE = cam.pos.distanceTo(tmp.set(-2.2, 1.2, -1.8));
      const [we, he, ke] = tier(dE);
      out.places.push({
        key: `ESP|${q(ptAng, 16)}|${lidAt(t, 1)}|${light2D(cam, false)}`,
        x: -2.2, y: 0, z: -1.8, scale: 1.02, size: [we, he, ke],
        draw: (p) => drawEngineerPointer(p, light2D(cam, false), "grin", lidAt(t, 1), ptAng),
      });
      blob(out, -2.2, 0, -1.8, 1.02);
    }
    return out;
  }

  // ---- Shot 7: Modern Subway Tunnel + Rotating TBM + Glowing Ice Ring ----
  out.places.push(person(
    cam, { i: 1, o: FREEZE_ENG, okey: "eng" },
    -1.45, 0, -0.8,
    { mode: "stand", expr: "grin", wave: q(Math.sin(t * 6), 24), blink: lidAt(t, 1), facing: 1 },
    1.04,
  ));
  blob(out, -1.45, 0, -0.8, 1.04);
  out.places.push(modEngPlace(cam, 0, 1.6, 0, 1.4, t, "smile", -1));
  out.places.push(modEngPlace(cam, 1, 2.5, 0, 2.6, t, "grin", -1));
  blob(out, 1.6, 0, 1.4); blob(out, 2.5, 0, 2.6);
  return out;
}
