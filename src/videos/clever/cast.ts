// Cast, viewOf hysteresis, ground blobs, and 2D narrative FX for "The Barren Field & The Roadside Inn" (`clever`).
// Keeps all actors & 2D effects strictly on NOINK = 3 with cylindrical Y-billboarding,
// bright sunlit faces (cardShade, V >= 0.86), slope-seated ground contact blobs, and zero 1-frame side/front pops.
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide,
  HERO_POOR, HERO_INN, BROTHER, NEIGHBOR_A, NEIGHBOR_B,
  RICH_MERCHANT, WORKER_CREW, GUEST_TRAVELLERS,
  fxSparkle, fxSweat, fxShadow, fxContact,
  Outfit, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, V3, groundAt, camAt, moodAt,
  heroState, castStates, sparkleAt, sweatAt,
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

const castOutfitOf = (id: string): { outfit: Outfit; key: string; actorNum: number } => {
  switch (id) {
    case "brother":   return { outfit: BROTHER, key: "bro", actorNum: 2 };
    case "neighbor1": return { outfit: NEIGHBOR_A, key: "nb1", actorNum: 10 };
    case "neighbor2": return { outfit: NEIGHBOR_B, key: "nb2", actorNum: 11 };
    case "merchant":  return { outfit: RICH_MERCHANT, key: "merch", actorNum: 20 };
    case "worker1":   return { outfit: WORKER_CREW[0], key: "wrk1", actorNum: 30 };
    case "worker2":   return { outfit: WORKER_CREW[1], key: "wrk2", actorNum: 31 };
    case "guest1":    return { outfit: GUEST_TRAVELLERS[0], key: "gst1", actorNum: 40 };
    case "guest2":    return { outfit: GUEST_TRAVELLERS[1], key: "gst2", actorNum: 41 };
    case "guest3":    return { outfit: GUEST_TRAVELLERS[2], key: "gst3", actorNum: 42 };
    default:          return { outfit: GUEST_TRAVELLERS[0], key: id, actorNum: 50 };
  }
};

// ---------------- Stage Assembly ----------------
function buildStage(f: number, t: number, cam: CamInfo, renderH = 2560): Stage {
  CARD_K.uPx.value = Math.max(0.5, renderH / 1920);
  syncViewFrame(f);
  const out: Stage = { places: [], fx: [] };
  const mood = moodAt(f);
  const { preset } = lerpPreset(mood);
  const sun = cam.sun ? SUN.copy(cam.sun).normalize() : SUN;
  const sw = sweatAt(f);

  // 1) Hero ("Clever Landowner" -> evolves seamlessly to emerald Innkeeper vest & apron at f >= 1236)
  const hero = heroState(f);
  if (hero.visible) {
    const isInnkeeper = f >= 1236;
    const outfit = isInnkeeper ? HERO_INN : HERO_POOR;
    const okey = isInnkeeper ? "heroInn" : "hero";
    const breatheH = q(Math.sin(t * 2.4 + 0.4), 16);
    const swingH = q(hero.swing, 24);
    const blinkH = Number.isFinite(hero.blink) ? hero.blink : npcBlinkAt(t, 1);
    const foH: FrontOpts = {
      mode: hero.mode,
      expr: hero.expr,
      prop: hero.prop,
      phase: q(hero.walkPhase, 40),
      blink: blinkH,
      headTilt: q(hero.headTilt, 12),
      tilt: q(hero.tilt, 12),
      swing: swingH,
      sweat: q(sw, 12),
      breathe: breatheH,
    };
    const soH: SideOpts = {
      mode: hero.mode,
      expr: hero.expr,
      prop: hero.prop,
      phase: q(hero.walkPhase, 40),
      blink: blinkH,
      headTilt: q(hero.headTilt, 12),
      tilt: q(hero.tilt, 12),
      swing: swingH,
      sweat: q(sw, 12),
      breathe: breatheH,
      stride: hero.mode === "walk" ? 0.90 : 0.68,
    };
    const indoorFade = hero.pos[0] < -8.0 && hero.pos[2] > 0.2 && hero.pos[2] < 7.8 ? 0.72 : 1.0;
    const sitBlob = hero.mode === "despair" || hero.mode === "sitCrate" ? 0.94 : 1.0;
    out.places.push(person(cam, sun, 1, outfit, okey, hero.pos[0], hero.pos[1], hero.pos[2], hero.dir[0], hero.dir[1], foH, soH, 1.0));
    addBlob(out, sun, mood, hero.pos[0], hero.pos[1], hero.pos[2], sitBlob, indoorFade);

    if (sw > 0.35) {
      const su = q((t * 1.7 + 0.15) % 1, 18);
      const isLow = hero.mode === "despair" || hero.mode === "sitCrate";
      const swY = isLow ? 1.16 : 1.54;
      out.fx.push({
        key: `sweat|${su}`,
        cw: 100,
        ch: 130,
        draw: (p) => fxSweat(p, su),
        x: hero.pos[0] - cam.right.x * 0.28,
        y: hero.pos[1] + swY + Math.sin(su * Math.PI) * 0.10,
        z: hero.pos[2] - cam.right.z * 0.28,
        w: 0.13,
        h: 0.17,
        soft: true,
        rot: -0.3,
        opacity: clamp01(sw * Math.sin(su * Math.PI)),
      });
    }
  }

  // 2) Supporting Cast (Brother, Neighbors x2, Rich Merchant, Highway Crew x2, Inn Guests x3)
  const members = castStates(f);
  for (const m of members) {
    if (!m.visible) continue;
    const { outfit, key, actorNum } = castOutfitOf(m.id);
    const breatheM = q(Math.sin(t * 2.3 + actorNum * 1.3), 16);
    const swingM = q(m.swing, 24);
    const blinkM = Number.isFinite(m.blink) ? m.blink : npcBlinkAt(t, actorNum);
    const fo: FrontOpts = {
      mode: m.mode,
      expr: m.expr,
      prop: m.prop,
      phase: q(m.walkPhase, 40),
      wave: m.mode === "point" || m.mode === "cheer" ? swingM : undefined,
      swing: swingM,
      headTilt: q(m.headTilt, 12),
      tilt: q(m.tilt, 12),
      blink: blinkM,
      breathe: breatheM,
    };
    const so: SideOpts = {
      mode: m.mode,
      expr: m.expr,
      prop: m.prop,
      phase: q(m.walkPhase, 40),
      swing: swingM,
      headTilt: q(m.headTilt, 12),
      tilt: q(m.tilt, 12),
      blink: blinkM,
      breathe: breatheM,
      stride: m.mode === "walk" ? 0.88 : 0.68,
    };
    out.places.push(person(cam, sun, actorNum, outfit, key, m.pos[0], m.pos[1], m.pos[2], m.dir[0], m.dir[1], fo, so, 0.98));
    const indoorM = m.pos[0] < -8.0 && m.pos[2] > 0.2 && m.pos[2] < 7.8 ? 0.72 : 1.0;
    addBlob(out, sun, mood, m.pos[0], m.pos[1], m.pos[2], 0.96, indoorM);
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
