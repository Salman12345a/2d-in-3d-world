// Cast, viewOf hysteresis, ground blobs, and 2D narrative FX for "Two Men: Buckets vs Pipeline" (`pipeline`).
// Keeps all actors & 2D effects strictly on NOINK = 3 with cylindrical Y-billboarding,
// bright sunlit faces (cardShade, V >= 0.86), slope-seated ground contact blobs, and zero 1-frame side/front pops.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide,
  WORKER_BUCKET, WORKER_PIPE, townsfolk,
  fxTear, fxSparkle, fxSweat, fxZzz, fxShadow, fxContact,
  Outfit, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, V3, groundAt, camAt, moodAt,
  workerAState, workerBState, villagersState, pipeState,
  sparkleAt, tearAt, sweatAt,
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

export const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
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
      CARD_K.uPx.value = Math.max(0.5, (rt ? rt.height : r.domElement.height) / 1920);
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ";
    this.mesh.renderOrder = 1;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }

  setGeo(kind?: "body" | string) {
    void kind;
    if (this.mesh.geometry !== BODY_GEO) this.mesh.geometry = BODY_GEO;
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
  geo?: "body";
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
  normal?: V3;
  soft?: boolean;
  opacity?: number;
};

export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };
export type Stage = { places: Place[]; fx: FxPlace[] };

export type StageSnapshot = {
  cam?: CamInfo;
  renderH?: number;
  parent?: THREE.Object3D;
};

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

const tmp = new THREE.Vector3();
const tmpFwd = new THREE.Vector3();
const tmpUp = new THREE.Vector3(0, 1, 0);
const tmpX = new THREE.Vector3(1, 0, 0);
const tmpNorm = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpQ2 = new THREE.Quaternion();
const tmpQ3 = new THREE.Quaternion();
const SUN = new THREE.Vector3(0.4, 0.65, -0.5).normalize();

const light2D = (cam: CamInfo, sun: THREE.Vector3, mirror: boolean) => {
  const sx = sun.dot(cam.right) * (mirror ? -1 : 1);
  const sy = -sun.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};

// ---------------- Facing Hysteresis (prevents 1-frame side <-> front pops) ----------------
type ViewState = { side: boolean; mirror: boolean; facing: -1 | 0 | 1 };
const prevView = new Map<number, ViewState>();
let lastViewFrame = -999;

const syncViewFrame = (f: number) => {
  if (Math.abs(f - lastViewFrame) > 2) prevView.clear();
  lastViewFrame = f;
};

const viewOf = (id: number, cam: CamInfo, x: number, z: number, dx: number, dz: number): ViewState => {
  const tx = cam.pos.x - x;
  const tz = cam.pos.z - z;
  const tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  const sideScreenRight = dx * cam.right.x + dz * cam.right.z;

  const prev = prevView.get(id);
  let side: boolean;
  let mirror: boolean;
  let facing: -1 | 0 | 1;

  if (prev) {
    // +/- 0.10 cosine deadband prevents rapid oscillation or 1-frame snap when crossing 0.52
    side = prev.side ? c <= 0.62 : c < 0.42;
    mirror = prev.mirror ? sideScreenRight <= 0.14 : sideScreenRight < -0.14;
    if (prev.facing === 1) facing = sideScreenRight < 0.06 ? (sideScreenRight < -0.16 ? -1 : 0) : 1;
    else if (prev.facing === -1) facing = sideScreenRight > -0.06 ? (sideScreenRight > 0.16 ? 1 : 0) : -1;
    else facing = sideScreenRight > 0.22 ? 1 : sideScreenRight < -0.22 ? -1 : 0;
  } else {
    side = c < 0.52;
    mirror = sideScreenRight < 0;
    facing = (sideScreenRight > 0.16 ? 1 : sideScreenRight < -0.16 ? -1 : 0) as -1 | 0 | 1;
  }

  const next: ViewState = { side, mirror, facing };
  prevView.set(id, next);
  return next;
};

const LID = [0.5, 1, 1, 0.5];
const npcBlinkAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-75 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    // Natural blink interval ~2.5s to 4.0s (75 to 120 frames at 30fps)
    s += Math.round(75 + 45 * hh(i * 31 + n, 13));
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
  const eps = 0.16;
  const gy = groundAt(x, z);
  const gx = (groundAt(x + eps, z) - groundAt(x - eps, z)) / (2 * eps);
  const gz = (groundAt(x, z + eps) - groundAt(x, z - eps)) / (2 * eps);
  const slopeLen = Math.hypot(gx, 1, gz) || 1;
  const normal: V3 = [-gx / slopeLen, 1 / slopeLen, -gz / slopeLen];
  const baseY = Math.max(y, gy) + 0.02 + Math.min(0.05, Math.hypot(gx, gz) * 0.12);

  const hl = Math.hypot(sun.x, sun.z) || 1;
  const ox = -sun.x / hl;
  const oz = -sun.z / hl;
  const rot = Math.atan2(-ox, -oz);
  if (mood.day > 0.25 && Math.abs(y - gy) < 0.25 && Math.hypot(gx, gz) < 0.35) {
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
      y: baseY - 0.002,
      z: z + oz * c,
      w: 0.68 * sc,
      h,
      flat: true,
      rot,
      normal,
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
    y: baseY,
    z: z + oz * 0.03 * sc,
    w: 0.56 * sc,
    h: 0.42 * sc,
    flat: true,
    rot,
    normal,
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
  const v = viewOf(id, cam, x, z, dx, dz);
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

// ---------------- Stage Assembly ----------------
function buildStage(f: number, t: number, cam: CamInfo, renderH = 2560): Stage {
  CARD_K.uPx.value = Math.max(0.5, renderH / 1920);
  syncViewFrame(f);
  const out: Stage = { places: [], fx: [] };
  const mood = moodAt(f);
  const { preset } = lerpPreset(mood);
  const sun = cam.sun ? SUN.copy(cam.sun).normalize() : SUN;
  const ps = pipeState(f);
  const sw = sweatAt(f);

  // 1) Worker A ("Bucket Man" — indigo overalls, dusty-teal shirt, straw cap)
  const wa = workerAState(f);
  if (wa.visible) {
    const breatheA = q(Math.sin(t * 2.6 + 0.3), 16);
    const swingA = q(wa.swing, 24);
    const blinkA = Number.isFinite(wa.blink) ? wa.blink : npcBlinkAt(t, 1);
    const foA: FrontOpts = {
      mode: wa.mode,
      expr: wa.expr,
      prop: wa.prop,
      phase: q(wa.walkPhase, 40),
      blink: blinkA,
      headTilt: q(wa.headTilt, 12),
      tilt: q(wa.tilt, 12),
      swing: swingA,
      sweat: q(sw.a, 12),
      breathe: breatheA,
    };
    const soA: SideOpts = {
      mode: wa.mode,
      expr: wa.expr,
      prop: wa.prop,
      phase: q(wa.walkPhase, 40),
      blink: blinkA,
      headTilt: q(wa.headTilt, 12),
      tilt: q(wa.tilt, 12),
      swing: swingA,
      sweat: q(sw.a, 12),
      breathe: breatheA,
      stride: wa.mode === "walk" ? 0.92 : wa.mode === "lugUphill" || wa.mode === "walkCarry" || wa.mode === "carry" ? 0.72 : 0.65,
    };
    out.places.push(person(cam, sun, 1, WORKER_BUCKET, "wA", wa.pos[0], wa.pos[1], wa.pos[2], wa.dir[0], wa.dir[1], foA, soA, 1.0));
    addBlob(out, sun, mood, wa.pos[0], wa.pos[1], wa.pos[2], wa.mode === "dip" || wa.mode === "crouch" ? 0.95 : 1.0, 1.0);

    // Flying cartoon sweat droplets when Worker A strains uphill
    if (sw.a > 0.35) {
      for (let k = 0; k < 2; k++) {
        const su = q((t * 1.9 + k * 0.45) % 1, 18);
        const arcX = (k === 0 ? -1 : 1) * (0.24 + su * 0.18);
        const arcY = 1.56 + Math.sin(su * Math.PI) * 0.14;
        out.fx.push({
          key: `sweat|${su}`,
          cw: 100,
          ch: 130,
          draw: (p) => fxSweat(p, su),
          x: wa.pos[0] + cam.right.x * arcX,
          y: wa.pos[1] + arcY,
          z: wa.pos[2] + cam.right.z * arcX,
          w: 0.14,
          h: 0.18,
          soft: true,
          rot: (k === 0 ? 0.35 : -0.35),
          opacity: clamp01(sw.a * Math.sin(su * Math.PI)),
        });
      }
    }
  }

  // 2) Worker B ("Pipeline Builder" — honey-gold shirt, burgundy suspenders, tool pouch, workman cap)
  const wb = workerBState(f);
  if (wb.visible) {
    const blisteredB = ps.manBHandsBlistered || wb.prop === "blistered" || wb.mode === "blistered";
    const isSleepB = wb.mode === "sleep" || wb.expr === "sleep";
    const breatheB = q(Math.sin(t * (isSleepB ? 1.9 : 2.4) + 1.1), 16);
    const swingB = q(wb.swing, 24);
    const blinkB = isSleepB ? 0 : (Number.isFinite(wb.blink) ? wb.blink : npcBlinkAt(t, 2));
    const foB: FrontOpts = {
      mode: wb.mode,
      expr: wb.expr,
      prop: wb.prop,
      phase: q(wb.walkPhase, 40),
      blink: blinkB,
      headTilt: q(wb.headTilt, 12),
      tilt: q(wb.tilt, 12),
      swing: swingB,
      blistered: blisteredB,
      sweat: q(sw.b, 12),
      breathe: breatheB,
    };
    const soB: SideOpts = {
      mode: wb.mode,
      expr: wb.expr,
      prop: wb.prop,
      phase: q(wb.walkPhase, 40),
      blink: blinkB,
      headTilt: q(wb.headTilt, 12),
      tilt: q(wb.tilt, 12),
      swing: swingB,
      blistered: blisteredB,
      sweat: q(sw.b, 12),
      breathe: breatheB,
      stride: wb.mode === "walk" ? 0.90 : 0.68,
    };
    const scaleB = isSleepB ? 1 + 0.014 * Math.sin(t * 2.0) : 1.0;
    out.places.push(person(cam, sun, 2, WORKER_PIPE, "wB", wb.pos[0], wb.pos[1], wb.pos[2], wb.dir[0], wb.dir[1], foB, soB, scaleB));

    if (!isSleepB) {
      addBlob(
        out, sun, mood, wb.pos[0], wb.pos[1], wb.pos[2],
        wb.mode === "despair" || wb.mode === "crouch" || wb.mode === "kneel" ? 0.95 : 1.0,
        wb.pos[0] > 9.2 && wb.pos[2] < -12 ? 0.72 : 1.0,
      );
    }

    // Flying sweat drop when Worker B works relentlessly until hands blister
    if (sw.b > 0.35 && !isSleepB) {
      const su = q((t * 1.7 + 0.25) % 1, 18);
      out.fx.push({
        key: `sweat|${su}`,
        cw: 100,
        ch: 130,
        draw: (p) => fxSweat(p, su),
        x: wb.pos[0] - cam.right.x * 0.24,
        y: wb.pos[1] + 1.54 + Math.sin(su * Math.PI) * 0.12,
        z: wb.pos[2] - cam.right.z * 0.24,
        w: 0.14,
        h: 0.18,
        soft: true,
        rot: 0.3,
        opacity: clamp01(sw.b * Math.sin(su * Math.PI)),
      });
    }

    // Peaceful drifting "Z"s when asleep in his sunlit Zone D cottage bed
    if (isSleepB) {
      for (let k = 0; k < 2; k++) {
        const zu = q((t * 0.55 + k * 0.5) % 1, 20);
        out.fx.push({
          key: `zzz|${zu}`,
          cw: 120,
          ch: 120,
          draw: (p) => fxZzz(p, zu),
          x: wb.pos[0] + cam.right.x * (0.14 + zu * 0.18),
          y: wb.pos[1] + 1.38 + zu * 0.48,
          z: wb.pos[2] + cam.right.z * (0.14 + zu * 0.18),
          w: 0.22 * (0.7 + 0.4 * zu),
          h: 0.22 * (0.7 + 0.4 * zu),
          soft: true,
          opacity: clamp01(Math.sin(zu * Math.PI) * 0.92),
        });
      }
    }

    // Glistening teardrop on Beat 4 despair
    const tr = tearAt(f);
    if (tr > 0.02) {
      const tu = q((t * 1.6) % 1, 24);
      out.fx.push({
        key: `tear|${tu}`,
        cw: 120,
        ch: 160,
        draw: (p) => fxTear(p, tu),
        x: wb.pos[0] + cam.right.x * 0.12,
        y: wb.pos[1] + 1.18 - tu * 0.08,
        z: wb.pos[2] + cam.right.z * 0.12,
        w: 0.14,
        h: 0.19,
        soft: true,
        opacity: clamp01(tr),
      });
    }
  }

  // 3) 4 Distinct Villagers (apron baker, vested merchant, straw-hat neighbor, scarf villager)
  const vils = villagersState(f);
  for (let i = 0; i < vils.length; i++) {
    const v = vils[i];
    const vid = 20 + i;
    const isShock = v.expr === "shock" || v.expr === "gasp" || v.expr === "amazed";
    const isLaugh = !isShock && (v.laugh > 0.15 || v.expr === "laugh");
    const mode = isShock ? "shock" : isLaugh ? "point" : v.walkPhase > 0.01 ? "walk" : "stand";
    const expr = isShock ? "shock" : isLaugh ? "laugh" : (v.expr || "smile");
    const wave = isLaugh ? q(Math.sin(t * 9.5 + i * 1.7), 20) : q(Math.sin(t * 2.2 + i * 1.4) * 0.14, 16);
    const swing = isLaugh ? q(Math.sin(t * 9.5 + i * 1.7), 20) : 0;
    const breatheV = q(Math.sin(t * 2.3 + i * 1.9), 16);
    const headTiltV = isLaugh ? q(Math.sin(t * 8.0 + i) * 4, 10) : q(Math.sin(t * 1.6 + i * 2.3) * 3, 10);
    const tiltV = isLaugh ? q(Math.sin(t * 10.0 + i) * 4 * Math.max(0.4, v.laugh), 12) : 0;
    const bl = v.blink > 0 ? v.blink : npcBlinkAt(t, vid);

    out.places.push(
      person(
        cam,
        sun,
        vid,
        townsfolk(i),
        `vil${i}`,
        v.pos[0],
        v.pos[1],
        v.pos[2],
        v.dir[0],
        v.dir[1],
        {
          mode,
          expr,
          prop: isLaugh ? "pointing" : undefined,
          phase: q(v.walkPhase, 40),
          wave,
          swing,
          headTilt: headTiltV,
          tilt: tiltV,
          blink: bl,
          breathe: breatheV,
        },
        {
          mode,
          expr,
          prop: isLaugh ? "pointing" : undefined,
          phase: q(v.walkPhase, 40),
          swing,
          headTilt: headTiltV,
          tilt: tiltV,
          blink: bl,
          breathe: breatheV,
        },
        0.97,
      ),
    );
    addBlob(out, sun, mood, v.pos[0], v.pos[1], v.pos[2], 0.96);
  }

  // 4) Sparkle Bursts (repair collar lock, rushing fountain coins, passive cottage chest)
  const sparkles = sparkleAt(f);
  for (let i = 0; i < sparkles.length; i++) {
    const sp = sparkles[i];
    if (sp.scale <= 0.05) continue;
    const su = q((t * 1.5 + i * 0.23) % 1, 18);
    out.fx.push({
      key: `spark|${su}`,
      cw: 160,
      ch: 160,
      draw: (p) => fxSparkle(p, su),
      x: sp.pos[0],
      y: sp.pos[1],
      z: sp.pos[2],
      w: 0.42 * sp.scale,
      h: 0.42 * sp.scale,
      soft: true,
      rot: sp.rot,
      opacity: clamp01(sp.scale * 1.15),
    });
  }

  void preset;
  return out;
}

const camInfoFromStory = (f: number): { cam: CamInfo; sun: THREE.Vector3 } => {
  const cs = camAt(f);
  const pos = new THREE.Vector3(...cs.pos);
  const look = new THREE.Vector3(...cs.look);
  tmpFwd.copy(look).sub(pos).normalize();
  const right = new THREE.Vector3().crossVectors(tmpFwd, tmpUp).normalize();
  if (cs.roll) right.applyAxisAngle(tmpFwd, cs.roll);

  const mood = moodAt(f);
  const { preset: L } = lerpPreset(mood);
  const fx = look.x - pos.x;
  const fz = look.z - pos.z;
  const n = Math.hypot(fx, fz) || 1;
  const ux = fx / n;
  const uz = fz / n;
  const az = THREE.MathUtils.degToRad(L.az);
  const el = THREE.MathUtils.degToRad(L.el);
  const hx = ux * Math.cos(az) - uz * Math.sin(az);
  const hz = uz * Math.cos(az) + ux * Math.sin(az);
  const sun = new THREE.Vector3(hx * Math.cos(el), Math.sin(el), hz * Math.cos(el)).normalize();
  return { cam: { pos, right, sun }, sun };
};

export function stage(f: number, t: number, cam: CamInfo, renderH?: number): Stage;
export function stage(
  pool: Pool,
  f: number,
  actors: Actor[],
  fxs: Fx[],
  stateSnapshot?: StageSnapshot,
): Stage;
export function stage(
  arg0: number | Pool,
  arg1: number,
  arg2: CamInfo | Actor[],
  arg3?: number | Fx[],
  stateSnapshot?: StageSnapshot,
): Stage {
  if (typeof arg0 === "number") {
    return buildStage(arg0, arg1, arg2 as CamInfo, typeof arg3 === "number" ? arg3 : 2560);
  }

  const pool = arg0;
  const f = arg1;
  const t = f / FPS;
  const actors = arg2 as Actor[];
  const fxs = arg3 as Fx[];
  const renderH = stateSnapshot?.renderH ?? 2560;
  const resolved = stateSnapshot?.cam
    ? { cam: stateSnapshot.cam, sun: stateSnapshot.cam.sun ?? SUN }
    : camInfoFromStory(f);
  const st = buildStage(f, t, resolved.cam, renderH);

  const parent = stateSnapshot?.parent ?? actors[0]?.mesh.parent ?? fxs[0]?.mesh.parent ?? null;
  const { preset: L } = lerpPreset(moodAt(f));

  if (parent || actors.length > 0 || fxs.length > 0) {
    let ai = 0;
    const used: Actor[] = [];
    for (const p of st.places) {
      if (ai >= actors.length) {
        if (!parent) break;
        actors.push(new Actor(parent));
      }
      const a = actors[ai++];
      a.setGeo(p.geo);
      const [w, h, k] = p.size ?? [600, 1000, 1.0];
      a.r = pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true;
      a.mesh.position.set(p.x, p.y, p.z);
      const sc = p.scale ?? 1;
      a.mesh.rotation.set(0, p.yaw ?? Math.atan2(resolved.cam.pos.x - p.x, resolved.cam.pos.z - p.z), p.roll ?? 0);
      a.mesh.scale.set(p.mirror ? -sc : sc, sc, sc);
      a.mesh.castShadow = L.actorShadow;
      used.push(a);
    }
    for (let i = ai; i < actors.length; i++) actors[i].mesh.visible = false;

    let fi = 0;
    const fused: Fx[] = [];
    for (const p of st.fx) {
      if (fi >= fxs.length) {
        if (!parent) break;
        fxs.push(new Fx(parent));
      }
      const e = fxs[fi++];
      e.r = pool.req(p.key, p.cw, p.ch, 1, p.draw);
      e.use(!!p.soft);
      if (p.soft) e.soft.opacity = p.opacity ?? 1.0;
      e.mesh.visible = true;
      e.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) {
        if (p.normal) {
          tmpNorm.set(...p.normal).normalize();
          tmpQ.setFromUnitVectors(tmpUp, tmpNorm);
          tmpQ2.setFromAxisAngle(tmpUp, p.rot ?? 0);
          tmpQ3.setFromAxisAngle(tmpX, -Math.PI / 2);
          e.mesh.quaternion.copy(tmpQ).multiply(tmpQ2).multiply(tmpQ3);
        } else {
          e.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0);
        }
      } else {
        e.mesh.rotation.set(0, Math.atan2(resolved.cam.pos.x - p.x, resolved.cam.pos.z - p.z), p.rot ?? 0);
      }
      e.mesh.scale.set(p.w, p.h, 1);
      fused.push(e);
    }
    for (let i = fi; i < fxs.length; i++) fxs[i].mesh.visible = false;

    pool.flush();
    for (const a of used) a.bind();
    for (const e of fused) e.bind();
  }

  return st;
}

export { FPS, LIGHTS };
