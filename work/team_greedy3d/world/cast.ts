// Cast and 2D effects for the 1940 Tacoma Narrows Bridge short ("Galloping Gertie").
import * as THREE from "three";
import {
  Pen, bodyFront, bodySide, bodyCrawl, ENGINEER, REPORTER, PROFESSOR, KID, citizen1940,
  fxBurst, fxSplash, fxStars, fxCreak, fxRing, fxShadow, fxContact, fxWind, fxCamera,
  Outfit, Expr, FrontOpts, SideOpts,
} from "./toon";
import {
  FPS, D0, PARK, SHOTS, SNAP, DROP1, V3, BridgeState, clamp01, deckSurfaceY, twistAt,
} from "./story";
import { LIGHTS } from "./lights";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";

// ---------------- canvas pool ----------------
type Entry = { cv: HTMLCanvasElement; tex: THREE.CanvasTexture; w: number; h: number };
export type Req = { key: string; w: number; h: number; k: number; draw: (p: Pen) => void; tex?: THREE.CanvasTexture };
const makeEntry = (w: number, h: number): Entry => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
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
    for (const r of this.reqs) { const l = want.get(r.key); if (l) l.push(r); else want.set(r.key, [r]); }
    for (const [key, e] of this.live) if (!want.has(key)) { this.live.delete(key); this.free.push(e); }
    for (const [key, rs] of want) {
      let e = this.live.get(key);
      if (!e) {
        const r = rs[0], i = this.free.findIndex((x) => x.w === r.w && x.h === r.h);
        e = i >= 0 ? this.free.splice(i, 1)[0] : makeEntry(r.w, r.h);
        const g = e.cv.getContext("2d")!;
        g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, e.w, e.h); g.setTransform(r.k, 0, 0, r.k, 0, 0);
        r.draw(new Pen(g));
        e.tex.needsUpdate = true;
        this.live.set(key, e);
      }
      for (const r of rs) r.tex = e.tex;
    }
    this.reqs = [];
  }
}

// ---------------- sprite meshes ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
export const SU = 0.00216;
export const SU_SWING = 2.3 / 1830;
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
const CARD = new THREE.PlaneGeometry(1, 1);
const ROOTS = new Set<THREE.Object3D>();

export class Actor {
  mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; dmat: THREE.MeshDepthMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D, geo: THREE.BufferGeometry = BODY) {
    this.mat = cardShade(new THREE.MeshLambertMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide }));
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; };
    this.mesh.castShadow = false; this.mesh.receiveShadow = true; this.mesh.visible = false;
    this.mesh.rotation.order = "YXZ"; this.mesh.renderOrder = 1; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
    ROOTS.add(parent);
  }
  bind() { const t = this.r?.tex; if (t) { this.mat.map = t; this.dmat.map = t; } }
}

export class Fx {
  mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; soft: THREE.MeshBasicMaterial; blob: THREE.MeshBasicMaterial; r: Req | null = null;
  constructor(parent: THREE.Object3D) {
    this.mat = new THREE.MeshBasicMaterial({ map: blank, alphaTest: 0.5, side: THREE.DoubleSide });
    this.mat.alphaToCoverage = false;
    this.soft = new THREE.MeshBasicMaterial({ map: blank, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    this.blob = blobMaterial(blank);
    this.mesh = new THREE.Mesh(CARD, this.mat);
    this.mesh.visible = false; this.mesh.layers.set(NOINK);
    parent.add(this.mesh);
  }
  use(soft: boolean) { this.mesh.material = soft ? this.soft : this.mat; }
  bind() {
    const t = this.r?.tex;
    if (!t) return;
    if (this.r!.key.includes("|blob|")) {
      if (t.generateMipmaps) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; }
      this.blob.map = t; this.mesh.material = this.blob; this.mesh.renderOrder = 0.5;
    } else {
      this.mat.map = t; this.soft.map = t; this.mesh.renderOrder = 0;
    }
  }
}

// ---------------- placements ----------------
export type Place = {
  key: string; draw: (p: Pen) => void; x: number; y: number; z: number;
  scale?: number; mirror?: boolean; yaw?: number; geo?: "body" | "swing"; roll?: number; size?: [number, number, number];
};
export type FxPlace = {
  key: string; cw: number; ch: number; draw: (p: Pen) => void;
  x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number; soft?: boolean;
};
export type CamInfo = { pos: THREE.Vector3; right: THREE.Vector3; sun?: THREE.Vector3 };

const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const q = (v: number, n = 120) => Math.round(v * n) / n;
const FOLK = [0, 1, 2, 3, 4, 5].map((v) => citizen1940(v));
const seedOf = (i: number) => ((i * 5 + 3) % 7) + 1;
const tier = (d: number): [number, number, number] =>
  d < 3.2 ? [1800, 3000, 3.0] : d < 6.5 ? [1080, 1800, 1.8] : d < 16 ? [480, 800, 0.8] : [240, 400, 0.4];

// ---------------- light ----------------
const SUN = new THREE.Vector3(0.5, 0.75, -0.4).normalize();
const tmp = new THREE.Vector3();
let LNAME: "day" | "golden" = "day";
const sunOf = (root: THREE.Object3D) => {
  let s: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!s && o instanceof THREE.DirectionalLight && o.castShadow) s = o; });
  return s as THREE.DirectionalLight | null;
};
const findSun = (cam: CamInfo, out: THREE.Vector3) => {
  if (cam.sun) return out.copy(cam.sun).normalize();
  let best: THREE.DirectionalLight | null = null, err = Infinity;
  for (const r of ROOTS) {
    if (!r.parent) continue;
    const s = sunOf(r);
    if (!s) continue;
    const d = tmp.copy(s.target.position).sub(cam.pos), e = Math.abs(d.dot(cam.right)) / (d.length() || 1);
    if (e < err) { err = e; best = s; }
  }
  return best ? out.copy(best.position).sub(best.target.position).normalize() : out;
};
const light2D = (cam: CamInfo, mirror: boolean) => {
  const sx = SUN.dot(cam.right) * (mirror ? -1 : 1), sy = -SUN.y;
  return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4);
};
const viewOf = (cam: CamInfo, x: number, z: number, dx: number, dz: number) => {
  const tx = cam.pos.x - x, tz = cam.pos.z - z, tl = Math.hypot(tx, tz) || 1;
  const c = (tx * dx + tz * dz) / tl;
  return { side: c < 0.57, mirror: dx * cam.right.x + dz * cam.right.z < 0 };
};

// ---------------- blinks ----------------
const LID = [0.5, 1, 1, 0.5];
const lidAt = (t: number, i: number) => {
  const f = Math.round(t * FPS);
  let s = Math.round(-60 * hh(i, 9));
  for (let n = 0; s <= f && n < 400; n++) {
    const k = f - s;
    if (k >= 0 && k < 4) return LID[k];
    s += Math.round(15 + 54 * hh(i * 31 + n, 13));
  }
  return 0;
};
const fkey = (o: object) => JSON.stringify(o, (_k, v) => (typeof v === "number" ? q(v) : v));

type Who = { i: number; o: Outfit; okey: string };
const person = (cam: CamInfo, who: Who, x: number, y: number, z: number, view: { side: boolean; mirror: boolean }, fo: FrontOpts, so: SideOpts, scale = 1, roll = 0): Place => {
  const d = cam.pos.distanceTo(tmp.set(x, y + 1.2, z)) / scale;
  const [w, h, k] = tier(d);
  const mirror = view.side && view.mirror, light = light2D(cam, mirror), seed = seedOf(who.i);
  const f2: FrontOpts = { ...fo, light, seed }, s2: SideOpts = { ...so, light, seed };
  const key = view.side ? `S|${who.okey}|${fkey(s2)}` : `F|${who.okey}|${fkey(f2)}`;
  return {
    key, x, y, z, scale, mirror, roll,
    draw: (p) => (view.side ? bodySide(p, who.o, s2) : bodyFront(p, who.o, f2)),
    size: [w, h, k],
  };
};

const CONTACT: Record<"day" | "golden", [number, number, number]> = { day: [0.2, 0.21, 0.33], golden: [0.24, 0.2, 0.33] };
const TAIL: [number, number, number] = [0.42, 0.44, 0.62];
const toSrgb = (v: number) => { const c = clamp01(v); return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055; };
const hexOf = (c: [number, number, number], k: number) => "#" + c.map((v) => Math.round(255 * toSrgb(1 - (1 - v) * k)).toString(16).padStart(2, "0")).join("");
const blob = (out: Stage, x: number, y: number, z: number, sc = 1, k = 1) => {
  const hl = Math.hypot(SUN.x, SUN.z) || 1, ox = -SUN.x / hl, oz = -SUN.z / hl, rot = Math.atan2(-ox, -oz);
  if (LNAME === "day") {
    const el = Math.asin(Math.min(0.99, Math.max(0.1, SUN.y)));
    const len = Math.min(2.4, Math.max(0.5, 1.6 / Math.tan(el))) * sc, h = len + 0.55 * sc, c = 0.3 * h;
    const tc = hexOf(TAIL, k);
    out.fx.push({ key: `blob|shadow|${tc}`, cw: 128, ch: 256, draw: (p) => fxShadow(p, tc), x: x + ox * c, y: y + 0.018, z: z + oz * c, w: 0.72 * sc, h, flat: true, rot });
  }
  const cc = hexOf(CONTACT[LNAME], k);
  out.fx.push({ key: `blob|contact|${cc}`, cw: 128, ch: 128, draw: (p) => fxContact(p, cc), x: x + ox * 0.03 * sc, y: y + 0.022, z: z + oz * 0.03 * sc, w: 0.52 * sc, h: 0.4 * sc, flat: true, rot });
};

export type Stage = { places: Place[]; fx: FxPlace[] };
export const SIGN_AT: V3 = [2.25, D0, -31.8];

const townsfolkAt = (cam: CamInfo, t: number, out: Stage, cheer: boolean) => {
  for (let i = 0; i < 20; i++) {
    const bank = i < 10 ? -1 : 1, k = i % 10, sx = k % 2 ? 1 : -1;
    const x = sx * (5.2 + (k >> 1) * 1.9 + hh(i) * 0.6), z = bank * (32.2 + hh(i, 2) * 3.0);
    const kid = i % 5 === 2, o = kid ? KID : FOLK[i % 6];
    const hop = kid && cheer ? Math.max(0, Math.sin(t * 7 + i)) * 0.16 : 0;
    const expr: Expr = (["smile", "grin", "laugh", "smile_closed"] as Expr[])[i % 4];
    const fo: FrontOpts = { mode: "stand", expr, wave: cheer && i % 2 === 0 ? q(Math.sin(t * 9 + i), 30) : undefined, blink: lidAt(t, i + 40) };
    out.places.push(person(cam, { i: i + 200, o, okey: kid ? "kid" : `f${i % 6}` }, x, D0 + hop, z, { side: false, mirror: false }, fo, {}, kid ? 0.72 : 1));
    blob(out, x, D0, z, kid ? 0.72 : 1, hop > 0 ? 0.6 : 1);
  }
};

const windStreaks = (t: number, out: Stage, strength: number, baseZ: number, span = 30) => {
  if (strength < 0.3) return;
  const count = Math.round(strength * 7);
  for (let i = 0; i < count; i++) {
    const u = (t * (0.65 + 0.25 * (i % 3)) + hh(i, 31)) % 1;
    const x = -14 + u * 28, z = baseZ + (hh(i, 32) - 0.5) * span, y = D0 + 0.8 + (i % 4) * 1.4;
    out.fx.push({ key: `wind|${q(t % 0.6, 20)}`, cw: 400, ch: 180, draw: (p) => fxWind(p, t), x, y, z, w: 3.4, h: 1.5, soft: true });
  }
};

export const stage = (id: number, t: number, b: BridgeState, cam: CamInfo): Stage => {
  const out: Stage = { places: [], fx: [] };
  const s = SHOTS[id - 1], tau = s.tau(t);
  LNAME = s.light;
  findSun(cam, SUN);

  if (s.towns) townsfolkAt(cam, t, out, id === 2 || id === 16);
  windStreaks(t, out, s.wind ?? 0, id === 14 ? -4 : 0, id === 14 ? 14 : 36);

  // Shot 3: Leon Moisseiff with blueprint on the near bank
  if (id === 3) {
    const fo: FrontOpts = { mode: "stand", expr: "grin", prop: "blueprint", blink: lidAt(t, 12), facing: 1 };
    out.places.push(person(cam, { i: 12, o: ENGINEER, okey: "eng" }, -5.4, D0, -34.5, { side: false, mirror: false }, fo, {}));
    blob(out, -5.4, D0, -34.5);
  }

  // Shot 5: seasick driver leaning near a car on the undulating bridge
  if (id === 5) {
    const z = -10.5, x = 0.8, y = deckSurfaceY(x, z, b), roll = twistAt(z, b);
    const expr: Expr = t < 18.8 ? "nervous" : "pained";
    out.places.push(person(cam, { i: 25, o: FOLK[0], okey: "f0" }, x, y, z, { side: false, mirror: false }, { mode: "stand", expr, blink: lidAt(t, 25) }, {}, 1, roll));
  }

  // Shot 6: thrill-seekers paying toll & cheering on the roller-coaster span
  if (id === 6) {
    for (const [i, x, z, ex] of [[31, -1.6, -33.2, "laugh"], [32, 0.2, -32.8, "grin"], [33, 2.4, -12, "laugh"], [34, -2.2, -4, "grin"]] as const) {
      const onBridge = z > -30;
      const y = onBridge ? deckSurfaceY(x, z, b) : D0;
      const roll = onBridge ? twistAt(z, b) : 0;
      const fo: FrontOpts = { mode: "stand", expr: ex, wave: q(Math.sin(t * 10 + i), 30), blink: lidAt(t, i) };
      out.places.push(person(cam, { i, o: FOLK[i % 6], okey: `f${i % 6}` }, x, y, z, { side: false, mirror: false }, fo, {}, 1, roll));
      if (!onBridge) blob(out, x, D0, z);
    }
  }

  // Shot 8: Reporter Leonard Coatsworth crawling on all fours off the twisting span
  if (id === 8) {
    const u = clamp01((t - 31.73) / 4.4);
    const z = -16.5 - u * 5.8, x = -0.35, y = deckSurfaceY(x, z, b) + 0.22, roll = twistAt(z, b);
    const phase = q((t * 1.4) % 1, 60);
    const light = light2D(cam, true), lid = lidAt(t, 44);
    const key = `CRAWL|${phase}|${q(light)}|${lid}`;
    out.places.push({
      key, x, y, z, scale: 1, mirror: true, roll,
      yaw: Math.atan2(cam.pos.x - x, cam.pos.z - z),
      draw: (p) => bodyCrawl(p, REPORTER, phase, "shock", light, lid, 4),
      size: [1080, 1800, 1.8],
    });
  }

  // Shot 9: Snap & splash FX on Puget Sound
  if (id === 9) {
    snapFx(tau, [3.0, D0 + 3.8, -10.5], out);
    splashFx(tau, out);
    if (tau > SNAP - 0.8 && tau < SNAP) creakFx(t, [[3.0, D0 + 3.9, -10.5], [-3.0, D0 + 3.9, -10.5]], out, 0.9);
  }

  // Shot 10: Drivers + Leonard safe & relieved on the bank
  if (id === 10) {
    const spots: [number, number, Outfit, Expr][] = [
      [-4.2, -34.0, REPORTER, "relief_open"],
      [-5.6, -34.6, FOLK[0], "relief"],
      [-3.1, -35.2, FOLK[2], "smile"],
      [-4.8, -36.1, FOLK[4], "relief"],
    ];
    spots.forEach(([x, z, o, expr], i) => {
      out.places.push(person(cam, { i: 50 + i, o, okey: i === 0 ? "rep" : `f${i}` }, x, D0, z, { side: false, mirror: false }, { mode: "stand", expr, blink: lidAt(t, 50 + i) }, {}));
      blob(out, x, D0, z);
    });
  }

  // Shot 11: Prof. Farquharson beside his 16mm camera holding wind-tunnel study
  if (id === 11) {
    const fo: FrontOpts = { mode: "stand", expr: t < 45.2 ? "nervous" : "pained", prop: "blueprint", blink: lidAt(t, 61), facing: -1 };
    out.places.push(person(cam, { i: 61, o: PROFESSOR, okey: "prof" }, 6.3, D0, -33.2, { side: false, mirror: false }, fo, {}));
    blob(out, 6.3, D0, -33.2, 1.08);
    out.fx.push({ key: `cam16|${q(t % 1, 24)}`, cw: 320, ch: 420, draw: (p) => fxCamera(p, t), x: 5.1, y: D0 + 0.95, z: -32.7, w: 1.35, h: 1.78 });
    blob(out, 5.1, D0, -32.7, 0.7);
  }

  // Shot 13: Fan + strip of paper analogy in the golden-hour park
  if (id === 13) {
    const px = PARK[0] + 0.80, pz = PARK[2];
    const so: SideOpts = { mode: "stand", expr: "smile", blink: lidAt(t, 77) };
    const pl = person(cam, { i: 77, o: ENGINEER, okey: "eng" }, px, D0, pz, { side: true, mirror: true }, {}, so);
    out.places.push({ ...pl, yaw: Math.PI });
    blob(out, px, D0, pz);
    // swirling wind puffs between fan and paper
    for (let k = 0; k < 2; k++) {
      out.fx.push({ key: `windfan|${q((t + k * 0.4) % 0.8, 24)}`, cw: 400, ch: 180, draw: (p) => fxWind(p, t + k * 0.4), x: PARK[0] - 0.15, y: D0 + 1.32 + (k - 0.5) * 0.15, z: pz - 0.12, w: 1.15, h: 0.5, soft: true });
    }
  }

  // Shot 15: Engineer + Prof beside the wind-tunnel / open-truss sign
  if (id === 15) {
    out.places.push(person(cam, { i: 81, o: ENGINEER, okey: "eng" }, 3.45, D0, -31.8, { side: false, mirror: false }, { mode: "stand", expr: "smile", prop: "blueprint", blink: lidAt(t, 81), facing: -1 }, {}));
    blob(out, 3.45, D0, -31.8);
    out.places.push(person(cam, { i: 82, o: PROFESSOR, okey: "prof" }, 4.65, D0, -32.3, { side: false, mirror: false }, { mode: "stand", expr: "relief", blink: lidAt(t, 82), facing: -1 }, {}));
    blob(out, 4.65, D0, -32.3, 1.08);
  }

  return out;
};

// ---------------- one-off effects ----------------
export const snapFx = (tau: number, at: V3, out: Stage) => {
  if (tau >= SNAP && tau < SNAP + 0.5) {
    const u = (tau - SNAP) / 0.5;
    out.fx.push({ key: `bigburst${q(u, 30)}`, cw: 500, ch: 500, draw: (p) => fxBurst(p, q(u, 30)), x: at[0], y: at[1], z: at[2], w: 2.2, h: 2.2 });
  }
};
export const splashFx = (tau: number, out: Stage) => {
  const u = (tau - DROP1) / 1.25;
  if (u < 0 || u >= 1) return;
  for (const [x, z, s] of [[-2.5, -16, 1.2], [2.5, -10, 1.1], [-2.0, 2, 1.3], [2.2, 12, 1.0], [0, -4, 1.5]] as const) {
    out.fx.push({ key: `splash${q(u, 30)}`, cw: 800, ch: 800, draw: (p) => fxSplash(p, q(u, 30)), x, y: 2.6 * s, z, w: 8 * s, h: 8 * s });
    out.fx.push({ key: `ring${q(u, 30)}`, cw: 600, ch: 600, draw: (p) => fxRing(p, q(u, 30)), x, y: 0.04, z, w: 9 * s, h: 9 * s, flat: true });
  }
};
export const creakFx = (t: number, pts: V3[], out: Stage, size = 0.8) =>
  pts.forEach(([x, y, z], i) => {
    const u = q((t * 1.3 + i * 0.37) % 1, 30);
    out.fx.push({ key: `creak${u}`, cw: 300, ch: 300, draw: (p) => fxCreak(p, u), x, y, z, w: size, h: size, rot: i * 0.6 - 0.6 });
  });
export { FPS };
