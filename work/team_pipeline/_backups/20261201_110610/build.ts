// Static & interactive 3D farm world for "The Farmer and the Golden Goose" (greedy3d):
// Unified cut-free estate at Y=0 datum: sculpted pastel valley & 360-deg hills, cobbled courtyard & south market lane,
// open hero barn (wide +/-115 deg outward doors, rafters, skylight, nest, worktable, cleaver, chest, 18 gold piles,
// golden egg), thatch starter cottage & porch bench, south striped market stall & handcart, rising 2-story manor &
// blooming apple orchard, plus foreground bokeh framing props.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  rng, ctex, rep, brick, facadeHD, roofHD, stoneHD, cobbleHD, grassHD, planksHD,
  hayHD, thatchHD, barnWoodHD, earthPathHD, goldCoinHD, beam,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type FarmRefs = {
  manorGroup: THREE.Group;
  orchardGroup: THREE.Group;
  eggMesh: THREE.Group;
  goldPiles: THREE.Mesh[];
  cleaverGroup: THREE.Group;
  lanternFlames: THREE.Mesh[];
  barnGlows: THREE.PointLight[];
};

// ---------------- materials (shared, cached) ----------------
const mats = new Map<string, THREE.Material>();
export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const lamPhong = (key: string, make: () => THREE.MeshPhongMaterialParameters, liftK = 0.2) => {
  let m = mats.get(key) as THREE.MeshPhongMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial(make()), liftK);
    mats.set(key, m);
  }
  return m;
};

const lamOf = new Map<string, THREE.MeshLambertMaterial>();
const GREENS = ["#6ba14d", "#5f9446", "#78ac59"];
const RECOLOR: Record<string, string> = {
  grass: "#74ab4f", leafsDark: "#538443", woodBark: "#8a5a3c", woodInner: "#e8cfa4",
  wood: "#a8724a", woodDark: "#7a4f33", dirt: "#9b7a52", stone: "#c2b7a6",
};
const toLambert = (m: THREE.Material) => {
  let l = lamOf.get(m.uuid);
  if (!l) {
    const s = m as THREE.MeshStandardMaterial;
    const col = m.name === "leafsGreen" ? GREENS[lamOf.size % 3] : RECOLOR[m.name];
    l = twoTone(new THREE.MeshLambertMaterial({
      color: col ? new THREE.Color(col) : s.color?.clone() ?? new THREE.Color("#ffffff"),
      map: s.map ?? null,
      side: s.side,
      alphaTest: s.alphaTest,
    }));
    lamOf.set(m.uuid, l);
  }
  return l;
};

// ---------------- geometry pieces ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

/** quad a,b,c,d counter-clockwise seen from its front; uv (u0,v0) at a, (u1,v1) at c */
export const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, u1 = 1, v1 = 1, u0 = 0, v0 = 0) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, uv0 = [0, 0], uv1 = [1, 0], uv2 = [0.5, 1]) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([...uv0, ...uv1, ...uv2], 2));
  return g;
};

/** axis box from min to max, texture tiled every `tile` metres (0 = one image per face) */
export const boxGeo = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z], [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (a: number) => (tile ? a / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    quad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(quad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false)!;
};

const M4 = (px: number, py: number, pz: number, yaw = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));

/** collects pieces by material and merges them into one static mesh per material */
export class Batch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal)); else x.computeVertexNormals();
    x.setAttribute("uv", src.attributes.uv ? f32(src.attributes.uv) : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2));
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x); else this.g.set(mat, [x]);
  }
  addObject(o: THREE.Object3D, m: THREE.Matrix4) {
    o.updateMatrixWorld(true);
    o.traverse((c) => {
      const mesh = c as THREE.Mesh;
      if (!mesh.isMesh) return;
      this.add(mesh.geometry, toLambert(Array.isArray(mesh.material) ? mesh.material[0] : mesh.material), new THREE.Matrix4().multiplyMatrices(m, mesh.matrixWorld));
    });
  }
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mg = mergeGeometries(list, false);
      if (!mg) continue;
      const mesh = new THREE.Mesh(mg, mat);
      mesh.castShadow = cast; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

export type Ray = { o: THREE.Vector3; d: THREE.Vector3; len: number; core: boolean };

// ---------------- cartoon vegetation (soft pastel olive-sage meadows) ----------------
export type VegKind = "round" | "fat" | "tall" | "cone" | "bush" | "hedge" | "apple";
const LEAF = ["#6ba14d", "#5f9446", "#78ac59", "#699a51", "#538443"];

const leafTex = (i: number) => ctex("leafHD" + i, 256, 128, (g, r) => {
  const base = new THREE.Color(LEAF[i % LEAF.length]);
  const top = base.clone().offsetHSL(0.012, 0.02, 0.08);
  const bot = base.clone().offsetHSL(-0.015, 0.0, -0.07);
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, "#" + top.getHexString()); gr.addColorStop(0.42, "#" + base.getHexString()); gr.addColorStop(1, "#" + bot.getHexString());
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  for (let k = 0; k < 46; k++) {
    const x = r() * 256, y = 10 + r() * 108, rad = 5 + r() * 9, light = y < 64 ? r() < 0.7 : r() < 0.25;
    for (const ox of [-256, 0, 256]) {
      g.strokeStyle = light ? "rgba(225,248,180,0.22)" : "rgba(42,76,38,0.2)"; g.lineWidth = 2.5; g.lineCap = "round";
      g.beginPath(); g.arc(x + ox, y + rad * 0.6, rad, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    }
  }
});

const leafMat = (i: number) => lam("leafHD" + i, () => ({ map: leafTex(i), side: THREE.DoubleSide }));
const barkMat = () => lam("barkHD", () => ({ color: "#8f5d3b" }));
const vegGeo = new Map<string, THREE.BufferGeometry>();

const lobeGeo = (q: number) => {
  const k = "lobe" + q;
  let g = vegGeo.get(k);
  if (!g) { g = new THREE.SphereGeometry(1, [20, 14, 10][q], [14, 10, 7][q]); vegGeo.set(k, g); }
  return g;
};
const trunkGeo = () => {
  let g = vegGeo.get("trunk");
  if (!g) { g = new THREE.CylinderGeometry(0.6, 1, 1, 10, 1, true).translate(0, 0.5, 0); vegGeo.set("trunk", g); }
  return g;
};
const hedgeGeo = () => {
  let g = vegGeo.get("hedge");
  if (!g) {
    g = new THREE.BoxGeometry(1, 1, 1, 18, 10, 10);
    const p = g.attributes.position as THREE.BufferAttribute, n = g.attributes.normal as THREE.BufferAttribute;
    const R = [0.106, 0.29, 0.385], v = new THREE.Vector3(), e = new THREE.Vector3(), q = [0, 0, 0];
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      for (let a = 0; a < 3; a++) {
        const c = v.getComponent(a), lim = a === 1 && c < 0 ? 0.5 : 0.5 - R[a];
        q[a] = THREE.MathUtils.clamp(c, -lim, lim); e.setComponent(a, (c - q[a]) / R[a]);
      }
      const L = e.length();
      if (L < 1e-6) continue;
      e.divideScalar(L);
      p.setXYZ(i, q[0] + e.x * R[0], q[1] + e.y * R[1], q[2] + e.z * R[2]);
      const nn = new THREE.Vector3(e.x / R[0], e.y / R[1], e.z / R[2]).normalize();
      n.setXYZ(i, nn.x, nn.y, nn.z);
    }
    g.translate(0, 0.5, 0);
    vegGeo.set("hedge", g);
  }
  return g;
};
const yawQ = (a: number) => new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), a);

/** Add one rounded storybook tree/bush/hedge/apple tree to a batch */
export const addVeg = (b: Batch, k: VegKind, x: number, y: number, z: number, h: number, seed: number, q = 0) => {
  const r = rng(Math.abs(Math.floor(seed)) % 200000 + 7), U = (a: number, c: number) => a + (c - a) * r();
  const leaf = leafMat(k === "cone" ? 4 : k === "hedge" ? 1 : Math.floor(r() * 4)), lobe = lobeGeo(q), yaw = r() * 6.28;
  const put = (px: number, py: number, pz: number, rad: number, sy = 0.9) =>
    b.add(lobe, leaf, new THREE.Matrix4().compose(V(x + px, y + py, z + pz), yawQ(r() * 6.28), V(rad, rad * sy, rad)));
  const trunk = (th: number, tr: number) =>
    b.add(trunkGeo(), barkMat(), new THREE.Matrix4().compose(V(x, y - 0.15, z), yawQ(yaw), V(tr, th + 0.15, tr)));
  const ring = (n: number, dist: number, r0: number, r1: number, cy: number, dy: number) => {
    const a0 = r() * 6.28;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i * 6.28) / n + U(-0.35, 0.35), dd = dist * U(0.85, 1.12);
      put(Math.cos(a) * dd, cy + U(-dy, dy), Math.sin(a) * dd, U(r0, r1));
    }
  };
  if (k === "round" || k === "fat" || k === "apple") {
    const f = k === "fat" || k === "apple";
    trunk((f ? 0.42 : 0.48) * h, 0.055 * h);
    const cy = (f ? 0.58 : 0.64) * h;
    put(0, cy, 0, (f ? 0.29 : 0.26) * h);
    ring(f ? 5 : 4, (f ? 0.22 : 0.18) * h, (f ? 0.19 : 0.17) * h, (f ? 0.23 : 0.21) * h, cy - 0.05 * h, 0.04 * h);
    put(U(-0.05, 0.05) * h, cy + (f ? 0.15 : 0.17) * h, U(-0.05, 0.05) * h, (f ? 0.19 : 0.17) * h);
    if (k === "apple") {
      const appleM = lam("orchardApple", () => ({ color: "#cf5342" }));
      const blossomM = lam("orchardBlossom", () => ({ color: "#f9e3e6" }));
      const fruitG = lobeGeo(2);
      for (let i = 0; i < 8; i++) {
        const a = U(0, 6.28), rr2 = U(0.24, 0.40) * h, py = cy + U(-0.14, 0.18) * h;
        b.add(fruitG, i % 3 === 0 ? blossomM : appleM, M4(x + Math.cos(a) * rr2, y + py, z + Math.sin(a) * rr2, 0, 0.09, 0.09, 0.09));
      }
    }
  } else if (k === "tall") {
    trunk(0.34 * h, 0.045 * h);
    put(0, 0.47 * h, 0, 0.17 * h, 1.3);
    put(U(-0.03, 0.03) * h, 0.65 * h, U(-0.03, 0.03) * h, 0.15 * h, 1.3);
    put(0, 0.82 * h, 0, 0.11 * h, 1.25);
    ring(3, 0.1 * h, 0.1 * h, 0.12 * h, 0.55 * h, 0.06 * h);
  } else if (k === "cone") {
    trunk(0.2 * h, 0.05 * h);
    put(0, 0.3 * h, 0, 0.26 * h, 0.62);
    put(0, 0.5 * h, 0, 0.2 * h, 0.66);
    put(0, 0.68 * h, 0, 0.14 * h, 0.75);
    put(0, 0.84 * h, 0, 0.08 * h, 1.0);
  } else if (k === "bush") {
    put(0, 0.46 * h, 0, 0.5 * h);
    ring(3, 0.42 * h, 0.32 * h, 0.38 * h, 0.32 * h, 0.04 * h);
  } else {
    b.add(hedgeGeo(), leaf, new THREE.Matrix4().compose(V(x, y - 0.06, z), new THREE.Quaternion(), V(3.3, h + 0.06, Math.max(0.9, h * 0.78))));
  }
};

// ---------------- custom farm set-dressing textures ----------------
const sackTex = () => ctex("farmSack", 256, 256, (g, r) => {
  g.fillStyle = "#c8a979"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(128,96,58,0.28)"; g.lineWidth = 2;
  for (let i = 0; i < 256; i += 10) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  g.fillStyle = "#b55242"; g.fillRect(0, 108, 256, 18);
  g.fillStyle = "#4c6f88"; g.fillRect(0, 134, 256, 10);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = "rgba(110,80,45,0.14)";
    g.beginPath(); g.ellipse(r() * 256, r() * 256, 14 + r() * 24, 10 + r() * 18, 0, 0, Math.PI * 2); g.fill();
  }
});

const barrelTex = () => ctex("farmBarrel", 256, 256, (g) => {
  g.fillStyle = "#9c683d"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = (x / 32) % 2 ? "#a87346" : "#935f36";
    g.fillRect(x, 0, 30, 256);
    g.fillStyle = "#4f2c18"; g.fillRect(x + 30, 0, 2, 256);
  }
  for (const y of [32, 118, 204]) {
    g.fillStyle = "#4b4752"; g.fillRect(0, y, 256, 20);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, y + 2, 256, 3);
  }
});

const awningTex = () => ctex("farmAwning", 512, 512, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#f4ead4" : "#c6503e";
    g.fillRect(i * 64, 0, 64, 512);
    g.fillStyle = "rgba(60,30,20,0.08)";
    g.fillRect(i * 64 + 58, 0, 6, 512);
  }
  g.fillStyle = "rgba(65,35,25,0.16)";
  g.fillRect(0, 488, 512, 24);
});

const marketSignTex = () => ctex("farmMarketSign", 512, 256, (g) => {
  g.fillStyle = "#5c3c27"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#45404b"; g.fillRect(18, 18, 476, 220);
  g.strokeStyle = "#d9b46c"; g.lineWidth = 6; g.strokeRect(24, 24, 464, 208);
  g.fillStyle = "#f7eed8"; g.textAlign = "center"; g.font = "bold 54px Georgia, serif";
  g.fillText("FARM MARKET", 256, 110);
  g.fillStyle = "#ffd66b"; g.font = "bold 36px Georgia, serif";
  g.fillText("EGGS  •  BREAD  •  APPLES", 256, 178);
});

const bannerTex = (col: string) => ctex("manorBanner_" + col, 256, 512, (g) => {
  g.fillStyle = col; g.fillRect(0, 0, 256, 512);
  g.strokeStyle = "#dfb356"; g.lineWidth = 10; g.strokeRect(20, 20, 216, 472);
  g.fillStyle = "#f5ead2";
  g.beginPath(); g.arc(128, 220, 56, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#dfb356";
  g.beginPath(); g.moveTo(128, 176); g.lineTo(160, 220); g.lineTo(128, 264); g.lineTo(96, 220); g.closePath(); g.fill();
});

// ---------------- procedural prop sub-builders ----------------
function addBarrel(b: Batch, x: number, y: number, z: number, scale = 1, yaw = 0) {
  const m = lam("barrelMat", () => ({ map: barrelTex() }));
  const capM = lam("woodOak", () => ({ color: "#a67042" }));
  b.add(new THREE.CylinderGeometry(0.32, 0.29, 0.74, 14).translate(0, 0.37, 0), m, M4(x, y, z, yaw, scale, scale, scale));
  b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 14).translate(0, 0.73, 0), capM, M4(x, y, z, yaw, scale, scale, scale));
}

function addSacks(b: Batch, x: number, y: number, z: number, scale = 1, yaw = 0) {
  const m = lam("sackMat", () => ({ map: sackTex() }));
  const tieM = lam("ropeMat", () => ({ color: "#b68f58" }));
  const base = M4(x, y, z, yaw, scale, scale, scale);
  const put = (dx: number, dy: number, dz: number, sx: number, sy: number, sz: number, ry = 0) => {
    const gm = base.clone().multiply(M4(dx, dy, dz, ry, sx, sy, sz));
    b.add(new THREE.SphereGeometry(0.26, 12, 10), m, gm);
    b.add(new THREE.CylinderGeometry(0.08, 0.11, 0.07, 8), tieM, base.clone().multiply(M4(dx, dy + 0.22 * sy, dz, ry, 1, 1, 1)));
  };
  put(0, 0.19, 0, 1.22, 0.75, 0.92, 0.1);
  put(0.28, 0.16, 0.12, 1.05, 0.68, 0.88, -0.4);
  put(-0.08, 0.42, 0.04, 0.95, 0.65, 0.82, 0.5);
}

function addHayBale(b: Batch, x: number, y: number, z: number, yaw = 0, w = 0.95, h = 0.48, d = 0.58) {
  const hm = lam("hayMat", () => ({ map: rep(hayHD(), 1.2, 0.7), side: THREE.DoubleSide }));
  const tieM = lam("twineMat", () => ({ color: "#8c6533" }));
  const M = M4(x, y, z, yaw);
  b.add(boxGeo(V(-w / 2, 0, -d / 2), V(w / 2, h, d / 2), 0.9, true), hm, M);
  for (const sx of [-w * 0.26, w * 0.26]) {
    b.add(boxGeo(V(sx - 0.015, -0.005, -d / 2 - 0.008), V(sx + 0.015, h + 0.005, d / 2 + 0.008), 0, true), tieM, M);
  }
}

function addPail(b: Batch, x: number, y: number, z: number) {
  const wood = lam("woodOak", () => ({ color: "#a67042" }));
  const iron = lam("ironMat", () => ({ color: "#4d4a54" }));
  b.add(new THREE.CylinderGeometry(0.17, 0.13, 0.30, 12).translate(0, 0.15, 0), wood, M4(x, y, z));
  b.add(new THREE.TorusGeometry(0.165, 0.013, 6, 16).rotateX(Math.PI / 2), iron, M4(x, y + 0.25, z));
  b.add(new THREE.TorusGeometry(0.16, 0.011, 6, 16, Math.PI), iron, M4(x, y + 0.29, z));
}

function addCrate(b: Batch, x: number, y: number, z: number, yaw: number, kind: "apples" | "bread" | "eggs") {
  const crateM = lam("crateWood", () => ({ map: rep(barnWoodHD(), 0.7, 0.7) }));
  const M = M4(x, y, z, yaw);
  b.add(boxGeo(V(-0.34, 0, -0.26), V(0.34, 0.05, 0.26), 1, true), crateM, M);
  for (const sx of [-0.32, 0.32]) b.add(boxGeo(V(sx - 0.025, 0.04, -0.26), V(sx + 0.025, 0.28, 0.26), 1), crateM, M);
  for (const sz of [-0.24, 0.24]) b.add(boxGeo(V(-0.34, 0.04, sz - 0.025), V(0.34, 0.28, sz + 0.025), 1), crateM, M);
  if (kind === "apples") {
    const red = lam("orchardApple", () => ({ color: "#cf5342" }));
    const gold = lam("appleGold", () => ({ color: "#c2ba4a" }));
    const sp = new THREE.SphereGeometry(0.065, 10, 8);
    for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
      b.add(sp, (ix + iz) % 3 === 0 ? gold : red, M.clone().multiply(M4(ix * 0.12, 0.19 + ((ix + iz) & 1) * 0.04, iz * 0.13)));
    }
  } else if (kind === "bread") {
    const crust = lam("breadCrust", () => ({ color: "#d69448" }));
    const loaf = new THREE.SphereGeometry(0.09, 10, 8);
    for (const [lx, ly, lz, ry] of [[-0.14, 0.18, -0.07, 0.2], [0.12, 0.18, -0.05, -0.3], [-0.04, 0.19, 0.09, 0.1], [0.06, 0.26, 0.0, 0.6]]) {
      b.add(loaf, crust, M.clone().multiply(M4(lx, ly, lz, ry, 1.5, 0.72, 0.92)));
    }
  } else {
    const hayM = lam("hayMat", () => ({ map: rep(hayHD(), 1, 1), side: THREE.DoubleSide }));
    const eggW = lam("eggWhite", () => ({ color: "#f6efe0" }));
    b.add(boxGeo(V(-0.29, 0.05, -0.21), V(0.29, 0.16, 0.21), 0.5), hayM, M);
    const sg = new THREE.SphereGeometry(0.048, 10, 8);
    for (const [ex, ez] of [[-0.14, -0.07], [0.02, -0.08], [0.16, -0.04], [-0.08, 0.07], [0.11, 0.08]]) {
      b.add(sg, eggW, M.clone().multiply(M4(ex, 0.19, ez, 0, 1, 1.32, 1)));
    }
  }
}

function addWheel(b: Batch, x: number, y: number, z: number, rad: number, yaw = 0, tilt = 0) {
  const wood = lam("woodOak", () => ({ color: "#9c683d" }));
  const iron = lam("ironMat", () => ({ color: "#4d4a54" }));
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, tilt));
  const M = new THREE.Matrix4().compose(V(x, y, z), q, V(1, 1, 1));
  b.add(new THREE.TorusGeometry(rad, 0.045, 8, 22), wood, M);
  b.add(new THREE.TorusGeometry(rad + 0.03, 0.018, 6, 22), iron, M);
  b.add(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 10).rotateX(Math.PI / 2), wood, M);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const spM = M.clone().multiply(new THREE.Matrix4().makeRotationZ(a));
    b.add(new THREE.CylinderGeometry(0.022, 0.022, rad * 1.9, 6), wood, spM);
  }
}

function addFlowerBox(b: Batch, x: number, y: number, z: number, w = 1.2, yaw = 0) {
  const boxM = lam("woodDark", () => ({ color: "#754b2f" }));
  const leaf = leafMat(2);
  const fCols = [lam("flPink", () => ({ color: "#e88b98" })), lam("flGold", () => ({ color: "#f0c858" })), lam("flCream", () => ({ color: "#f7f1de" }))];
  const M = M4(x, y, z, yaw);
  b.add(boxGeo(V(-w / 2, 0, -0.14), V(w / 2, 0.22, 0.14), 1, true), boxM, M);
  const sp = new THREE.SphereGeometry(0.11, 8, 6);
  const fl = new THREE.SphereGeometry(0.055, 7, 6);
  const n = Math.max(3, Math.round(w / 0.28));
  for (let i = 0; i < n; i++) {
    const px = -w * 0.36 + (i / Math.max(1, n - 1)) * w * 0.72;
    b.add(sp, leaf, M.clone().multiply(M4(px, 0.25, 0, 0, 1.2, 0.75, 1.0)));
    b.add(fl, fCols[i % fCols.length], M.clone().multiply(M4(px + 0.04, 0.33, 0.03)));
  }
}

/** Add a hanging brass lantern with HDR flame on NOINK layer */
function addBrassLantern(
  b: Batch, parent: THREE.Group, lanternFlames: THREE.Mesh[],
  x: number, y: number, z: number, hangTopY: number | null,
) {
  const brass = lamPhong("brassMat", () => ({ color: "#d8a848", specular: "#fff3bd", shininess: 65 }));
  const iron = lam("ironMat", () => ({ color: "#4d4a54" }));
  if (hangTopY !== null && hangTopY > y + 0.22) {
    const len = hangTopY - (y + 0.18);
    b.add(new THREE.CylinderGeometry(0.014, 0.014, len, 6), iron, M4(x, y + 0.18 + len / 2, z));
  }
  b.add(new THREE.CylinderGeometry(0.04, 0.15, 0.09, 8), brass, M4(x, y + 0.14, z));
  b.add(new THREE.CylinderGeometry(0.12, 0.09, 0.05, 8), brass, M4(x, y - 0.16, z));
  for (const [dx, dz] of [[-0.09, -0.09], [0.09, -0.09], [-0.09, 0.09], [0.09, 0.09]]) {
    b.add(new THREE.CylinderGeometry(0.011, 0.011, 0.28, 6), iron, M4(x + dx, y - 0.01, z + dz));
  }
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.068, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.0, 0.65), toneMapped: false }),
  );
  flame.scale.set(0.85, 1.35, 0.85);
  flame.position.set(x, y - 0.02, z);
  flame.layers.set(NOINK);
  parent.add(flame);
  lanternFlames.push(flame);
}

/** Smooth continuous bowl terrain around flat farmyard (y=0 inside r<=26 m) */
function buildTerrain(b: Batch) {
  const bowlY = (x: number, z: number) => {
    const r = Math.hypot(x, z);
    if (r <= 26) return 0;
    const t = Math.min(1, (r - 26) / 140);
    const wave = 0.55 * Math.sin(x * 0.032) * Math.cos(z * 0.03) + 0.35 * Math.sin((x + z) * 0.02);
    return t * t * 14.0 + t * (1.6 + wave * 1.4);
  };
  const radii = [0, 8, 16, 26, 36, 50, 70, 96, 130, 175, 230, 300, 390, 490];
  const segs = 64;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const pushV = (x: number, z: number) => {
    const y = bowlY(x, z);
    const eps = 1.0;
    const nx = bowlY(x - eps, z) - bowlY(x + eps, z);
    const nz = bowlY(x, z - eps) - bowlY(x, z + eps);
    const n = V(nx, 2 * eps, nz).normalize();
    pos.push(x, y, z); nor.push(n.x, n.y, n.z); uv.push(x / 4, z / 4);
  };
  for (let ri = 0; ri < radii.length - 1; ri++) {
    const r0 = radii[ri], r1 = radii[ri + 1];
    for (let si = 0; si < segs; si++) {
      const a0 = (si / segs) * Math.PI * 2, a1 = ((si + 1) / segs) * Math.PI * 2;
      const x00 = Math.cos(a0) * r0, z00 = Math.sin(a0) * r0;
      const x10 = Math.cos(a1) * r0, z10 = Math.sin(a1) * r0;
      const x01 = Math.cos(a0) * r1, z01 = Math.sin(a0) * r1;
      const x11 = Math.cos(a1) * r1, z11 = Math.sin(a1) * r1;
      if (ri === 0) {
        pushV(0, 0); pushV(x11, z11); pushV(x01, z01);
      } else {
        pushV(x00, z00); pushV(x10, z10); pushV(x11, z11);
        pushV(x00, z00); pushV(x11, z11); pushV(x01, z01);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const grassM = lam("grassHD", () => ({ map: grassHD() }));
  b.add(g, grassM);
  return bowlY;
}

/** Helper: pitched roof slab or wall panel using quad up/down */
function addPitchedRoof(
  b: Batch, mat: THREE.Material,
  x0: number, x1: number, zLo: number, zHi: number, yLo: number, yHi: number, tileU = 3.5, tileV = 3.5,
) {
  const len = Math.hypot(zHi - zLo, yHi - yLo);
  const u = (x1 - x0) / tileU, v = len / tileV;
  if (zLo < zHi) {
    b.add(quad(V(x0, yLo, zLo), V(x1, yLo, zLo), V(x1, yHi, zHi), V(x0, yHi, zHi), u, v), mat);
  } else {
    b.add(quad(V(x1, yLo, zLo), V(x0, yLo, zLo), V(x0, yHi, zHi), V(x1, yHi, zHi), u, v), mat);
  }
}

function addFenceRun(b: Batch, x0: number, z0: number, x1: number, z1: number, y = 0, posts = 4) {
  const wood = lam("fenceWood", () => ({ map: rep(beam(), 1, 1) }));
  const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), yaw = Math.atan2(dx, dz);
  for (let i = 0; i < posts; i++) {
    const t = posts === 1 ? 0 : i / (posts - 1);
    const px = x0 + dx * t, pz = z0 + dz * t;
    b.add(boxGeo(V(-0.075, 0, -0.075), V(0.075, 0.98, 0.075), 1, true), wood, M4(px, y, pz, yaw));
    b.add(boxGeo(V(-0.095, 0.98, -0.095), V(0.095, 1.05, 0.095), 0, true), wood, M4(px, y, pz, yaw));
  }
  if (len > 0.2) {
    const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
    for (const ry of [0.42, 0.78]) {
      b.add(boxGeo(V(-0.04, -0.045, -len / 2), V(0.04, 0.045, len / 2), 1, true), wood, M4(mx, y + ry, mz, yaw));
    }
  }
}

/** Build the complete unified greedy3d farm estate and return animated/interactive refs */
export function buildFarm(root: THREE.Group, _kit: Kit): FarmRefs {
  const b = new Batch();
  const r = rng(42);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];

  const lanternFlames: THREE.Mesh[] = [];
  const barnGlows: THREE.PointLight[] = [];

  // Shared materials
  const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
  const earthM = lam("earthPathHD", () => ({ map: earthPathHD() }));
  const stoneM = lam("stoneHD", () => ({ map: stoneHD("stoneHD") }));
  const plinthM = lam("plinthHD", () => ({ map: stoneHD("copeHD") }));
  const planksM = lam("planksHD", () => ({ map: planksHD() }));
  const barnWallM = lam("barnWallHD", () => ({ map: barnWoodHD(), side: THREE.DoubleSide }));
  const barnRoofM = lam("barnRoofHD", () => ({ map: roofHD("#bd614a"), side: THREE.DoubleSide }));
  const thatchM = lam("thatchHD", () => ({ map: thatchHD(), side: THREE.DoubleSide }));
  const timberM = lam("darkTimber", () => ({ color: "#6d462d" }));
  const oakM = lam("oakBeam", () => ({ map: rep(beam(), 1, 1) }));
  const ironM = lam("ironMat", () => ({ color: "#4d4a54" }));
  const hayM = lam("hayMat", () => ({ map: rep(hayHD(), 1.3, 1.3), side: THREE.DoubleSide }));

  // =========================================================================
  // 1. TERRAIN, COURTYARD & CURVED FARM LANES
  // =========================================================================
  const bowlY = buildTerrain(b);

  // Warm ochre farm dirt apron under cottage porch, yard margins & market plaza
  b.add(quad(V(-13.5, 0.004, 13.5), V(11.5, 0.004, 13.5), V(11.5, 0.004, -7.8), V(-13.5, 0.004, -7.8), 6.25, 5.3), earthM);
  b.add(quad(V(-4.8, 0.004, 24.5), V(4.8, 0.004, 24.5), V(4.8, 0.004, 13.5), V(-4.8, 0.004, 13.5), 2.4, 2.75), earthM);

  // Smooth cobblestone Courtyard & full Market Plaza (eliminates hard ground seam under market!)
  b.add(quad(V(-8.5, 0.008, 12.0), V(10.0, 0.008, 12.0), V(10.0, 0.008, -6.0), V(-8.5, 0.008, -6.0), 4.6, 4.5), cobbleM);
  b.add(quad(V(-4.2, 0.008, 22.0), V(4.2, 0.008, 22.0), V(4.2, 0.008, 13.5), V(-4.2, 0.008, 13.5), 2.1, 2.1), cobbleM);

  // Curved south cobblestone lane (x in [-1.8, +1.8], z in [+4.0, +24.0]) + plaza flare
  const roadSegs = 16;
  for (let i = 0; i < roadSegs; i++) {
    const t0 = i / roadSegs, t1 = (i + 1) / roadSegs;
    const z0 = 4.0 + t0 * 20.0, z1 = 4.0 + t1 * 20.0;
    const cx0 = 0.28 * Math.sin(t0 * Math.PI), cx1 = 0.28 * Math.sin(t1 * Math.PI);
    const hw0 = z0 > 15.5 ? 1.8 + 0.9 * Math.sin(((z0 - 15.5) / 8.5) * Math.PI) : 1.8;
    const hw1 = z1 > 15.5 ? 1.8 + 0.9 * Math.sin(((z1 - 15.5) / 8.5) * Math.PI) : 1.8;
    b.add(quad(
      V(cx0 - hw0, 0.009, z0), V(cx0 + hw0, 0.009, z0),
      V(cx1 + hw1, 0.009, z1), V(cx1 - hw1, 0.009, z1),
      (hw0 + hw1) / 4, (z1 - z0) / 4,
    ), cobbleM);
  }
  // Stepping flagstones from cottage stoop (-5.5, 6.0) & manor path (-4.5, -6.5)
  for (const [sx, sz] of [[-5.1, 6.0], [-4.3, 5.8], [-3.5, 6.1], [-5.2, -5.8], [-6.1, -6.6]]) {
    b.add(boxGeo(V(sx - 0.36, 0.0, sz - 0.28), V(sx + 0.36, 0.018, sz + 0.28), 1), plinthM);
  }

  // =========================================================================
  // 2. HERO OPEN BARN (x: +2.0..+9.0, z: -4.0..+4.0, floor y = 0.06)
  // =========================================================================
  // Plank floor + threshold ramp (x: 1.4->2.1, y: 0->0.06, z: -1.5..+1.5)
  b.add(boxGeo(V(2.0, 0.0, -4.0), V(9.0, 0.06, 4.0), 2, true), planksM);
  const rampA = V(1.4, 0.008, 1.5), rampB = V(2.05, 0.06, 1.5), rampC = V(2.05, 0.06, -1.5), rampD = V(1.4, 0.008, -1.5);
  b.add(quad(rampA, rampB, rampC, rampD, 0.5, 1.5), planksM);
  b.add(tri(V(1.4, 0.008, 1.5), V(2.05, 0.008, 1.5), V(2.05, 0.06, 1.5)), timberM);
  b.add(tri(V(2.05, 0.008, -1.5), V(1.4, 0.008, -1.5), V(2.05, 0.06, -1.5)), timberM);

  // Exterior stone foundation plinth (skipping open doorway z in [-1.45, +1.45])
  b.add(boxGeo(V(1.86, 0, -4.14), V(2.14, 0.38, -1.46), 2), stoneM);
  b.add(boxGeo(V(1.86, 0, 1.46), V(2.14, 0.38, 4.14), 2), stoneM);
  b.add(boxGeo(V(2.0, 0, -4.14), V(9.14, 0.38, -3.86), 2), stoneM);
  b.add(boxGeo(V(2.0, 0, 3.86), V(9.14, 0.38, 4.14), 2), stoneM);
  b.add(boxGeo(V(8.86, 0, -4.0), V(9.14, 0.38, 4.0), 2), stoneM);

  // West wall with REAL OPEN DOUBLE DOORWAY (z in [-1.4, +1.4], y in [0.06, 3.26])
  b.add(boxGeo(V(1.92, 0.06, -4.0), V(2.08, 3.85, -1.40), 2, true), barnWallM);
  b.add(boxGeo(V(1.92, 0.06, 1.40), V(2.08, 3.85, 4.0), 2, true), barnWallM);
  b.add(boxGeo(V(1.92, 3.26, -1.40), V(2.08, 3.85, 1.40), 2, true), barnWallM);
  // Doorway jamb posts & header lintel (clear edge at z=+-1.40, y=3.26)
  b.add(boxGeo(V(1.88, 0.06, -1.54), V(2.12, 3.38, -1.40), 1, true), timberM);
  b.add(boxGeo(V(1.88, 0.06, 1.40), V(2.12, 3.38, 1.54), 1, true), timberM);
  b.add(boxGeo(V(1.87, 3.26, -1.56), V(2.13, 3.43, 1.56), 1, true), timberM);

  // Outward-swinging double barn doors hinged at (1.92, 0.06, +-1.42) rotated +-115 deg outward!
  const addBarnDoor = (side: -1 | 1) => {
    const hz = side * 1.42;
    const yaw = side < 0 ? (-115 * Math.PI) / 180 : (115 * Math.PI) / 180;
    const M = M4(1.92, 0.06, hz, yaw);
    const z0 = side < 0 ? 0.0 : -1.36, z1 = side < 0 ? 1.36 : 0.0;
    const zMid = (z0 + z1) / 2;
    b.add(boxGeo(V(-0.035, 0.02, z0), V(0.035, 3.16, z1), 2, true), barnWallM, M);
    // Raised cross-rails & diagonal Z brace
    for (const [y0, y1] of [[0.08, 0.24], [1.50, 1.66], [2.96, 3.12]] as const) {
      b.add(boxGeo(V(-0.055, y0, z0), V(0.055, y1, z1), 1, true), timberM, M);
    }
    b.add(boxGeo(V(-0.05, 0.24, z0), V(0.05, 2.96, z0 + 0.14), 1), timberM, M);
    b.add(boxGeo(V(-0.05, 0.24, z1 - 0.14), V(0.05, 2.96, z1), 1), timberM, M);
    const diag = new THREE.BoxGeometry(0.09, 0.12, 1.75);
    const dm = M.clone().multiply(new THREE.Matrix4().compose(V(0, 1.6, zMid), new THREE.Quaternion().setFromEuler(new THREE.Euler(side < 0 ? 0.75 : -0.75, 0, 0)), V(1, 1, 1)));
    b.add(diag, timberM, dm);
    // Forged iron strap hinges
    for (const hy of [0.42, 2.74]) {
      const sz0 = side < 0 ? 0.0 : -0.78, sz1 = side < 0 ? 0.78 : 0.0;
      b.add(boxGeo(V(-0.062, hy - 0.04, sz0), V(0.062, hy + 0.04, sz1), 0, true), ironM, M);
    }
  };
  addBarnDoor(-1);
  addBarnDoor(1);

  // South wall (z in [-4.08, -3.92]) with OPEN WINDOW (x in [4.2, 6.2], y in [1.2, 2.6])
  b.add(boxGeo(V(2.0, 0.06, -4.08), V(4.2, 3.85, -3.92), 2, true), barnWallM);
  b.add(boxGeo(V(6.2, 0.06, -4.08), V(9.0, 3.85, -3.92), 2, true), barnWallM);
  b.add(boxGeo(V(4.2, 0.06, -4.08), V(6.2, 1.20, -3.92), 2, true), barnWallM);
  b.add(boxGeo(V(4.2, 2.60, -4.08), V(6.2, 3.85, -3.92), 2, true), barnWallM);
  b.add(boxGeo(V(4.12, 1.15, -4.16), V(6.28, 1.24, -3.86), 1, true), timberM); // sill
  b.add(boxGeo(V(4.12, 2.56, -4.14), V(6.28, 2.68, -3.86), 1, true), timberM); // lintel
  for (const sx of [4.15, 6.25]) b.add(boxGeo(V(sx - 0.06, 1.2, -4.12), V(sx + 0.06, 2.6, -3.88), 1), timberM);
  // Open south window shutters + exterior flower box
  b.add(boxGeo(V(0, 0, -0.04), V(0.55, 1.36, 0.04), 1), timberM, M4(4.15, 1.22, -4.12, 2.35));
  b.add(boxGeo(V(-0.55, 0, -0.04), V(0, 1.36, 0.04), 1), timberM, M4(6.25, 1.22, -4.12, -2.35));
  addFlowerBox(b, 5.2, 0.96, -4.24, 1.8);

  // North wall (z in [+3.92, +4.08]) with high clerestory opening (x: 4.4..6.6, y: 2.6..3.4)
  b.add(boxGeo(V(2.0, 0.06, 3.92), V(4.4, 3.85, 4.08), 2, true), barnWallM);
  b.add(boxGeo(V(6.6, 0.06, 3.92), V(9.0, 3.85, 4.08), 2, true), barnWallM);
  b.add(boxGeo(V(4.4, 0.06, 3.92), V(6.6, 2.60, 4.08), 2, true), barnWallM);
  b.add(boxGeo(V(4.4, 3.40, 3.92), V(6.6, 3.85, 4.08), 2, true), barnWallM);
  b.add(boxGeo(V(4.36, 2.56, 3.88), V(6.64, 2.65, 4.14), 1, true), timberM);

  // East wall (x in [8.92, 9.08]) with open sunrise window behind nest (z: -1.1..+0.9, y: 1.25..2.55)
  b.add(boxGeo(V(8.92, 0.06, -4.0), V(9.08, 3.85, -1.1), 2, true), barnWallM);
  b.add(boxGeo(V(8.92, 0.06, 0.9), V(9.08, 3.85, 4.0), 2, true), barnWallM);
  b.add(boxGeo(V(8.92, 0.06, -1.1), V(9.08, 1.25, 0.9), 2, true), barnWallM);
  b.add(boxGeo(V(8.92, 2.55, -1.1), V(9.08, 3.85, 0.9), 2, true), barnWallM);
  b.add(boxGeo(V(8.86, 1.20, -1.15), V(9.16, 1.28, 0.95), 1, true), timberM);
  b.add(boxGeo(V(8.86, 2.52, -1.15), V(9.16, 2.62, 0.95), 1, true), timberM);

  // West & East gables (y = 3.85..5.85) with open hayloft vent (z in [-0.70, +0.70], y in [3.95, 4.95])
  for (const gx of [1.95, 9.05]) {
    const dir = gx < 5 ? -1 : 1;
    const M = M4(gx, 0, 0);
    // Left & right gable flanks (z: -4..-0.70, +0.70..+4.0)
    const yVent = 5.50;
    if (dir < 0) {
      b.add(quad(V(0, 3.85, -4.0), V(0, 3.85, -0.7), V(0, yVent, -0.7), V(0, 3.85, -4.0), 1.6, 1), barnWallM, M);
      b.add(quad(V(0, 3.85, 0.7), V(0, 3.85, 4.0), V(0, 3.85, 4.0), V(0, yVent, 0.7), 1.6, 1), barnWallM, M);
      b.add(quad(V(0, 4.95, -0.7), V(0, 4.95, 0.7), V(0, yVent, 0.7), V(0, yVent, -0.7), 0.7, 0.3), barnWallM, M);
      b.add(tri(V(0, yVent, -0.7), V(0, yVent, 0.7), V(0, 5.85, 0)), barnWallM, M);
    } else {
      b.add(quad(V(0, 3.85, 4.0), V(0, 3.85, 0.7), V(0, yVent, 0.7), V(0, 3.85, 4.0), 1.6, 1), barnWallM, M);
      b.add(quad(V(0, 3.85, -0.7), V(0, 3.85, -4.0), V(0, 3.85, -4.0), V(0, yVent, -0.7), 1.6, 1), barnWallM, M);
      b.add(quad(V(0, 4.95, 0.7), V(0, 4.95, -0.7), V(0, yVent, -0.7), V(0, yVent, 0.7), 0.7, 0.3), barnWallM, M);
      b.add(tri(V(0, yVent, 0.7), V(0, yVent, -0.7), V(0, 5.85, 0)), barnWallM, M);
    }
    // Loft vent sill & jambs
    b.add(boxGeo(V(-0.08, 3.85, -0.75), V(0.08, 3.96, 0.75), 1, true), timberM, M);
    b.add(boxGeo(V(-0.08, 4.92, -0.75), V(0.08, 5.02, 0.75), 1, true), timberM, M);
    for (const sz of [-0.72, 0.72]) b.add(boxGeo(V(-0.08, 3.95, sz - 0.05), V(0.08, 4.95, sz + 0.05), 1), timberM, M);
  }

  // Interior timber posts, tie-beams & pitched rafters (y = 3.72..5.85)
  for (const px of [2.16, 4.4, 6.7, 8.84]) {
    for (const pz of [-3.84, 3.84]) b.add(boxGeo(V(px - 0.08, 0.06, pz - 0.08), V(px + 0.08, 3.84, pz + 0.08), 1), timberM);
    b.add(boxGeo(V(px - 0.08, 3.70, -3.92), V(px + 0.08, 3.88, 3.92), 1, true), oakM);
    // Angled roof rafters
    for (const side of [-1, 1]) {
      const a = V(px, 3.82, side * 4.0), top = V(px, 5.82, 0);
      const mid = a.clone().add(top).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), top.clone().sub(a).normalize());
      b.add(new THREE.BoxGeometry(0.11, a.distanceTo(top), 0.13), oakM, new THREE.Matrix4().compose(mid, q, V(1, 1, 1)));
    }
  }
  b.add(boxGeo(V(1.55, 5.74, -0.09), V(9.45, 5.94, 0.09), 1, true), timberM); // Ridge beam
  for (const sz of [-3.92, 3.92]) b.add(boxGeo(V(1.85, 3.72, sz - 0.09), V(9.15, 3.90, sz + 0.09), 1, true), timberM);

  // Barn Pitched Roof with South Skylight Gable Opening (x: 3.6..7.4, z: -2.6..-0.5)
  const roofY = (z: number) => 5.88 - (Math.abs(z) / 4.45) * 2.22;
  addPitchedRoof(b, barnRoofM, 1.55, 9.45, 4.45, 0, roofY(4.45), roofY(0)); // North full slope
  addPitchedRoof(b, barnRoofM, 1.55, 3.60, -4.45, 0, roofY(-4.45), roofY(0)); // South west wing
  addPitchedRoof(b, barnRoofM, 7.40, 9.45, -4.45, 0, roofY(-4.45), roofY(0)); // South east wing
  addPitchedRoof(b, barnRoofM, 3.60, 7.40, -4.45, -2.55, roofY(-4.45), roofY(-2.55)); // South eave strip
  addPitchedRoof(b, barnRoofM, 3.60, 7.40, -0.55, 0, roofY(-0.55), roofY(0)); // South ridge strip
  // Skylight timber curb & open sunbeam louvers
  b.add(boxGeo(V(3.56, roofY(-2.55) - 0.04, -2.58), V(7.44, roofY(-2.55) + 0.08, -2.48), 1, true), timberM);
  b.add(boxGeo(V(3.56, roofY(-0.55) - 0.04, -0.58), V(7.44, roofY(-0.55) + 0.08, -0.48), 1, true), timberM);
  for (const lx of [3.60, 4.85, 6.15, 7.40]) {
    const p0 = V(lx, roofY(-2.55) + 0.02, -2.55), p1 = V(lx, roofY(-0.55) + 0.02, -0.55);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), p1.clone().sub(p0).normalize());
    b.add(new THREE.BoxGeometry(0.08, p0.distanceTo(p1), 0.08), timberM, new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), q, V(1, 1, 1)));
  }

  // ---- Barn Hero Props & Interactive Refs ----
  // 1) Woven Straw Goose Nest at (6.4, 0.06, 0.6)
  const nestX = 6.4, nestY = 0.06, nestZ = 0.6;
  b.add(new THREE.CylinderGeometry(0.46, 0.54, 0.14, 16).translate(0, 0.07, 0), hayM, M4(nestX, nestY, nestZ));
  b.add(new THREE.TorusGeometry(0.44, 0.11, 10, 22).rotateX(Math.PI / 2), hayM, M4(nestX, nestY + 0.16, nestZ));
  b.add(new THREE.TorusGeometry(0.49, 0.08, 8, 22).rotateX(Math.PI / 2), hayM, M4(nestX, nestY + 0.08, nestZ, 0.4));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    b.add(boxGeo(V(-0.18, 0, -0.03), V(0.18, 0.025, 0.03), 0.5), hayM, M4(nestX + Math.cos(a) * 0.58, nestY, nestZ + Math.sin(a) * 0.58, a + 0.5));
  }

  // 2) Golden Egg (eggMesh: THREE.Group, centered locally at (0,0,0), placed at nest bowl)
  const eggMesh = new THREE.Group();
  const eggPts: THREE.Vector2[] = [];
  for (let i = 0; i <= 20; i++) {
    const t = (i / 20) * Math.PI;
    const rad = Math.sin(t) * (0.092 - 0.018 * Math.cos(t));
    const yy = -0.125 * Math.cos(t);
    eggPts.push(new THREE.Vector2(Math.max(0, rad), yy));
  }
  const eggGeo = new THREE.LatheGeometry(eggPts, 24);
  const goldEggMat = lamPhong("goldEggMat", () => ({
    color: "#ffd23f",
    emissive: "#b5760a",
    emissiveIntensity: 0.28,
    specular: "#fff8cc",
    shininess: 95,
  }), 0.25);
  const eggBody = new THREE.Mesh(eggGeo, goldEggMat);
  eggBody.castShadow = true; eggBody.receiveShadow = true;
  eggMesh.add(eggBody);
  // Subtle HDR sparkle star on shoulder (NOINK so InkPass doesn't outline the sparkle)
  const glintMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 2.2, 0.8), depthWrite: false, toneMapped: false });
  const g1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), glintMat);
  const g2 = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.06, 0.012), glintMat);
  g1.position.set(-0.045, 0.075, 0.07); g2.position.copy(g1.position);
  g1.layers.set(NOINK); g2.layers.set(NOINK);
  eggMesh.add(g1, g2);
  eggMesh.position.set(nestX, nestY + 0.22, nestZ);
  root.add(eggMesh);

  // 3) Wooden Worktable, Folded Linen Cloth & Animated Cleaver (5.2, 0.06, -2.4)
  const tx = 5.2, ty = 0.06, tz = -2.4;
  b.add(boxGeo(V(tx - 0.84, ty + 0.80, tz - 0.44), V(tx + 0.84, ty + 0.86, tz + 0.44), 1.5, true), planksM); // tabletop (top at y=0.92)
  b.add(boxGeo(V(tx - 0.72, ty + 0.24, tz - 0.34), V(tx + 0.72, ty + 0.28, tz + 0.34), 1.5, true), planksM); // lower shelf
  for (const lx of [tx - 0.74, tx + 0.74]) for (const lz of [tz - 0.36, tz + 0.36]) {
    b.add(boxGeo(V(lx - 0.055, ty, lz - 0.055), V(lx + 0.055, ty + 0.80, lz + 0.055), 1), timberM);
  }
  // Clean white folded linen cloth at z = -2.2 resting flat on tabletop (y = 0.92)
  const linenM = lam("whiteLinen", () => ({ color: "#f4efe4" }));
  b.add(boxGeo(V(5.32, 0.92, -2.38), V(5.84, 0.945, -2.02), 0, true), linenM);
  b.add(boxGeo(V(5.35, 0.945, -2.35), V(5.81, 0.968, -2.05), 0, true), linenM);
  b.add(boxGeo(V(5.40, 0.968, -2.31), V(5.76, 0.986, -2.09), 0, true), linenM);
  // Wooden blade rack block & ceramic spice crock on back edge
  b.add(boxGeo(V(4.56, 0.92, -2.72), V(4.96, 1.02, -2.54), 1, true), timberM);
  b.add(new THREE.CylinderGeometry(0.11, 0.09, 0.22, 12).translate(0, 0.11, 0), lam("crockClay", () => ({ color: "#c9855c" })), M4(5.76, 0.92, -2.64));
  b.add(new THREE.CylinderGeometry(0.13, 0.10, 0.14, 12).translate(0, 0.07, 0), linenM, M4(5.20, 0.92, -2.65));

  // Animated Cleaver Group (origin at handle grip)
  const cleaverGroup = new THREE.Group();
  const bladeMat = lamPhong("cleaverBlade", () => ({ color: "#56525c", specular: "#cfd3df", shininess: 70 }), 0.2);
  const edgeMat = lamPhong("cleaverEdge", () => ({ color: "#cbc9d4", specular: "#ffffff", shininess: 95 }), 0.25);
  const handleMat = lam("cleaverHandle", () => ({ color: "#9c6842" }));
  const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.17, 10), handleMat);
  hdl.position.set(0, -0.06, 0); hdl.castShadow = true;
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.27, 0.015), bladeMat);
  blade.position.set(0.045, 0.16, 0); blade.castShadow = true;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.265, 0.011), edgeMat);
  edge.position.set(0.112, 0.16, 0);
  const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.02, 8).rotateX(Math.PI / 2), ironM);
  hole.position.set(0.08, 0.26, 0);
  cleaverGroup.add(hdl, blade, edge, hole);
  cleaverGroup.position.set(4.76, 0.96, -2.35);
  cleaverGroup.rotation.set(Math.PI / 2, 0.15, -0.35);
  root.add(cleaverGroup);

  // 4) Open Treasure Chest with 18 Individual Gold Pile Meshes at (7.3, 0.06, 2.55)
  const chestGroup = new THREE.Group();
  chestGroup.position.set(7.3, 0.06, 2.55);
  chestGroup.rotation.y = -0.45;
  root.add(chestGroup);

  const chestB = new Batch();
  const brassM = lamPhong("brassMat", () => ({ color: "#d8a848", specular: "#fff3bd", shininess: 65 }));
  const velvetM = lam("chestLining", () => ({ color: "#9c4738", side: THREE.DoubleSide }));
  // Chest box walls (open top: base + 4 sides + brass bands + propped lid)
  chestB.add(boxGeo(V(-0.56, 0, -0.34), V(0.56, 0.08, 0.34), 1, true), barnWallM);
  chestB.add(boxGeo(V(-0.56, 0.08, -0.34), V(0.56, 0.44, -0.28), 1, true), barnWallM);
  chestB.add(boxGeo(V(-0.56, 0.08, 0.28), V(0.56, 0.44, 0.34), 1, true), barnWallM);
  chestB.add(boxGeo(V(-0.56, 0.08, -0.28), V(-0.50, 0.44, 0.28), 1, true), barnWallM);
  chestB.add(boxGeo(V(0.50, 0.08, -0.28), V(0.56, 0.44, 0.28), 1, true), barnWallM);
  chestB.add(boxGeo(V(-0.49, 0.09, -0.27), V(0.49, 0.34, 0.27), 0, true), velvetM);
  for (const bx of [-0.46, 0.46]) chestB.add(boxGeo(V(bx - 0.035, 0, -0.35), V(bx + 0.035, 0.45, 0.35), 0, true), brassM);
  chestB.add(boxGeo(V(-0.08, 0.24, -0.36), V(0.08, 0.39, -0.33), 0, true), brassM);
  // Open hinged lid tilted back +105 deg at z = +0.34
  const lidM = new THREE.Matrix4().compose(V(0, 0.44, 0.34), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), -1.82), V(1, 1, 1));
  chestB.add(boxGeo(V(-0.56, 0, -0.68), V(0.56, 0.14, 0), 1, true), barnWallM, lidM);
  for (const bx of [-0.46, 0.46]) chestB.add(boxGeo(V(bx - 0.035, -0.01, -0.69), V(bx + 0.035, 0.15, 0.01), 0, true), brassM, lidM);
  chestB.build(chestGroup);

  // 18 individual gold coin/ingot meshes inside chest
  const goldPiles: THREE.Mesh[] = [];
  const goldTexMat = lamPhong("goldPileMat", () => ({
    map: goldCoinHD(),
    emissive: "#a6700a",
    emissiveIntensity: 0.18,
    specular: "#fff4b8",
    shininess: 85,
  }), 0.22);
  const stackGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.12, 14);
  const barGeo = boxGeo(V(-0.11, -0.045, -0.065), V(0.11, 0.045, 0.065), 0.3, true);
  const slots: [number, number, number, boolean, number][] = [
    // Tier 1 (base 6)
    [-0.33, 0.36, -0.14, false, 0.2], [-0.11, 0.36, -0.15, true, 0.1], [0.12, 0.36, -0.14, false, -0.3],
    [0.34, 0.36, -0.13, true, 0.4], [-0.24, 0.36, 0.10, true, -0.2], [0.22, 0.36, 0.11, false, 0.5],
    // Tier 2 (mid 6)
    [-0.32, 0.45, 0.02, false, 0.6], [-0.08, 0.45, 0.08, false, -0.1], [0.10, 0.45, -0.02, true, 0.3],
    [0.32, 0.45, 0.04, false, -0.4], [-0.19, 0.45, -0.09, true, 0.5], [0.25, 0.45, -0.10, false, 0.2],
    // Tier 3 (overflowing 6)
    [-0.22, 0.54, -0.02, false, 0.1], [-0.02, 0.56, -0.05, true, -0.25], [0.16, 0.54, 0.03, false, 0.4],
    [-0.08, 0.55, 0.11, true, 0.35], [0.05, 0.62, 0.01, false, -0.2], [0.26, 0.52, -0.02, true, 0.7],
  ];
  for (let i = 0; i < 18; i++) {
    const [gx, gy, gz, isBar, ry] = slots[i];
    const m = new THREE.Mesh(isBar ? barGeo : stackGeo, goldTexMat);
    m.position.set(gx, gy, gz);
    m.rotation.y = ry;
    if (isBar) m.rotation.z = (i % 2 ? 0.12 : -0.10);
    m.castShadow = true; m.receiveShadow = true;
    chestGroup.add(m);
    goldPiles.push(m);
  }

  // 5) Hanging Barn Brass Lanterns + PointLights (barnGlows)
  addBrassLantern(b, root, lanternFlames, 5.4, 2.35, -2.2, 3.72);
  addBrassLantern(b, root, lanternFlames, 7.3, 2.55, 1.4, 3.72);
  const glow1 = new THREE.PointLight("#ffbe68", 2.4, 9.5, 1.3);
  glow1.position.set(5.4, 2.25, -2.2);
  const glow2 = new THREE.PointLight("#ffca7a", 1.9, 9.0, 1.3);
  glow2.position.set(7.3, 2.45, 1.4);
  root.add(glow1, glow2);
  barnGlows.push(glow1, glow2);

  // 6) Additional Barn Interior & Exterior Set Props (clear of doorway z in [-1.4, +1.4], x < 5.4)
  addBarrel(b, 3.1, 0.06, 3.35, 1.0, 0.2);
  addBarrel(b, 3.95, 0.06, 3.45, 0.92, 1.1);
  addSacks(b, 4.95, 0.06, 3.25, 1.0, 0.4);
  addPail(b, 4.3, 0.06, 2.7);
  addPail(b, 3.45, 0.06, -3.25);
  // Hay bales + leaning wooden pitchfork in NE corner
  addHayBale(b, 8.2, 0.06, 3.1, 0.15);
  addHayBale(b, 8.15, 0.06, 2.35, -0.1);
  addHayBale(b, 8.2, 0.54, 2.72, 0.32);
  const forkM = M4(8.32, 0.06, 1.65, -0.4);
  const forkTilt = forkM.clone().multiply(new THREE.Matrix4().makeRotationZ(0.28));
  b.add(new THREE.CylinderGeometry(0.022, 0.024, 1.55, 8).translate(0, 0.78, 0), oakM, forkTilt);
  b.add(boxGeo(V(-0.02, 1.50, -0.14), V(0.02, 1.54, 0.14), 0), ironM, forkTilt);
  for (const fz of [-0.12, 0, 0.12]) b.add(new THREE.CylinderGeometry(0.009, 0.006, 0.28, 6).translate(0, 1.68, fz), ironM, forkTilt);
  // Coiled rope on north wall peg + feed trough + milking stool + leaning wheel + egg crate
  const ropeM = lam("ropeMat", () => ({ color: "#b68f58" }));
  b.add(new THREE.TorusGeometry(0.22, 0.035, 8, 18), ropeM, M4(2.85, 1.95, 3.84, 0));
  b.add(boxGeo(V(7.45, 0.06, -1.25), V(8.05, 0.24, -0.55), 1, true), timberM); // goose feed trough
  b.add(boxGeo(V(7.52, 0.18, -1.18), V(7.98, 0.26, -0.62), 0.5), hayM);
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12).translate(0, 0.42, 0), oakM, M4(6.65, 0.06, -2.65)); // milking stool
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    b.add(new THREE.CylinderGeometry(0.026, 0.022, 0.43, 6).translate(Math.cos(a) * 0.13, 0.21, Math.sin(a) * 0.13), timberM, M4(6.65, 0.06, -2.65));
  }
  addWheel(b, 8.65, 0.52, -3.15, 0.48, Math.PI / 2, 0.16);
  addCrate(b, 7.35, 0.06, -3.45, 0.25, "eggs");
  // Barn exterior firewood rack & wooden wheelbarrow (south wall exterior)
  for (let i = 0; i < 5; i++) {
    b.add(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 8).rotateZ(Math.PI / 2), lam("barkHD", () => ({ color: "#8f5d3b" })), M4(3.0, 0.10 + (i > 2 ? 0.14 : 0), -4.35 - (i % 3) * 0.16, 0.05));
  }
  addBarrel(b, 2.55, 0.0, 4.45, 0.95, 0.5);

  // =========================================================================
  // 3. HUMBLE STARTER COTTAGE (x: -11.5..-6.5, z: +3.5..+8.5) + PORCH BENCH
  // =========================================================================
  const cotFront = lam("cotFront", () => ({ map: facadeHD("cot_front", 5.0, 2.7, { wall: "#ead8b6", shutter: "#4a6c58", timber: true }) }));
  const cotSide = lam("cotSide", () => ({ map: facadeHD("cot_side", 5.0, 2.7, { wall: "#ead8b6", shutter: "#4a6c58", timber: true }) }));
  const cotPlaster = lam("cotPlaster", () => ({ color: "#ead8b6", side: THREE.DoubleSide }));
  b.add(boxGeo(V(-11.56, 0, 3.44), V(-6.44, 0.36, 8.56), 2), stoneM);
  // Cottage walls
  b.add(quad(V(-6.5, 0, 8.5), V(-6.5, 0, 3.5), V(-6.5, 2.7, 3.5), V(-6.5, 2.7, 8.5)), cotFront); // East (+X) front toward courtyard
  b.add(quad(V(-11.5, 0, 3.5), V(-11.5, 0, 8.5), V(-11.5, 2.7, 8.5), V(-11.5, 2.7, 3.5)), cotSide);
  b.add(quad(V(-6.5, 0, 3.5), V(-11.5, 0, 3.5), V(-11.5, 2.7, 3.5), V(-6.5, 2.7, 3.5)), cotSide);
  b.add(quad(V(-11.5, 0, 8.5), V(-6.5, 0, 8.5), V(-6.5, 2.7, 8.5), V(-11.5, 2.7, 8.5)), cotSide);
  b.add(tri(V(-11.5, 2.7, 3.5), V(-6.5, 2.7, 3.5), V(-9.0, 4.95, 3.5)), cotPlaster);
  b.add(tri(V(-6.5, 2.7, 8.5), V(-11.5, 2.7, 8.5), V(-9.0, 4.95, 8.5)), cotPlaster);
  // Cottage arched oak door on East face (z = +7.2)
  b.add(boxGeo(V(-6.52, 0.08, 6.72), V(-6.44, 2.02, 7.68), 1, true), timberM);
  b.add(boxGeo(V(-6.46, 0.12, 6.80), V(-6.40, 1.94, 7.60), 1, true), barnWallM);
  // Thatch roof (steep storybook pitched roof + rounded eave rolls)
  addPitchedRoof(b, thatchM, -6.05, -6.05, 0, 0, 0, 0); // (noop guard)
  b.add(quad(V(-6.05, 2.45, 3.05), V(-6.05, 2.45, 8.95), V(-9.0, 5.05, 8.95), V(-9.0, 5.05, 3.05), 3.0, 2.0), thatchM);
  b.add(quad(V(-11.95, 2.45, 8.95), V(-11.95, 2.45, 3.05), V(-9.0, 5.05, 3.05), V(-9.0, 5.05, 8.95), 3.0, 2.0), thatchM);
  b.add(new THREE.CylinderGeometry(0.18, 0.18, 5.9, 10).rotateX(Math.PI / 2), thatchM, M4(-9.0, 5.02, 6.0));
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 5.9, 10).rotateX(Math.PI / 2), thatchM, M4(-6.08, 2.46, 6.0));
  b.add(new THREE.CylinderGeometry(0.16, 0.16, 5.9, 10).rotateX(Math.PI / 2), thatchM, M4(-11.92, 2.46, 6.0));
  // Stone cottage chimney
  b.add(boxGeo(V(-10.65, 3.0, 6.95), V(-9.85, 5.45, 7.75), 1.5), stoneM);
  b.add(boxGeo(V(-10.75, 5.45, 6.85), V(-9.75, 5.60, 7.85), 1, true), plinthM);

  // Porch Stoop, Canopy & Wooden Resting Bench at (-6.2, 0.08, +6.0)
  b.add(boxGeo(V(-6.50, 0.0, 4.30), V(-5.55, 0.08, 7.85), 2, true), stoneM);
  b.add(boxGeo(V(-5.55, 0.0, 4.45), V(-5.25, 0.04, 7.70), 2, true), stoneM);
  for (const pz of [4.45, 7.70]) b.add(boxGeo(V(-5.72, 0.08, pz - 0.06), V(-5.60, 2.38, pz + 0.06), 1), timberM);
  b.add(quad(V(-5.52, 2.28, 4.25), V(-5.52, 2.28, 7.90), V(-6.50, 2.68, 7.90), V(-6.50, 2.68, 4.25), 2, 1), thatchM);
  // Porch Bench tucked slightly back (-6.38) so seated farmer at (-5.88) never clips planks
  const bx = -6.38, by = 0.08, bz = 6.0;
  b.add(boxGeo(V(bx - 0.18, by + 0.36, bz - 0.68), V(bx + 0.16, by + 0.42, bz + 0.68), 1, true), planksM); // seat
  b.add(boxGeo(V(bx - 0.22, by + 0.52, bz - 0.66), V(bx - 0.14, by + 0.88, bz + 0.66), 1, true), oakM);   // backrest
  for (const lz of [bz - 0.56, bz + 0.56]) {
    b.add(boxGeo(V(bx - 0.20, by, lz - 0.05), V(bx - 0.12, by + 0.90, lz + 0.05), 1), timberM);
    b.add(boxGeo(V(bx + 0.12, by, lz - 0.05), V(bx + 0.20, by + 0.42, lz + 0.05), 1), timberM);
  }
  addFlowerBox(b, -6.38, 0.92, 4.75, 1.1, Math.PI / 2);
  addFlowerBox(b, -9.0, 0.92, 3.38, 1.3, 0);
  addBrassLantern(b, root, lanternFlames, -6.26, 2.22, 6.72, null);
  addPail(b, -5.85, 0.08, 7.55);

  // =========================================================================
  // 4. SOUTH MARKET STALL & HANDCART (z: +18.0..+20.5, x: -3.2..+3.2)
  // =========================================================================
  // Striped awning stall centered behind merchant (-1.6, 0, +18.0) -> counter/awning x:-3.2..-0.4, z:+18.6..+20.5
  const awnM = lam("awningMat", () => ({ map: awningTex(), side: THREE.DoubleSide }));
  for (const [px, pz, h] of [[-3.15, 18.65, 2.38], [-0.45, 18.65, 2.38], [-3.15, 20.45, 2.85], [-0.45, 20.45, 2.85]] as const) {
    b.add(boxGeo(V(px - 0.07, 0, pz - 0.07), V(px + 0.07, h, pz + 0.07), 1), timberM);
  }
  // Back counter + shelves (z: 18.9..19.8) + L-side crate display (x: -3.15..-2.35, z: 17.3..18.9) leaving (-1.6, +18.0) clear!
  b.add(boxGeo(V(-3.12, 0, 19.05), V(-0.48, 0.90, 19.82), 1.5, true), oakM);
  b.add(boxGeo(V(-3.16, 0.88, 18.95), V(-0.44, 0.94, 19.88), 1.5, true), planksM);
  b.add(boxGeo(V(-3.15, 0, 17.35), V(-2.38, 0.62, 18.95), 1.5, true), oakM);
  b.add(boxGeo(V(-3.12, 0, 20.38), V(-0.48, 1.95, 20.48), 2, true), barnWallM); // stall backboard
  // Sloped striped awning canopy covering x:-3.3..+0.2, z:17.7..20.6
  b.add(quad(V(-3.30, 2.36, 17.70), V(-0.20, 2.36, 17.70), V(-0.20, 2.92, 20.60), V(-3.30, 2.92, 20.60), 2.5, 1.0), awnM);
  b.add(quad(V(-3.30, 2.12, 17.70), V(-0.20, 2.12, 17.70), V(-0.20, 2.36, 17.70), V(-3.30, 2.36, 17.70), 2.5, 0.25), awnM);
  // Market sign board above front beam (normal -Z facing approaching camera cleanly!)
  const mSignM = lam("marketSignM", () => ({ map: marketSignTex(), side: THREE.DoubleSide }));
  b.add(quad(V(-0.95, 2.40, 18.56), V(-2.55, 2.40, 18.56), V(-2.55, 2.95, 18.56), V(-0.95, 2.95, 18.56)), mSignM);
  b.add(boxGeo(V(-2.58, 2.38, 18.60), V(-0.92, 2.98, 18.66), 1), timberM);

  // Market props: bread crates, apple baskets, brass balance scale, grain sacks, handcart
  addCrate(b, -2.76, 0.62, 17.75, 0.12, "bread");
  addCrate(b, -2.76, 0.62, 18.45, -0.08, "apples");
  addCrate(b, -1.95, 0.94, 19.35, 0.1, "bread");
  // Woven wicker baskets on ground & counter
  const wickerM = lam("wickerM", () => ({ map: rep(hayHD(), 1.2, 1.2) }));
  const redAppleM = lam("orchardApple", () => ({ color: "#cf5342" }));
  const addAppleBasket = (ax: number, ay: number, az: number) => {
    b.add(new THREE.CylinderGeometry(0.24, 0.18, 0.30, 12).translate(0, 0.15, 0), wickerM, M4(ax, ay, az));
    const sp = new THREE.SphereGeometry(0.06, 8, 6);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.add(sp, redAppleM, M4(ax + Math.cos(a) * 0.10, ay + 0.29, az + Math.sin(a) * 0.10));
    }
    b.add(sp, redAppleM, M4(ax, ay + 0.34, az));
  };
  addAppleBasket(-2.05, 0, 17.55);
  addAppleBasket(1.72, 0, 17.85);
  // Brass weighing balance scale on right front of counter (-0.82, 0.94, 19.25)
  const scX = -0.82, scY = 0.94, scZ = 19.25;
  b.add(new THREE.CylinderGeometry(0.10, 0.13, 0.04, 12).translate(0, 0.02, 0), brassM, M4(scX, scY, scZ));
  b.add(new THREE.CylinderGeometry(0.02, 0.025, 0.38, 8).translate(0, 0.21, 0), brassM, M4(scX, scY, scZ));
  b.add(boxGeo(V(scX - 0.22, scY + 0.38, scZ - 0.015), V(scX + 0.22, scY + 0.41, scZ + 0.015), 0, true), brassM);
  for (const dx of [-0.20, 0.20]) {
    b.add(new THREE.CylinderGeometry(0.006, 0.006, 0.19, 6), brassM, M4(scX + dx, scY + 0.29, scZ));
    b.add(new THREE.CylinderGeometry(0.09, 0.06, 0.025, 12), brassM, M4(scX + dx, scY + 0.19, scZ));
  }
  addSacks(b, -3.55, 0, 18.6, 0.95, 0.3);
  addBarrel(b, -3.55, 0, 19.75, 0.95);
  addBrassLantern(b, root, lanternFlames, -0.70, 2.15, 18.25, 2.38);

  // Spoked Wooden Handcart at (+2.45, 0, +18.75) clear of farmer (+0.4, +16.8)
  const cx = 2.45, cz = 18.75, cYaw = -0.35;
  const cM = M4(cx, 0, cz, cYaw);
  b.add(boxGeo(V(-0.60, 0.46, -0.82), V(0.60, 0.52, 0.82), 1.5, true), planksM, cM);
  for (const sx of [-0.56, 0.56]) b.add(boxGeo(V(sx - 0.04, 0.52, -0.82), V(sx + 0.04, 0.82, 0.82), 1, true), oakM, cM);
  b.add(boxGeo(V(-0.60, 0.52, -0.82), V(0.60, 0.82, -0.74), 1, true), oakM, cM);
  b.add(boxGeo(V(-0.60, 0.52, 0.74), V(0.60, 0.82, 0.82), 1, true), oakM, cM);
  for (const sx of [-0.42, 0.42]) {
    b.add(boxGeo(V(sx - 0.04, 0.44, 0.82), V(sx + 0.04, 0.50, 1.55), 1, true), timberM, cM);
    b.add(boxGeo(V(sx - 0.04, 0.0, -0.42), V(sx + 0.04, 0.46, -0.34), 1), timberM, cM);
  }
  addWheel(b, cx - Math.cos(cYaw) * 0.66, 0.48, cz + Math.sin(cYaw) * 0.66, 0.46, cYaw + Math.PI / 2);
  addWheel(b, cx + Math.cos(cYaw) * 0.66, 0.48, cz - Math.sin(cYaw) * 0.66, 0.46, cYaw + Math.PI / 2);
  addCrate(b, cx - 0.12, 0.52, cz - 0.25, cYaw + 0.1, "apples");
  addSacks(b, cx + 0.05, 0.52, cz + 0.35, 0.78, cYaw + 0.3);

  // =========================================================================
  // 5. RISING MANOR & EXPANDED ORCHARD (manorGroup + orchardGroup)
  // =========================================================================
  // Permanent low stone terrace & manicured hedge plot visible before f=490
  b.add(boxGeo(V(-13.8, 0, -16.3), V(-4.2, 0.22, -7.2), 2), stoneM);
  for (const hx of [-12.0, -8.5]) addVeg(b, "hedge", hx, 0, -7.2, 0.95, hx * 13);
  addVeg(b, "hedge", -4.2, 0, -11.5, 0.95, 77);

  // Manor Group centered at (-9.0, 0, -11.75) -> footprint x:[-13.5..-4.5], z:[-16.0..-7.5]
  const manorGroup = new THREE.Group();
  manorGroup.position.set(-9.0, 0, -11.75);
  root.add(manorGroup);
  const mb = new Batch();
  const manorFront = lam("manorFront", () => ({ map: facadeHD("manorF", 9.0, 6.1, { wall: "#f2e4ca", shutter: "#37665c", door: true, timber: true }) }));
  const manorSide = lam("manorSide", () => ({ map: facadeHD("manorS", 8.5, 6.1, { wall: "#f2e4ca", shutter: "#37665c", timber: true }) }));
  const manorRoofM = lam("manorRoof", () => ({ map: roofHD("#c96b52"), side: THREE.DoubleSide }));
  const manorBrickM = lam("manorBrick", () => ({ map: rep(brick(), 1, 2) }));
  const manorGlowWin = lam("manorWinGlow", () => ({ color: "#ffe396", emissive: "#d99d3a", emissiveIntensity: 0.35 }));
  const bannerRedM = lam("manorBannerRed", () => ({ map: bannerTex("#b84b3d"), side: THREE.DoubleSide }));
  const bannerGoldM = lam("manorBannerGold", () => ({ map: bannerTex("#cf9838"), side: THREE.DoubleSide }));

  // Ground + 2nd floor main manor volume (9.0 x 6.1 x 8.5)
  mb.add(boxGeo(V(-4.65, 0, -4.40), V(4.65, 0.50, 4.40), 2), stoneM); // dressed plinth
  mb.add(quad(V(-4.5, 0, 4.25), V(4.5, 0, 4.25), V(4.5, 6.1, 4.25), V(-4.5, 6.1, 4.25)), manorFront);
  mb.add(quad(V(4.5, 0, -4.25), V(-4.5, 0, -4.25), V(-4.5, 6.1, -4.25), V(4.5, 6.1, -4.25)), manorSide);
  mb.add(quad(V(-4.5, 0, -4.25), V(-4.5, 0, 4.25), V(-4.5, 6.1, 4.25), V(-4.5, 6.1, -4.25)), manorSide);
  mb.add(quad(V(4.5, 0, 4.25), V(4.5, 0, -4.25), V(4.5, 6.1, -4.25), V(4.5, 6.1, 4.25)), manorSide);
  mb.add(tri(V(-4.5, 6.1, -4.25), V(-4.5, 6.1, 4.25), V(-4.5, 8.85, 0)), lam("manorGable", () => ({ color: "#efe0c2", side: THREE.DoubleSide })));
  mb.add(tri(V(4.5, 6.1, 4.25), V(4.5, 6.1, -4.25), V(4.5, 8.85, 0)), lam("manorGable", () => ({ color: "#efe0c2", side: THREE.DoubleSide })));
  // Cornice & 2nd floor front terrace balcony + stone portico pillars
  mb.add(boxGeo(V(-4.65, 5.95, -4.38), V(4.65, 6.16, 4.38), 2, true), plinthM);
  mb.add(boxGeo(V(-1.75, 0, 4.25), V(1.75, 0.28, 5.45), 2, true), stoneM); // front porch steps
  mb.add(boxGeo(V(-2.25, 2.95, 4.25), V(2.25, 3.22, 5.45), 2, true), oakM); // 2nd floor terrace deck
  for (const px of [-1.85, 1.85]) mb.add(boxGeo(V(px - 0.18, 0.28, 5.15), V(px + 0.18, 2.98, 5.42), 1.5), plinthM);
  for (let i = 0; i <= 10; i++) {
    const bx2 = -2.1 + i * 0.42;
    mb.add(boxGeo(V(bx2 - 0.04, 3.22, 5.32), V(bx2 + 0.04, 4.02, 5.40), 0), timberM);
  }
  mb.add(boxGeo(V(-2.26, 4.00, 5.26), V(2.26, 4.12, 5.46), 1, true), timberM);
  // Warm golden glowing accent panes on balcony windows
  for (const wx of [-2.8, 0, 2.8]) mb.add(boxGeo(V(wx - 0.38, 3.85, 4.26), V(wx + 0.38, 4.95, 4.30), 0), manorGlowWin);
  // Main terracotta roof + 2 gable dormers + 2 brick chimneys + festive banners + gold finial
  mb.add(quad(V(-4.95, 5.90, 4.75), V(4.95, 5.90, 4.75), V(4.95, 8.95, 0), V(-4.95, 8.95, 0), 3.0, 2.0), manorRoofM);
  mb.add(quad(V(4.95, 5.90, -4.75), V(-4.95, 5.90, -4.75), V(-4.95, 8.95, 0), V(4.95, 8.95, 0), 3.0, 2.0), manorRoofM);
  for (const dx of [-2.2, 2.2]) {
    mb.add(boxGeo(V(dx - 0.65, 6.75, 2.2), V(dx + 0.65, 7.85, 3.5), 1, true), manorSide);
    mb.add(boxGeo(V(dx - 0.40, 6.95, 3.48), V(dx + 0.40, 7.65, 3.55), 0), manorGlowWin);
    mb.add(quad(V(dx - 0.80, 7.80, 3.65), V(dx, 8.45, 3.65), V(dx, 8.45, 1.95), V(dx - 0.80, 7.80, 1.95)), manorRoofM);
    mb.add(quad(V(dx, 8.45, 3.65), V(dx + 0.80, 7.80, 3.65), V(dx + 0.80, 7.80, 1.95), V(dx, 8.45, 1.95)), manorRoofM);
  }
  for (const chx of [-2.8, 2.8]) {
    mb.add(boxGeo(V(chx - 0.42, 7.4, -1.75), V(chx + 0.42, 10.1, -0.95), 1.5), manorBrickM);
    mb.add(boxGeo(V(chx - 0.52, 10.1, -1.85), V(chx + 0.52, 10.28, -0.85), 1, true), plinthM);
    mb.add(new THREE.CylinderGeometry(0.14, 0.17, 0.42, 10).translate(0, 0.21, 0), lam("chimPot", () => ({ color: "#bd6749" })), M4(chx, 10.28, -1.35));
  }
  mb.add(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 8).translate(0, 0.55, 0), brassM, M4(0, 8.95, 0));
  mb.add(new THREE.SphereGeometry(0.16, 12, 10), brassM, M4(0, 10.08, 0));
  // Festive Manor Banners
  for (const [bx2, bm] of [[-2.05, bannerRedM], [2.05, bannerGoldM]] as const) {
    mb.add(boxGeo(V(bx2 - 0.04, 1.0, 5.45), V(bx2 + 0.04, 4.1, 5.52), 0), brassM);
    mb.add(quad(V(bx2 - 0.40, 1.65, 5.54), V(bx2 + 0.40, 1.65, 5.54), V(bx2 + 0.40, 3.55, 5.54), V(bx2 - 0.40, 3.55, 5.54)), bm);
  }
  mb.build(manorGroup);

  // Orchard Group centered at (-14.0, 0, -1.0) -> world x:[-18..-10], z:[-6..+4]
  const orchardGroup = new THREE.Group();
  orchardGroup.position.set(-14.0, 0, -1.0);
  root.add(orchardGroup);
  const ob = new Batch();
  for (const [ox, oz, oh] of [
    [-2.8, -3.6, 4.4], [0.8, -3.8, 4.8], [3.2, -1.4, 4.2],
    [-2.4, 0.4, 4.6], [1.4, 2.2, 4.5], [-2.6, 3.4, 4.1],
  ] as const) {
    addVeg(ob, "apple", ox, 0, oz, oh, (ox + 20) * 31 + (oz + 10) * 17, 0);
  }
  // Orchard split-rail fences + apple crates + garden wheat/crop beds
  addFenceRun(ob, -4.0, -5.0, 4.0, -5.0, 0, 4);
  addFenceRun(ob, -4.0, -5.0, -4.0, 5.0, 0, 5);
  addCrate(ob, 2.2, 0, 0.6, 0.3, "apples");
  addCrate(ob, 2.8, 0, 0.9, -0.4, "apples");
  for (const bz of [-2.4, -0.6]) {
    ob.add(boxGeo(V(-0.8, 0, bz - 0.45), V(1.8, 0.22, bz + 0.45), 1, true), timberM);
    ob.add(boxGeo(V(-0.7, 0.22, bz - 0.35), V(1.7, 0.56, bz + 0.35), 0.7), hayM);
  }
  ob.build(orchardGroup);

  // =========================================================================
  // 6. COURTYARD WELL, FENCES & FOREGROUND BOKEH FRAMING PROPS
  // =========================================================================
  // Rustic stone courtyard well at (-4.0, 0, -3.6)
  const wx = -4.0, wz = -3.6;
  b.add(new THREE.CylinderGeometry(0.68, 0.74, 0.85, 14).translate(0, 0.425, 0), stoneM, M4(wx, 0, wz));
  b.add(new THREE.TorusGeometry(0.68, 0.08, 8, 16).rotateX(Math.PI / 2), plinthM, M4(wx, 0.86, wz));
  for (const sx of [-0.62, 0.62]) b.add(boxGeo(V(wx + sx - 0.06, 0.85, wz - 0.06), V(wx + sx + 0.06, 2.25, wz + 0.06), 1), timberM);
  b.add(quad(V(wx - 0.85, 2.05, wz + 0.75), V(wx + 0.85, 2.05, wz + 0.75), V(wx + 0.85, 2.65, wz), V(wx - 0.85, 2.65, wz), 1, 1), thatchM);
  b.add(quad(V(wx + 0.85, 2.05, wz - 0.75), V(wx - 0.85, 2.05, wz - 0.75), V(wx - 0.85, 2.65, wz), V(wx + 0.85, 2.65, wz), 1, 1), thatchM);
  b.add(new THREE.CylinderGeometry(0.05, 0.05, 1.32, 8).rotateZ(Math.PI / 2), oakM, M4(wx, 1.85, wz));
  addPail(b, wx + 0.25, 0, wz + 0.78);

  // Foreground Bokeh Framing Fence Posts (z=+2.8..+4.2, strictly outside barn doorway clearance!)
  addFenceRun(b, -1.65, 3.85, 0.35, 3.25, 0, 3);
  addFenceRun(b, -1.75, -3.65, 0.35, -3.10, 0, 3);
  addFenceRun(b, -4.85, 9.65, -2.55, 10.65, 0, 3);
  addFenceRun(b, 2.45, 7.65, 5.45, 7.85, 0, 3);

  // Courtyard-to-Market Lantern Archway / Vine Arbor at z = +11.2 (clear x: -2.2..+2.2, y: 0..3.35)
  for (const ax of [-2.45, 2.45]) {
    b.add(boxGeo(V(ax - 0.11, 0, 11.08), V(ax + 0.11, 3.45, 11.32), 1), timberM);
    b.add(boxGeo(V(ax - 0.16, 0, 11.04), V(ax + 0.16, 0.32, 11.36), 1), stoneM);
  }
  b.add(boxGeo(V(-2.78, 3.35, 11.06), V(2.78, 3.64, 11.34), 1.5, true), timberM);
  b.add(boxGeo(V(-2.65, 3.64, 10.95), V(2.65, 3.78, 11.45), 1.5, true), barnRoofM);
  // Soft vine foliage along arbor header for lush foreground bokeh
  const vineLeaf = leafMat(0);
  const vGeo = lobeGeo(1);
  for (const [vx, vy, vz, vr] of [[-2.3, 3.1, 11.2, 0.38], [-1.9, 3.65, 11.2, 0.42], [2.1, 3.55, 11.2, 0.40], [2.35, 2.95, 11.2, 0.36]]) {
    b.add(vGeo, vineLeaf, M4(vx, vy, vz, 0, vr, vr * 0.78, vr));
  }
  addBrassLantern(b, root, lanternFlames, 2.15, 2.82, 11.2, 3.35);

  // Soft-silhouette framing trees around yard edges (strictly clear of Manor crane & doorway sightlines!)
  addVeg(b, "round", -15.5, 0, 2.2, 5.2, 101, 0);
  addVeg(b, "tall", 5.4, 0, 10.4, 5.6, 202, 0);
  addVeg(b, "apple", 5.4, 0, -6.7, 4.4, 707, 0);   // framing lush tree directly behind back barn window!
  addVeg(b, "round", 3.6, 0, -7.2, 4.2, 808, 0);   // orchard foliage outside back barn window!
  addVeg(b, "round", -6.2, 0, 11.4, 4.9, 303, 0);
  addVeg(b, "fat", 4.6, 0, 14.5, 5.4, 404, 0);
  addVeg(b, "bush", -4.2, 0, 15.8, 1.35, 505, 0);
  addVeg(b, "bush", 3.6, 0, 12.2, 1.25, 606, 0);

  // =========================================================================
  // 7. 360-DEG ROLLING PASTEL HILLS, VALLEY BOWLS & PERIMETER TREELINE
  // =========================================================================
  const hillGeo = new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2);
  const hillMats = [
    lam("hillSageA", () => ({ color: "#7aa85a" })),
    lam("hillSageB", () => ({ color: "#6f9c52" })),
    lam("hillSageC", () => ({ color: "#87b365" })),
    lam("hillFarD", () => ({ color: "#8fa96c" })),
  ];
  const hills: [number, number, number, number, number][] = [
    [-210, 180, 145, 34, 115], [160, 240, 175, 42, 130], [270, 50, 150, 32, 125],
    [220, -190, 165, 38, 130], [10, -260, 195, 46, 135], [-210, -210, 160, 36, 125],
    [-290, -10, 155, 34, 140], [380, -120, 210, 52, 160], [-380, 150, 220, 56, 165],
    [40, 380, 240, 58, 165], [-340, -320, 220, 54, 155], [340, 310, 215, 50, 150],
  ];
  hills.forEach(([x, z, sx, sy, sz], i) => {
    b.add(hillGeo, hillMats[i % hillMats.length], M4(x, bowlY(x, z) - 4, z, i * 0.4, sx, sy, sz));
  });

  // Distant charming background farmhouses & haystacks nestled in valley bowls (fix sparse horizon!)
  const distWall = lam("distWall", () => ({ color: "#e8d7ba" }));
  const distRoof = lam("distRoof", () => ({ color: "#c46a52", side: THREE.DoubleSide }));
  for (const [fx, fz, fyaw] of [[-58, -48, 0.4], [64, -44, -0.5], [-66, 52, 0.8], [58, 66, -0.7]] as const) {
    const fy = bowlY(fx, fz);
    const fm = M4(fx, fy, fz, fyaw);
    b.add(boxGeo(V(-3.5, 0, -2.5), V(3.5, 3.2, 2.5), 0), distWall, fm);
    b.add(quad(V(-3.8, 3.1, 2.8), V(3.8, 3.1, 2.8), V(3.8, 5.4, 0), V(-3.8, 5.4, 0)), distRoof, fm);
    b.add(quad(V(3.8, 3.1, -2.8), V(-3.8, 3.1, -2.8), V(-3.8, 5.4, 0), V(3.8, 5.4, 0)), distRoof, fm);
    addHayBale(b, fx + 6, fy, fz + 3, 0.2, 1.8, 1.1, 1.3);
  }

  // Perimeter hedgerows & 110+ storybook treeline clusters surrounding 360 deg
  const treeKinds: VegKind[] = ["round", "fat", "tall", "cone", "apple"];
  for (let i = 0; i < 115; i++) {
    const a = (i / 115) * Math.PI * 2 + r() * 0.14;
    const dist = i < 42 ? 28 + r() * 24 : 54 + r() * 140;
    const tx2 = Math.cos(a) * dist, tz2 = Math.sin(a) * dist;
    // Keep market approach south of z=+26 unblocked near centerline
    if (Math.abs(tx2) < 5.5 && tz2 > 0 && tz2 < 42) continue;
    const ty2 = bowlY(tx2, tz2);
    const h = 4.5 + r() * 4.5 + (dist > 80 ? 3.0 : 0);
    addVeg(b, pick(treeKinds), tx2, ty2, tz2, h, i * 173 + tx2, dist > 95 ? 2 : dist > 48 ? 1 : 0);
    if (i % 3 === 0 && dist < 85) {
      addVeg(b, "bush", tx2 + (r() - 0.5) * 4, ty2, tz2 + (r() - 0.5) * 4, 1.3 + r() * 0.6, i * 97);
    }
  }

  b.build(root);

  return {
    manorGroup,
    orchardGroup,
    eggMesh,
    goldPiles,
    cleaverGroup,
    lanternFlames,
    barnGlows,
  };
}
