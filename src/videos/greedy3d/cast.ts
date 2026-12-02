// Cast and 2D effects for "The Farmer and the Golden Goose" (`greedy3d`).
// Keeps all actors & 2D effects strictly on NOINK = 3 with cylindrical Y-billboarding,
// bright sunlit faces (cardShade), custom Goose geometry, active story props, and ground blobs.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, drawGoose,
  FARMER_POOR, FARMER_RICH, MERCHANT, townsfolk,
  fxThoughtGold, fxFeather, fxTear, fxSparkle, fxShadow, fxContact,
  Outfit, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, V3, farmerState, gooseState, eggState, thoughtBubbleAt, feathersAt,
  tearAt, coinSparkleAt, estateProgress, groundAt, moodAt,
} from "./story";
import { LIGHTS, lerpPreset } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- Canvas Pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };

const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class Pool {
  private live = new Map<string, Entry>();
  private free: Entry[] = [];
  private reqs: Req[] = [];

  req(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    const r: Req = { key: `${w}x${h}|${key}`, w, h, k, draw };
    this.reqs.push(r);
    return r;
  }

  flush() {
    const want = new Map<string, Req[]>();
    for (const r of this.reqs) {
      const l = want.get(r.key);
      if (l) l.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, e] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(e);
      }
    }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0];
        const i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, e.w, e.h);
        g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- Sprite Meshes & Geometries ----------------
const blank = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00216;
export const GOOSE_SU = 0.00182;

export const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();

export const GOOSE_GEO = (() => {
  // Goose canvas is 520x520 with sole at y=490 -> bottom resting cleanly at y = 0
  const g = new THREE.PlaneGeometry(520 * GOOSE_SU, 520 * GOOSE_SU);
  g.translate(0, (490 - 260) * GOOSE_SU, 0);
  return g;
})();

const CARD = new THREE.PlaneGeometry(1, 1);

export class Actor {
  mesh: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  r: Req | null = null;

  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY_GEO) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: blank,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  setGeo(kind?: "body" | "goose") {
    const want = kind === "goose" ? GOOSE_GEO : BODY_GEO;
    if (this.mesh.geometry !== want) this.mesh.geometry = want;
  }

  bind() {
    const t = this.r?.tex;
    if (t) {
      this.mat.map = t;
      this.dmat.map = t;
    }
  }
}

export class Fx {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  soft: THREE.MeshBasicMaterial;
  blob: THREE.MeshBasicMaterial;
  r: Req | null = null;

  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  use(soft: boolean) {
    this.mesh.material = soft ? this.soft : this.mat;
  }

  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.needsUpdate = true;
      }
      this.blob.map = t;
      this.mesh.material = this.blob;
      this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t;
      this.soft.map = t;
      this.mesh.renderOrder = 2;
    }
  }
}

// ---------------- Placement & Helpers ----------------
export type Place = {
  key: string;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  scale?: number;
  mirror?: boolean;
  yaw?: number;
  geo?: "body" | "goose";
  roll?: number;
  size?: [number, number, number];
};

export type FxPlace = {
  key: string;
  cw: number;
  ch: number;
  draw: (p: Pen) => void;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  flat?: boolean;
  rot?: number;
  soft?: boolean;
  opacity?: number;
};

export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const hh = (i: number, s = 0) => {
  const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const q = (v: number, n = 60) => Math.round(v * n) / n;
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v, 48) : v));

const personTier = (d: number): [number, number, number] =>
  d < 3.4 ? [1500, 2500, 2.5] : d < 7.0 ? [1080, 1800, 1.8] : d < 16 ? [540, 900, 0.9] : [300, 500, 0.5];

const gooseTier = (d: number): [number, number, number] =>
  d < 3.4 ? [1300, 1300, 2.5] : d < 7.0 ? [936, 936, 1.8] : [520, 520, 1.0];

const tmp = new THREE.Vector3();
const SUN = new THREE.Vector3(0.4, 0.65, -0.5).normalize();

const light2D = (cam: CamInfo, sun: THREE.Vector3, mirror: boolean) => {
  const sx = sun.dot(cam.right) * (mirror ? -1 : 1);
  const sy = -sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x;
  const tz = cam.pos.z - z;
  const tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  const sideScreenRight = dx * cam.right.x + dz * cam.right.z;
  return {
    side: c < 0.52,
    mirror: sideScreenRight < 0,
    facing: (sideScreenRight > 0.16 ? 1 : sideScreenRight < -0.16 ? -1 : 0) as -1 | 0 | 1,
  };
};

const LID = [0.5, 1, 1, 0.5];
const npcBlinkAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(28 + 52 * hh(i * 31 + n, 13));
  }
  return 0;
};

const CONTACT_DAY: [number, number, number] = [0.22, 0.22, 0.34];
const CONTACT_GOLD: [number, number, number] = [0.25, 0.21, 0.36];
const CONTACT_TWILIGHT: [number, number, number] = [0.16, 0.17, 0.28];
const TAIL: [number, number, number] = [0.42, 0.44, 0.64];

const toSrgb = (v: number) => {
  const c = clamp01(v);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
};

const hexOf = (c: [number, number, number], k = 1) =>
  "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");

const addBlob = (
  out: Stage,
  sun: THREE.Vector3,
  mood: { day: number; golden: number; twilight: number },
  x: number,
  y: number,
  z: number,
  sc = 1,
  k = 1,
) => {
  const hl = Math.hypot(sun.x, sun.z) || 1;
  const ox = -sun.x / hl;
  const oz = -sun.z / hl;
  const rot = Math.atan2(-ox, -oz);
  if (mood.day > 0.25 && y < 0.25) {
    const el = Math.asin(Math.min(0.99, Math.max(0.14, sun.y)));
    const len = Math.min(2.0, Math.max(0.45, 1.4 / Math.tan(el))) * sc;
    const h = len + 0.5 * sc;
    const c = 0.28 * h;
    const tc = hexOf(TAIL, k * mood.day);
    out.fx.push({
      key: `blob|shadow|${tc}`,
      cw: 128,
      ch: 256,
      draw: (p) => fxShadow(p, tc),
      x: x + ox * c,
      y: y + 0.015,
      z: z + oz * c,
      w: 0.68 * sc,
      h,
      flat: true,
      rot,
    });
  }
  const cCol: [number, number, number] = [
    CONTACT_DAY[0] * mood.day + CONTACT_GOLD[0] * mood.golden + CONTACT_TWILIGHT[0] * mood.twilight,
    CONTACT_DAY[1] * mood.day + CONTACT_GOLD[1] * mood.golden + CONTACT_TWILIGHT[1] * mood.twilight,
    CONTACT_DAY[2] * mood.day + CONTACT_GOLD[2] * mood.golden + CONTACT_TWILIGHT[2] * mood.twilight,
  ];
  const cc = hexOf(cCol, k);
  out.fx.push({
    key: `blob|contact|${cc}`,
    cw: 128,
    ch: 128,
    draw: (p) => fxContact(p, cc),
    x: x + ox * 0.03 * sc,
    y: y + 0.018,
    z: z + oz * 0.03 * sc,
    w: 0.56 * sc,
    h: 0.42 * sc,
    flat: true,
    rot,
  });
};

const person = (
  cam: CamInfo,
  sun: THREE.Vector3,
  id: number,
  o: Outfit,
  okey: string,
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  fo: FrontOpts,
  so: SideOpts,
  scale = 1,
): Place => {
  const v = viewOf(cam, x, z, dx, dz);
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.15, z)) / scale;
  const [w, h, k] = personTier(d);
  const mirror = v.side && v.mirror;
  const light = light2D(cam, sun, mirror);
  const seed = seedOf(id);
  const f2: FrontOpts = { ...fo, facing: v.facing, light, seed };
  const s2: SideOpts = { ...so, light, seed };
  const key = v.side ? `S|${okey}|${fkey(s2)}` : `F|${okey}|${fkey(f2)}`;
  return {
    key,
    x,
    y,
    z,
    scale,
    mirror,
    geo: "body",
    draw: (p) => (v.side ? bodySide(p, o, s2) : bodyFront(p, o, f2)),
    size: [w, h, k],
  };
};

// ---------------- Stage Assembly Per Frame ----------------
export function stage(f: number, t: number, cam: CamInfo, renderH = 2560): Stage {
  CARD_K.uPx.value = Math.max(0.5, renderH / 1920);
  const out: Stage = { places: [], fx: [] };
  const mood = moodAt(f);
  const { preset } = lerpPreset(mood);
  const sun = cam.sun ? SUN.copy(cam.sun).normalize() : SUN;

  // 1) Hero Greedy Farmer
  const fs = farmerState(f);
  const fOutfit = fs.outfit === "rich" ? FARMER_RICH : FARMER_POOR;
  const fKey = fs.outfit === "rich" ? "fRich" : "fPoor";
  const fo: FrontOpts = {
    mode: fs.mode,
    expr: fs.expr,
    prop: fs.prop,
    phase: q(fs.walkPhase, 40),
    blink: fs.blink,
    headTilt: q(fs.headTilt, 12),
    tilt: q(fs.tilt, 12),
    wave: q(fs.wave, 20),
  };
  const so: SideOpts = {
    mode: fs.mode,
    expr: fs.expr,
    prop: fs.prop,
    phase: q(fs.walkPhase, 40),
    blink: fs.blink,
    headTilt: q(fs.headTilt, 12),
    tilt: q(fs.tilt, 12),
    stride: fs.mode === "walk" ? 0.92 : fs.mode === "carry" ? 0.72 : 0.65,
  };
  out.places.push(person(cam, sun, 1, fOutfit, fKey, fs.pos[0], fs.pos[1], fs.pos[2], fs.dir[0], fs.dir[1], fo, so, 1.0));
  addBlob(out, sun, mood, fs.pos[0], fs.pos[1], fs.pos[2], fs.mode === "kneel" ? 0.95 : 1.0, fs.mode === "rest" ? 0.75 : 1.0);

  // 2) Hero Golden Goose (on straw nest at y=0.06..0.11 while alive)
  const gs = gooseState(f);
  if (gs.visible) {
    const gSideScreenRight = gs.dir[0] * cam.right.x + gs.dir[1] * cam.right.z;
    const gMirror = gSideScreenRight < -0.05;
    const gLight = light2D(cam, sun, gMirror);
    const gY = gs.pos[1] + (gs.mode === "nest" ? 0.06 : 0.0);
    const distG = cam.pos.distanceTo(tmp.set(gs.pos[0], gY + 0.35, gs.pos[2]));
    const [gw, gh, gk] = gooseTier(distG);
    const gOpts = {
      mode: gs.mode,
      expr: gs.expr,
      flap: q(gs.flap, 24),
      wingPhase: q(gs.wingPhase / (Math.PI * 2), 36),
      blink: gs.blink,
      light: gLight,
      seed: 2,
    };
    out.places.push({
      key: `G|${fkey(gOpts)}`,
      draw: (p) => drawGoose(p, gOpts),
      x: gs.pos[0],
      y: gY,
      z: gs.pos[2],
      scale: 1.0,
      mirror: gMirror,
      geo: "goose",
      size: [gw, gh, gk],
    });
    addBlob(out, sun, mood, gs.pos[0], gs.pos[1] + 0.02, gs.pos[2], 0.85, 0.85);
  }

  // 3) Market Merchant behind stall counter (-1.6, 0, 18.0)
  const mExcited = f >= 172 && f <= 238;
  const mExpr = mExcited ? "grin" : "smile";
  const mProp = f >= 186 && f <= 212 ? "coin_pouch" : "bread_basket";
  const mWave = mExcited ? q(Math.sin(t * 7.5), 24) : 0;
  const mBlink = npcBlinkAt(t, 17);
  out.places.push(
    person(
      cam,
      sun,
      17,
      MERCHANT,
      "merch",
      -1.6,
      groundAt(-1.6, 18.0),
      18.0,
      0.72,
      -0.69,
      { mode: "stand", expr: mExpr, prop: mProp, wave: mWave, blink: mBlink },
      { mode: "stand", expr: mExpr, prop: mProp, blink: mBlink },
      1.02,
    ),
  );
  addBlob(out, sun, mood, -1.6, groundAt(-1.6, 18.0), 18.0, 1.02);

  // 4) Village Onlookers along market lane (B2) & Manor Courtyard (B3)
  const folkSpots: [number, number, number, number, number, boolean][] = [
    [2.55, 14.8, -0.82, -0.57, 21, f < 340],
    [-2.75, 13.4, 0.86, 0.50, 22, f < 340],
    [-6.60, -5.85, 0.65, 0.76, 23, estateProgress(f) > 0.55 && f < 980],
    [-5.30, -6.55, 0.42, 0.90, 24, estateProgress(f) > 0.55 && f < 980],
  ];
  for (const [fx2, fz2, fdx, fdz, idx, active] of folkSpots) {
    if (!active) continue;
    const gy2 = groundAt(fx2, fz2);
    const cheer = (idx >= 23 && f >= 515 && f <= 585) || (idx <= 22 && f >= 180 && f <= 235);
    const wv = cheer ? q(Math.sin(t * 8 + idx), 20) : 0;
    const bl = npcBlinkAt(t, idx);
    out.places.push(
      person(
        cam,
        sun,
        idx,
        townsfolk(idx),
        `folk${idx % 2}`,
        fx2,
        gy2,
        fz2,
        fdx,
        fdz,
        { mode: "stand", expr: cheer ? "laugh" : "smile", wave: wv, blink: bl },
        { mode: "stand", expr: cheer ? "laugh" : "smile", blink: bl },
        0.96,
      ),
    );
    addBlob(out, sun, mood, fx2, gy2, fz2, 0.96);
  }

  // 5) 2D Story FX
  // a) Mountain of Gold Thought Bubble (B4 f=710..856)
  const tb = thoughtBubbleAt(f);
  if (tb.alpha > 0.02) {
    const s = 1.15 * tb.scale;
    const tu = q(tb.u, 24);
    out.fx.push({
      key: `thought|${tu}`,
      cw: 460,
      ch: 370,
      draw: (p) => fxThoughtGold(p, tu),
      x: tb.pos[0],
      y: tb.pos[1],
      z: tb.pos[2],
      w: s,
      h: s * (370 / 460),
      soft: true,
      opacity: tb.alpha,
    });
  }

  // b) Drifting Backlit Goose Feathers during fatal B5 upward beam crane (f=955..1065)
  const fu = feathersAt(f);
  if (fu > 0.005 && fu < 0.995) {
    for (let k = 0; k < 8; k++) {
      const localU = clamp01(fu * 1.35 - k * 0.06);
      if (localU <= 0 || localU >= 1) continue;
      const swayX = 0.24 * Math.sin(localU * 8.5 + k * 1.4);
      const swayZ = 0.24 * Math.cos(localU * 7.2 + k * 2.1);
      const px = 5.55 + (k - 3.5) * 0.14 + swayX;
      const py = 1.65 + localU * 1.45 + (k % 3) * 0.12;
      const pz = -0.10 + (k % 2 ? 0.18 : -0.18) + swayZ;
      const fPhase = q((localU * 2.5 + k * 0.18) % 1, 20);
      out.fx.push({
        key: `feather|${fPhase}`,
        cw: 160,
        ch: 160,
        draw: (p) => fxFeather(p, fPhase),
        x: px,
        y: py,
        z: pz,
        w: 0.48,
        h: 0.48,
        soft: true,
        rot: Math.sin(localU * 5 + k) * 0.6,
        opacity: Math.sin(localU * Math.PI),
      });
    }
  }

  // c) Glistening Teardrop in B6 Aftermath (f=1100..1190)
  const tr = tearAt(f);
  if (tr.alpha > 0.02) {
    const tu = q(tr.u, 24);
    out.fx.push({
      key: `tear|${tu}`,
      cw: 120,
      ch: 160,
      draw: (p) => fxTear(p, tu),
      x: tr.pos[0],
      y: tr.pos[1],
      z: tr.pos[2],
      w: 0.16,
      h: 0.22,
      soft: true,
      opacity: tr.alpha,
    });
  }

  // d) Golden Sparkle Burst above Golden Egg / Chest when coinSparkleAt(f) spikes
  const sp = coinSparkleAt(f);
  if (sp > 0.12) {
    const eg = eggState(f);
    const sx = eg.visible ? eg.pos[0] : 7.3;
    const sy = (eg.visible ? eg.pos[1] : 0.62) + 0.24;
    const sz = eg.visible ? eg.pos[2] : 2.55;
    const su = q((t * 1.4) % 1, 18);
    out.fx.push({
      key: `spark|${su}`,
      cw: 160,
      ch: 160,
      draw: (p) => fxSparkle(p, su),
      x: sx,
      y: sy,
      z: sz,
      w: 0.42 * sp,
      h: 0.42 * sp,
      soft: true,
      opacity: clamp01(sp * 1.2),
    });
  }

  // Ensure preset reference stays tree-shaken cleanly
  void preset;
  return out;
}

export { FPS, LIGHTS };
