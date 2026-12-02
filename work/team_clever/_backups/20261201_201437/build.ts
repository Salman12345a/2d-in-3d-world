// Unified cut-free 3D world & procedural set architecture for "Two Men: Buckets vs Pipeline" (`pipeline`):
// Smooth hillside slope groundAt(x, z) connecting Zone A Crystal Spring (z>=14, y=0) -> Zone B Split Trail &
// Elevated Copper-Iron Pipeline -> Zone C Village Square, Stone Cistern & Coin Table (z<=-12, y=2.80) ->
// Zone D Man B's Sunlit Honey-Cedar Cottage with open 3.0m x 3.2m archway, 2.6m x 1.9m window, quilt bed,
// passive brass coin chute, 14 coin stacks & 12 falling gold discs.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  rng, ctex, rep, facadeHD, roofHD, stoneHD, cobbleHD, grassHD, planksHD,
  honeyCedarHD, hayHD, thatchHD, barnWoodHD, earthPathHD, goldCoinHD,
  copperHD, springWaterHD, quiltHD, villageSignTex, ledgerTex, beam,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Shared Ground Elevation (identical to CONTRACT.md & story.ts) */
export const groundAt = (_x: number, z: number): number => {
  const uSlope = Math.max(0, Math.min(1, (14 - z) / 26));
  const smoothU = uSlope * uSlope * (3 - 2 * uSlope);
  return smoothU * 2.80;
};

export type WorldRefs = {
  pipeSegments: THREE.Group[];
  trestles: THREE.Group[];
  valveWheel: THREE.Group;
  burstJoint: THREE.Group;
  repairCollar: THREE.Group;
  burstJets: THREE.Group;
  pipeWaterStream: THREE.Mesh;
  cisternWater: THREE.Mesh;
  cisternSpoutStream: THREE.Mesh;
  bucketCoins: THREE.Mesh[];
  passiveCoins: THREE.Mesh[];
  fallingCoins: THREE.Mesh[];
  cottageGlows: THREE.PointLight[];
  lanternFlames: THREE.Mesh[];
  springWater: THREE.Mesh;
};

// ---------------- shared materials (cached, L* >= 18 floor) ----------------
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

// ---------------- geometry helpers ----------------
const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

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

const segMat4 = (a: THREE.Vector3, b: THREE.Vector3) => {
  const dir = b.clone().sub(a);
  const len = dir.length() || 1e-4;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return { m: new THREE.Matrix4().compose(mid, q, V(1, len, 1)), len, q, mid };
};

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
  build(parent: THREE.Object3D, cast = true) {
    for (const [mat, list] of this.g) {
      const mg = mergeGeometries(list, false);
      if (!mg) continue;
      const mesh = new THREE.Mesh(mg, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      parent.add(mesh);
    }
    this.g.clear();
  }
}

// ---------------- cartoon vegetation ----------------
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

// ---------------- custom textures ----------------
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
  g.fillStyle = "#a36d40"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = (x / 32) % 2 ? "#ae784a" : "#986339";
    g.fillRect(x, 0, 30, 256);
    g.fillStyle = "#54301d"; g.fillRect(x + 30, 0, 2, 256);
  }
  for (const y of [32, 118, 204]) {
    g.fillStyle = "#4d4a54"; g.fillRect(0, y, 256, 20);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, y + 2, 256, 3);
  }
});

const awningTex = (stripe = "#c6503e") => ctex("pipeAwning_" + stripe, 512, 512, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#f4ead4" : stripe;
    g.fillRect(i * 64, 0, 64, 512);
    g.fillStyle = "rgba(60,30,20,0.08)";
    g.fillRect(i * 64 + 58, 0, 6, 512);
  }
  g.fillStyle = "rgba(65,35,25,0.16)";
  g.fillRect(0, 488, 512, 24);
});

const gaugeDialTex = () => ctex("gaugeDialTex", 256, 256, (g) => {
  g.fillStyle = "#f7efdc";
  g.beginPath(); g.arc(128, 128, 122, 0, Math.PI * 2); g.fill();
  g.strokeStyle = "#4d4a54"; g.lineWidth = 10; g.stroke();
  // Green safe arc & red danger arc
  g.lineWidth = 16;
  g.strokeStyle = "#6ca655";
  g.beginPath(); g.arc(128, 128, 92, Math.PI * 0.8, Math.PI * 1.65); g.stroke();
  g.strokeStyle = "#d44a3a";
  g.beginPath(); g.arc(128, 128, 92, Math.PI * 1.65, Math.PI * 2.2); g.stroke();
  // Ticks + needle
  g.strokeStyle = "#48424d"; g.lineWidth = 4;
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI * 0.8 + (i / 8) * Math.PI * 1.4;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70);
    g.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
    g.stroke();
  }
  g.strokeStyle = "#b8352a"; g.lineWidth = 7; g.lineCap = "round";
  g.beginPath(); g.moveTo(128, 128); g.lineTo(186, 86); g.stroke();
  g.fillStyle = "#4d4a54"; g.beginPath(); g.arc(128, 128, 12, 0, Math.PI * 2); g.fill();
});

// ---------------- reusable prop sub-builders ----------------
function addBarrel(b: Batch, x: number, y: number, z: number, scale = 1, yaw = 0) {
  const m = lam("barrelMat", () => ({ map: barrelTex() }));
  const capM = lam("woodOak", () => ({ color: "#ab7446" }));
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

function addPail(b: Batch, x: number, y: number, z: number, scale = 1) {
  const wood = lam("woodOak", () => ({ color: "#ab7446" }));
  const iron = lam("ironMat", () => ({ color: "#4d4a54" }));
  const M = M4(x, y, z, 0, scale, scale, scale);
  b.add(new THREE.CylinderGeometry(0.17, 0.13, 0.30, 12).translate(0, 0.15, 0), wood, M);
  b.add(new THREE.TorusGeometry(0.165, 0.013, 6, 16).rotateX(Math.PI / 2), iron, M4(x, y + 0.25 * scale, z, 0, scale, scale, scale));
  b.add(new THREE.TorusGeometry(0.16, 0.011, 6, 16, Math.PI), iron, M4(x, y + 0.29 * scale, z, 0, scale, scale, scale));
}

function addCrate(b: Batch, x: number, y: number, z: number, yaw: number, kind: "apples" | "bread" | "tools") {
  const crateM = lam("crateWood", () => ({ map: rep(honeyCedarHD(), 0.7, 0.7) }));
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
    const brass = lamPhong("brassMat", () => ({ color: "#dfa946", specular: "#fff3bd", shininess: 70 }));
    const cop = lamPhong("copperMat", () => ({ map: copperHD(), specular: "#ffd6b0", shininess: 65 }));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.48, 10).rotateZ(Math.PI / 2), cop, M.clone().multiply(M4(0, 0.12, -0.06, 0.1)));
    b.add(new THREE.CylinderGeometry(0.05, 0.05, 0.46, 10).rotateZ(Math.PI / 2), cop, M.clone().multiply(M4(0.04, 0.12, 0.08, -0.15)));
    b.add(boxGeo(V(-0.14, 0.18, -0.04), V(0.14, 0.24, 0.04), 0), brass, M);
  }
}

function addWheel(b: Batch, x: number, y: number, z: number, rad: number, yaw = 0, tilt = 0) {
  const wood = lam("woodOak", () => ({ color: "#ab7446" }));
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

function addWildflowers(b: Batch, x: number, z: number, seed: number) {
  const y = groundAt(x, z);
  const r = rng(seed);
  const leaf = leafMat(1);
  const cols = [lam("flPink", () => ({ color: "#e88b98" })), lam("flGold", () => ({ color: "#f0c858" })), lam("flBlue", () => ({ color: "#7caae6" })), lam("flCream", () => ({ color: "#f7f1de" }))];
  const sp = new THREE.SphereGeometry(0.09, 7, 6);
  const fl = new THREE.SphereGeometry(0.048, 6, 5);
  for (let i = 0; i < 4; i++) {
    const dx = (r() - 0.5) * 0.55, dz = (r() - 0.5) * 0.55;
    b.add(sp, leaf, M4(x + dx, y + 0.05, z + dz, 0, 1.2, 0.7, 1.2));
    b.add(fl, cols[(seed + i) % cols.length], M4(x + dx + 0.02, y + 0.13, z + dz));
  }
}

function addBoulder(b: Batch, x: number, y: number, z: number, rx: number, ry: number, rz: number, yaw = 0) {
  const stoneM = lam("stoneHD", () => ({ map: stoneHD("stoneHD") }));
  b.add(new THREE.SphereGeometry(1, 12, 9), stoneM, M4(x, y + ry * 0.35, z, yaw, rx, ry, rz));
}

function addCattails(b: Batch, x: number, y: number, z: number, seed: number) {
  const r = rng(seed);
  const stalkM = lam("reedGreen", () => ({ color: "#5e8f48" }));
  const headM = lam("cattailHead", () => ({ color: "#6f442c" }));
  for (let i = 0; i < 5; i++) {
    const dx = (r() - 0.5) * 0.65, dz = (r() - 0.5) * 0.65;
    const h = 0.75 + r() * 0.55;
    const tiltX = (r() - 0.5) * 0.16, tiltZ = (r() - 0.5) * 0.16;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, 0, tiltZ));
    const M = new THREE.Matrix4().compose(V(x + dx, y, z + dz), q, V(1, 1, 1));
    b.add(new THREE.CylinderGeometry(0.015, 0.022, h, 6).translate(0, h / 2, 0), stalkM, M);
    if (i < 3) {
      b.add(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 8).translate(0, h - 0.15, 0), headM, M);
    }
  }
}

function addBrassLantern(
  b: Batch, parent: THREE.Group, lanternFlames: THREE.Mesh[],
  x: number, y: number, z: number, hangTopY: number | null,
) {
  const brass = lamPhong("brassMat", () => ({ color: "#dfa946", specular: "#fff3bd", shininess: 70 }));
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

function addLanternPost(
  b: Batch, parent: THREE.Group, lanternFlames: THREE.Mesh[],
  x: number, y: number, z: number, armDirX = -1,
) {
  const timber = lam("darkTimber", () => ({ color: "#6d462d" }));
  b.add(boxGeo(V(x - 0.07, y, z - 0.07), V(x + 0.07, y + 2.35, z + 0.07), 1), timber);
  b.add(boxGeo(V(x - 0.11, y, z - 0.11), V(x + 0.11, y + 0.24, z + 0.11), 0), lam("stoneHD", () => ({ map: stoneHD("stoneHD") })));
  const ax = x + armDirX * 0.36;
  b.add(boxGeo(V(Math.min(x, ax) - 0.04, y + 2.24, z - 0.04), V(Math.max(x, ax) + 0.04, y + 2.34, z + 0.04), 1), timber);
  addBrassLantern(b, parent, lanternFlames, ax, y + 1.98, z, y + 2.24);
}

function addFenceSlope(b: Batch, x: number, zStart: number, zEnd: number, posts = 12) {
  const wood = lam("fenceWood", () => ({ map: rep(beam(), 1, 1) }));
  for (let i = 0; i < posts; i++) {
    const t = i / (posts - 1);
    const z = THREE.MathUtils.lerp(zStart, zEnd, t);
    const y = groundAt(x, z);
    b.add(boxGeo(V(-0.07, 0, -0.07), V(0.07, 0.96, 0.07), 1, true), wood, M4(x, y, z));
    b.add(boxGeo(V(-0.09, 0.96, -0.09), V(0.09, 1.03, 0.09), 0, true), wood, M4(x, y, z));
    if (i < posts - 1) {
      const z2 = THREE.MathUtils.lerp(zStart, zEnd, (i + 1) / (posts - 1));
      const y2 = groundAt(x, z2);
      for (const ry of [0.42, 0.78]) {
        const { m } = segMat4(V(x, y + ry, z), V(x, y2 + ry, z2));
        b.add(new THREE.BoxGeometry(0.065, 1.0, 0.085), wood, m);
      }
    }
  }
}

// ---------------- unified hillside + spring basin terrain ----------------
function springDipAt(x: number, z: number): number {
  const smooth = (t: number) => {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
  };
  // Main river spring pool for z > 18.7, bounded smoothly in x around +-18..+-23
  const fZ = smooth((z - 18.6) / 2.4);
  const fX = 1 - smooth((Math.abs(x) - 17.5) / 5.5);
  let dip = 1.15 * fZ * fX;
  // Small intake channel alcove around [3.6, 17.8]
  const inX = 1 - smooth((Math.abs(x - 3.6) - 0.7) / 0.8);
  const inZ = smooth((z - 17.1) / 1.2) * (1 - smooth((z - 19.8) / 1.0));
  dip = Math.max(dip, 0.48 * inX * inZ);
  return dip;
}

function terrainHeight(x: number, z: number): number {
  const base = groundAt(x, z) - springDipAt(x, z);
  const dx = Math.max(0, Math.abs(x) - 24);
  const dz = Math.max(0, -28 - z, z - 36);
  const dOut = Math.hypot(dx, dz);
  if (dOut <= 0.001) return base;
  // Keep south-central spring channel low until z > 46 so river flows toward horizon
  const riverMask = z > 36 && Math.abs(x) < 16 ? Math.max(0, (z - 50) / 180) : 1;
  const t = Math.min(1, dOut / 150);
  const wave = 0.55 * Math.sin(x * 0.032) * Math.cos(z * 0.03) + 0.35 * Math.sin((x + z) * 0.02);
  const hill = (t * t * 18.0 + t * (2.2 + wave * 1.6)) * riverMask;
  return base + hill;
}

function buildTerrain(b: Batch) {
  const xs: number[] = [-480, -320, -210, -135, -80, -48, -32];
  for (let x = -24; x <= 24; x += 1.5) xs.push(x);
  xs.push(32, 48, 80, 135, 210, 320, 480);

  const zs: number[] = [-480, -320, -210, -135, -80, -48, -34];
  for (let z = -28; z <= 36; z += 1.0) zs.push(z);
  zs.push(48, 80, 135, 210, 320, 480);

  const nx = xs.length, nz = zs.length;
  const ys = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      ys[j * nx + i] = terrainHeight(xs[i], zs[j]);
    }
  }

  const pos: number[] = [], nor: number[] = [], uv: number[] = [];
  const pushV = (i: number, j: number) => {
    const x = xs[i], z = zs[j], y = ys[j * nx + i];
    const eps = 0.8;
    const nyL = terrainHeight(x - eps, z), nyR = terrainHeight(x + eps, z);
    const nzD = terrainHeight(x, z - eps), nzU = terrainHeight(x, z + eps);
    const n = V(nyL - nyR, 2 * eps, nzD - nzU).normalize();
    pos.push(x, y, z);
    nor.push(n.x, n.y, n.z);
    uv.push(x / 4, z / 4);
  };

  for (let j = 0; j < nz - 1; j++) {
    for (let i = 0; i < nx - 1; i++) {
      pushV(i, j); pushV(i, j + 1); pushV(i + 1, j + 1);
      pushV(i, j); pushV(i + 1, j + 1); pushV(i + 1, j);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  const grassM = lam("grassHD", () => ({ map: grassHD() }));
  b.add(g, grassM);
}

// ---------------- buildWorld ----------------
export const buildWorld = (_kit: Kit, _scene?: THREE.Scene): { root: THREE.Group; refs: WorldRefs } => {
  const root = new THREE.Group();
  const b = new Batch();
  const r = rng(108);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];

  const lanternFlames: THREE.Mesh[] = [];
  const cottageGlows: THREE.PointLight[] = [];

  // Shared materials (strictly L* >= 18)
  const cobbleM = lam("cobbleHD", () => ({ map: cobbleHD() }));
  const earthM = lam("earthPathHD", () => ({ map: earthPathHD() }));
  const stoneM = lam("stoneHD", () => ({ map: stoneHD("stoneHD") }));
  const plinthM = lam("plinthHD", () => ({ map: stoneHD("copeHD") }));
  const planksM = lam("planksHD", () => ({ map: planksHD() }));
  const honeyCedarM = lam("honeyCedarHD", () => ({ map: honeyCedarHD(), side: THREE.DoubleSide }));
  const barnWallM = lam("barnWallHD", () => ({ map: barnWoodHD(), side: THREE.DoubleSide }));
  const roofTerracottaM = lam("roofTerracotta", () => ({ map: roofHD("#c96b52"), side: THREE.DoubleSide }));
  const roofSlateM = lam("roofSlate", () => ({ map: roofHD("#59687c", true), side: THREE.DoubleSide }));
  const timberM = lam("darkTimber", () => ({ color: "#6d462d" }));
  const oakM = lam("oakBeam", () => ({ map: rep(beam(), 1, 1) }));
  const ironM = lam("ironMat", () => ({ color: "#4d4a54" }));
  const brassM = lamPhong("brassMat", () => ({ color: "#dfa946", specular: "#fff3bd", shininess: 75 }), 0.25);
  const copperM = lamPhong("copperMat", () => ({ map: copperHD(), specular: "#ffdbb5", shininess: 68 }), 0.22);
  const goldMat = lamPhong("goldPileMat", () => ({
    map: goldCoinHD(),
    emissive: "#a8720a",
    emissiveIntensity: 0.20,
    specular: "#fff6bd",
    shininess: 88,
  }), 0.25);

  // =========================================================================
  // 1. UNIFIED TERRAIN, LEFT DIRT TRAIL & PIPELINE GRAVEL PATH
  // =========================================================================
  buildTerrain(b);

  // Man A's Uphill Dirt Trail along x = -3.8 (z: 18.2 -> -12.0)
  for (let zi = 0; zi < 30; zi++) {
    const z0 = 18.2 - zi * 1.0, z1 = z0 - 1.0;
    const cx0 = -3.8 + 0.14 * Math.sin(z0 * 0.25), cx1 = -3.8 + 0.14 * Math.sin(z1 * 0.25);
    const y0 = groundAt(cx0, z0) + 0.016, y1 = groundAt(cx1, z1) + 0.016;
    b.add(quad(V(cx0 - 1.05, y0, z0), V(cx0 + 1.05, y0, z0), V(cx1 + 1.05, y1, z1), V(cx1 - 1.05, y1, z1), 0.55, 0.26), earthM);
  }

  // Man B's Pipeline Service Gravel Pad along x = +3.6 (z: 17.0 -> -12.0)
  for (let zi = 0; zi < 29; zi++) {
    const z0 = 17.0 - zi * 1.0, z1 = z0 - 1.0;
    const y0 = groundAt(3.6, z0) + 0.014, y1 = groundAt(3.6, z1) + 0.014;
    b.add(quad(V(2.85, y0, z0), V(4.35, y0, z0), V(4.35, y1, z1), V(2.85, y1, z1), 0.4, 0.26), earthM);
  }
  // Wider Valve & Burst Trench Service Pad around [3.6, groundAt, 2.0]
  for (let zi = 0; zi < 4; zi++) {
    const z0 = 3.8 - zi * 0.9, z1 = z0 - 0.9;
    const y0 = groundAt(3.6, z0) + 0.018, y1 = groundAt(3.6, z1) + 0.018;
    b.add(quad(V(1.9, y0, z0), V(5.3, y0, z0), V(5.3, y1, z1), V(1.9, y1, z1), 0.85, 0.24), earthM);
  }
  // Wooden trench duckboards around burst joint at [3.6, groundAt(3.6, 2.0), 2.0]
  const yPad = groundAt(3.6, 2.0) + 0.025;
  for (const dz of [-0.55, -0.25, 0.05, 0.35, 0.65]) {
    b.add(boxGeo(V(2.45, yPad, 2.0 + dz - 0.09), V(4.75, yPad + 0.045, 2.0 + dz + 0.09), 1, true), planksM);
  }

  // =========================================================================
  // 2. ZONE A: CRYSTAL SPRING, WOODEN PIER & INTAKE (x:-14..14, z:14..32, y:0)
  // =========================================================================
  // Sparkling translucent turquoise-blue springWater (y = -0.18)
  const springWaterMat = lamPhong("springWaterMat", () => ({
    map: rep(springWaterHD(), 5, 4),
    color: "#9be9fa",
    emissive: "#1c6e8c",
    emissiveIntensity: 0.16,
    specular: "#ffffff",
    shininess: 92,
    transparent: true,
    opacity: 0.86,
  }), 0.3);
  const waterGeo = new THREE.PlaneGeometry(38, 26, 24, 16).rotateX(-Math.PI / 2);
  const springWater = new THREE.Mesh(waterGeo, springWaterMat);
  springWater.position.set(0, -0.18, 31.4);
  springWater.receiveShadow = true;
  springWater.layers.set(NOINK);
  root.add(springWater);

  // Water extension into intake alcove (x: 2.5..4.7, z: 17.2..18.8)
  const alcoveWater = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8).rotateX(-Math.PI / 2), springWaterMat);
  alcoveWater.position.set(3.6, -0.18, 18.0);
  alcoveWater.layers.set(NOINK);
  root.add(alcoveWater);

  // Stone retaining edge along z = 18.55 (leaving Man A dipping steps x:-4.7..-2.9, pier x:0.35..2.65, intake x:2.8..4.4 clear)
  b.add(boxGeo(V(-14.5, -0.65, 18.25), V(-4.7, 0.18, 18.95), 2, true), stoneM);
  b.add(boxGeo(V(-14.55, 0.18, 18.20), V(-4.65, 0.28, 19.00), 2, true), plinthM);
  b.add(boxGeo(V(-2.9, -0.65, 18.25), V(0.35, 0.18, 18.95), 2, true), stoneM);
  b.add(boxGeo(V(-2.95, 0.18, 18.20), V(0.40, 0.28, 19.00), 2, true), plinthM);
  b.add(boxGeo(V(4.55, -0.65, 18.25), V(14.5, 0.18, 18.95), 2, true), stoneM);
  b.add(boxGeo(V(4.50, 0.18, 18.20), V(14.55, 0.28, 19.00), 2, true), plinthM);

  // Stone intake alcove curb around [3.6, 0.15, 17.8]
  b.add(boxGeo(V(2.55, -0.55, 17.05), V(4.65, 0.18, 17.35), 2, true), stoneM);
  b.add(boxGeo(V(4.42, -0.55, 17.35), V(4.72, 0.20, 18.60), 2, true), stoneM);

  // Man A dipping stepping stones at x = -3.8 (flat, smooth, flush with ground)
  for (const [sx, sz, sy] of [[-3.8, 16.9, 0.015], [-3.8, 17.7, 0.01], [-3.8, 18.45, -0.02], [-3.75, 19.1, -0.10]] as const) {
    b.add(boxGeo(V(sx - 0.55, sy - 0.12, sz - 0.34), V(sx + 0.55, sy + 0.02, sz + 0.34), 1, true), plinthM);
  }

  // Wooden Pier Dock at x = +1.5, z = +17.5 (x: +0.35..+2.65, z: +15.8..+20.6, y = 0.16)
  b.add(boxGeo(V(0.35, 0.08, 15.8), V(2.65, 0.18, 20.6), 1.6, true), planksM);
  b.add(boxGeo(V(0.55, 0.0, 15.2), V(2.45, 0.10, 15.85), 1.2, true), planksM);
  for (const px of [0.52, 2.48]) for (const pz of [16.1, 18.3, 20.35]) {
    b.add(new THREE.CylinderGeometry(0.10, 0.11, 1.55, 10).translate(0, -0.45, 0), timberM, M4(px, 0, pz));
    b.add(new THREE.CylinderGeometry(0.115, 0.115, 0.06, 10), timberM, M4(px, 0.35, pz));
  }
  const ropeM = lam("ropeMat", () => ({ color: "#b68f58" }));
  b.add(new THREE.TorusGeometry(0.20, 0.032, 8, 16).rotateX(Math.PI / 2), ropeM, M4(1.05, 0.21, 19.65));
  addPail(b, 2.05, 0.18, 19.45);

  // Brass Intake Strainer at [3.6, 0.15, 17.8] + curved copper intake riser
  b.add(new THREE.CylinderGeometry(0.24, 0.24, 0.54, 16).rotateX(Math.PI / 2), brassM, M4(3.6, 0.15, 17.85));
  for (const rz of [17.64, 17.78, 17.92, 18.06]) {
    b.add(new THREE.TorusGeometry(0.245, 0.018, 8, 18), ironM, M4(3.6, 0.15, rz));
  }
  const intakeCurve = new THREE.CatmullRomCurve3([
    V(3.6, 0.15, 17.65),
    V(3.6, 0.32, 17.35),
    V(3.6, 0.44, 17.15),
  ]);
  b.add(new THREE.TubeGeometry(intakeCurve, 12, 0.15, 12, false), copperM);

  // Bucket Station around [-3.8, 0.0, 15.8] (keeping x = -3.8 +- 0.75 clear for Man A!)
  addBarrel(b, -5.20, 0.0, 16.05, 1.0, 0.3);
  addBarrel(b, -5.55, 0.0, 15.10, 0.95, 1.2);
  addBarrel(b, -5.25, 0.74, 15.70, 0.76, -0.4); // stacked upper oak barrel
  addBarrel(b, -2.42, 0.0, 15.85, 0.92, 0.6);
  // Wooden bucket rack at [-5.15, 0, 14.0]
  b.add(boxGeo(V(-5.25, 0, 13.55), V(-5.11, 1.38, 13.69), 1), timberM);
  b.add(boxGeo(V(-5.25, 0, 14.45), V(-5.11, 1.38, 14.59), 1), timberM);
  b.add(boxGeo(V(-5.26, 1.26, 13.45), V(-5.10, 1.38, 14.69), 1, true), oakM);
  addPail(b, -5.18, 0.76, 13.86, 0.85);
  addPail(b, -5.18, 0.76, 14.28, 0.85);
  addPail(b, -2.55, 0.0, 16.75);
  addPail(b, -4.65, 0.0, 16.85);
  addLanternPost(b, root, lanternFlames, -2.28, 0.0, 15.2, -1);

  // Riverbank boulders, bullrushes, lily pads & Zone A perimeter foliage
  for (const [bx, bz, rx, ry, rz] of [
    [-7.5, 18.8, 1.05, 0.65, 0.85], [-6.1, 19.2, 0.72, 0.48, 0.65],
    [6.2, 18.9, 1.15, 0.72, 0.9], [8.8, 19.3, 0.85, 0.55, 0.78],
    [-11.2, 19.6, 1.35, 0.85, 1.1], [11.6, 19.5, 1.4, 0.9, 1.15],
  ] as const) {
    addBoulder(b, bx, -0.15, bz, rx, ry, rz, bx * 0.3);
  }
  for (const [cx, cz, s] of [
    [-6.9, 19.8, 11], [-5.4, 19.7, 22], [-1.3, 19.6, 33],
    [5.6, 19.7, 44], [7.4, 20.1, 55], [9.8, 19.8, 66], [-9.2, 20.2, 77],
  ] as const) {
    addCattails(b, cx, -0.20, cz, s);
  }
  const lilyM = lam("lilyPad", () => ({ color: "#68a34c", side: THREE.DoubleSide }));
  for (const [lx, lz, lr] of [[-5.6, 21.8, 0.34], [-4.8, 22.4, 0.26], [6.4, 21.5, 0.32], [7.1, 22.3, 0.25], [-0.4, 22.8, 0.29]] as const) {
    b.add(new THREE.CylinderGeometry(lr, lr, 0.02, 12, 1, false, 0.25, Math.PI * 1.75), lilyM, M4(lx, -0.17, lz, lx));
  }

  // =========================================================================
  // 3. ZONE B: SPLIT TRAIL & ELEVATED COPPER-IRON PIPELINE (z: 14 -> -12)
  // =========================================================================
  addFenceSlope(b, -6.6, 13.5, -11.5, 12);

  // Wildflowers & flanking trail boulders (strictly clear of x=-3.8 & x=+3.6)
  for (let zi = 0; zi < 10; zi++) {
    const z = 12.2 - zi * 2.5;
    addWildflowers(b, -5.65 + (zi % 2) * 0.35, z, 300 + zi * 17);
    addWildflowers(b, -1.65 - (zi % 2) * 0.3, z - 0.6, 500 + zi * 19);
    addWildflowers(b, 5.55 + (zi % 2) * 0.4, z + 0.3, 700 + zi * 23);
  }
  for (const [bx, bz, rx, ry, rz] of [
    [-7.6, 10.5, 0.9, 0.55, 0.75], [-7.4, 2.5, 1.0, 0.6, 0.8], [-7.5, -5.5, 0.85, 0.52, 0.72],
    [-1.15, 7.8, 0.48, 0.32, 0.42], [-1.05, -2.2, 0.52, 0.34, 0.45],
    [6.1, 8.5, 0.88, 0.58, 0.78], [6.3, -1.2, 0.95, 0.62, 0.82], [6.0, -7.8, 0.82, 0.52, 0.74],
  ] as const) {
    addBoulder(b, bx, groundAt(bx, bz) - 0.05, bz, rx, ry, rz, bz * 0.2);
  }

  // Pipeline elevation helper: matches [3.6, 1.84, 2.0] at burst joint
  const pipeY = (z: number) =>
    z > 14.0 ? THREE.MathUtils.lerp(0.60, 0.44, Math.min(1, (z - 14.0) / 3.2)) : groundAt(3.6, z) + 0.60;

  const jointZ = [17.2, 13.8, 10.0, 6.0, 2.0, -2.0, -6.0, -9.8, -12.55];
  const pipeSegments: THREE.Group[] = [];
  const sightSegments = new Set([2, 4, 6]);
  const glassM = lamPhong("pipeGlass", () => ({
    color: "#d4f2ff",
    specular: "#ffffff",
    shininess: 110,
    transparent: true,
    opacity: 0.34,
  }), 0.3);

  for (let i = 0; i < jointZ.length - 1; i++) {
    const zA = jointZ[i], zB = jointZ[i + 1];
    const pA = V(3.6, pipeY(zA), zA), pB = V(3.6, pipeY(zB), zB);
    const { m, len, q, mid } = segMat4(pA, pB);

    const segGroup = new THREE.Group();
    const sb = new Batch();

    if (sightSegments.has(i)) {
      // Split into copper front/back + brass-ringed crystal sight glass in center
      const pM1 = pA.clone().lerp(pB, 0.36);
      const pM2 = pA.clone().lerp(pB, 0.64);
      const s1 = segMat4(pA, pM1), s2 = segMat4(pM2, pB), sg = segMat4(pM1, pM2);
      sb.add(new THREE.CylinderGeometry(0.16, 0.16, 1.0, 16), copperM, s1.m);
      sb.add(new THREE.CylinderGeometry(0.16, 0.16, 1.0, 16), copperM, s2.m);
      sb.add(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16), brassM, new THREE.Matrix4().compose(pM1, q, V(1, 1, 1)));
      sb.add(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 16), brassM, new THREE.Matrix4().compose(pM2, q, V(1, 1, 1)));
      // Add glass tube separately with NOINK so transparent sight glass stays clean
      const glassMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 1.0, 16), glassM);
      glassMesh.applyMatrix4(sg.m);
      glassMesh.layers.set(NOINK);
      segGroup.add(glassMesh);
    } else {
      sb.add(new THREE.CylinderGeometry(0.16, 0.16, 1.0, 16), copperM, m);
    }
    void len;

    // Cast-iron bolted flanges at start, middle, end
    for (const t of [0.02, 0.5, 0.98]) {
      if (sightSegments.has(i) && Math.abs(t - 0.5) < 0.1) continue;
      const fp = pA.clone().lerp(pB, t);
      const fm = new THREE.Matrix4().compose(fp, q, V(1, 1, 1));
      sb.add(new THREE.CylinderGeometry(0.225, 0.225, 0.085, 16), ironM, fm);
      for (let bi = 0; bi < 6; bi++) {
        const ba = (bi / 6) * Math.PI * 2;
        const off = V(Math.cos(ba) * 0.19, 0, Math.sin(ba) * 0.19).applyQuaternion(q);
        sb.add(new THREE.CylinderGeometry(0.018, 0.018, 0.11, 6), brassM, new THREE.Matrix4().compose(fp.clone().add(off), q, V(1, 1, 1)));
      }
    }
    // Smooth spherical copper elbow knuckle at joint A
    sb.add(new THREE.SphereGeometry(0.165, 12, 10), copperM, M4(pA.x, pA.y, pA.z));
    void mid;

    sb.build(segGroup);
    root.add(segGroup);
    pipeSegments.push(segGroup);
  }

  // 8 Timber A-Frame Trestles along x = +3.6
  const trestleZs = [13.8, 10.0, 6.0, 2.0, -2.0, -6.0, -9.8, -12.4];
  const trestles: THREE.Group[] = [];
  for (const tz of trestleZs) {
    const tg = new THREE.Group();
    const tb = new Batch();
    const gy = groundAt(3.6, tz);
    const py = pipeY(tz) - 0.16;
    const h = Math.max(0.35, py - gy);
    // Stone footing pads
    for (const sx of [-0.42, 0.42]) {
      tb.add(boxGeo(V(3.6 + sx - 0.14, gy - 0.06, tz - 0.14), V(3.6 + sx + 0.14, gy + 0.08, tz + 0.14), 1), stoneM);
      const { m } = segMat4(V(3.6 + sx, gy + 0.04, tz), V(3.6 + sx * 0.45, py, tz));
      tb.add(new THREE.BoxGeometry(0.11, 1.0, 0.11), oakM, m);
    }
    // Cross-beam & cast-iron saddle cradle
    tb.add(boxGeo(V(3.26, py - 0.12, tz - 0.08), V(3.94, py, tz + 0.08), 1, true), timberM);
    tb.add(boxGeo(V(3.32, gy + h * 0.42, tz - 0.05), V(3.88, gy + h * 0.50, tz + 0.05), 1, true), oakM);
    tb.add(new THREE.CylinderGeometry(0.20, 0.22, 0.16, 12, 1, false, Math.PI * 0.5, Math.PI).rotateX(Math.PI / 2), ironM, M4(3.6, py + 0.14, tz));
    tb.build(tg);
    root.add(tg);
    trestles.push(tg);
  }

  // ---- Critical Valve Manifold, Burst Joint, Repair Collar & Water Jets at [3.6, 1.84, 2.0] ----
  const bx = 3.6, by = 1.84, bz = 2.0;

  // Static brass pressure gauge & valve body housing
  const gaugeDialM = lam("gaugeDialM", () => ({ map: gaugeDialTex() }));
  b.add(new THREE.CylinderGeometry(0.04, 0.045, 0.34, 10), brassM, M4(bx, by + 0.26, bz - 0.22));
  b.add(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 16).rotateZ(Math.PI / 2), brassM, M4(bx, by + 0.44, bz - 0.22));
  b.add(new THREE.CircleGeometry(0.12, 16).rotateY(-Math.PI / 2), gaugeDialM, M4(bx - 0.032, by + 0.44, bz - 0.22));

  // burstJoint (Group centered at [3.6, 1.84, 2.0] for pipeShake)
  const burstJoint = new THREE.Group();
  burstJoint.position.set(bx, by, bz);
  const bjb = new Batch();
  bjb.add(new THREE.CylinderGeometry(0.23, 0.23, 0.26, 16).rotateX(Math.PI / 2), ironM, M4(0, 0, 0));
  bjb.add(new THREE.TorusGeometry(0.235, 0.025, 8, 18), brassM, M4(0, 0, -0.10));
  bjb.add(new THREE.TorusGeometry(0.235, 0.025, 8, 18), brassM, M4(0, 0, 0.10));
  // Side valve boss extending West (-X) to [3.26, 2.04, 2.0]
  const { m: stemM } = segMat4(V(0, 0, 0), V(-0.34, 0.20, 0));
  bjb.add(new THREE.CylinderGeometry(0.055, 0.065, 1.0, 12), brassM, stemM);
  bjb.build(burstJoint);
  root.add(burstJoint);

  // valveWheel (mounted inside oriented pivot so rotation.z spins cleanly around West-facing valve stem!)
  const valveMount = new THREE.Group();
  valveMount.position.set(bx - 0.34, by + 0.20, bz);
  valveMount.rotation.set(0, -Math.PI / 2, 0.35);
  root.add(valveMount);

  const valveWheel = new THREE.Group();
  const vwb = new Batch();
  const redValveM = lamPhong("redValveM", () => ({ color: "#d64238", specular: "#ffd6d2", shininess: 65 }), 0.22);
  vwb.add(new THREE.TorusGeometry(0.23, 0.034, 10, 24), redValveM);
  vwb.add(new THREE.CylinderGeometry(0.055, 0.055, 0.06, 12).rotateX(Math.PI / 2), brassM);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spM = new THREE.Matrix4().makeRotationZ(a);
    vwb.add(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), redValveM, spM);
  }
  vwb.build(valveWheel);
  valveMount.add(valveWheel);

  // repairCollar (sleek gleaming brass clamp sleeve centered at [3.6, 1.84, 2.0])
  const repairCollar = new THREE.Group();
  repairCollar.position.set(bx, by, bz);
  const rcb = new Batch();
  rcb.add(new THREE.CylinderGeometry(0.215, 0.215, 0.56, 20).rotateX(Math.PI / 2), brassM);
  rcb.add(new THREE.TorusGeometry(0.235, 0.028, 8, 20), brassM, M4(0, 0, -0.22));
  rcb.add(new THREE.TorusGeometry(0.235, 0.028, 8, 20), brassM, M4(0, 0, 0.22));
  // Heavy side clamp flanges + 8 bolts
  for (const sx of [-0.23, 0.23]) {
    rcb.add(boxGeo(V(sx - 0.04, -0.05, -0.26), V(sx + 0.04, 0.05, 0.26), 0), brassM);
    for (const bz2 of [-0.18, -0.06, 0.06, 0.18]) {
      rcb.add(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 6), ironM, M4(sx, 0, bz2));
    }
  }
  rcb.build(repairCollar);
  root.add(repairCollar);

  // burstJets (pressurized 3D water spray cones & arc plumes at [3.6, 1.84, 2.0], NOINK)
  const burstJets = new THREE.Group();
  burstJets.position.set(bx, by, bz);
  const jetWaterM = lamPhong("burstWaterM", () => ({
    color: "#8ce8ff",
    emissive: "#48bfff",
    emissiveIntensity: 0.42,
    specular: "#ffffff",
    shininess: 95,
    transparent: true,
    opacity: 0.84,
  }), 0.3);
  const foamM = new THREE.MeshBasicMaterial({ color: "#f2fbff", transparent: true, opacity: 0.88 });
  const sprayDirs: [number, number, number, number, number][] = [
    [-1.0, 0.55, 0.2, 0.28, 1.35],
    [-0.75, 0.95, -0.35, 0.24, 1.45],
    [0.95, 0.65, 0.15, 0.26, 1.30],
    [0.45, 1.15, 0.4, 0.22, 1.50],
    [-0.3, 1.25, -0.5, 0.21, 1.42],
    [0.2, 0.85, 0.9, 0.25, 1.25],
    [-0.5, -0.35, 0.65, 0.22, 1.10],
    [0.65, -0.30, -0.6, 0.22, 1.10],
  ];
  for (const [dx, dy, dz, rad, len] of sprayDirs) {
    const dir = V(dx, dy, dz).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, len, 12, 1, true).translate(0, len * 0.5, 0), jetWaterM);
    cone.quaternion.copy(q);
    cone.position.copy(dir).multiplyScalar(0.18);
    cone.layers.set(NOINK);
    burstJets.add(cone);

    const drop = new THREE.Mesh(new THREE.SphereGeometry(rad * 0.48, 8, 6), foamM);
    drop.position.copy(dir).multiplyScalar(len * 0.92);
    drop.layers.set(NOINK);
    burstJets.add(drop);
  }
  const sprayCollar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.055, 8, 18), foamM);
  sprayCollar.layers.set(NOINK);
  burstJets.add(sprayCollar);
  root.add(burstJets);

  // pipeWaterStream (continuous glowing cyan-blue stream inside pipe & visible through sight glasses)
  const pipePts = jointZ.map((z) => V(3.6, pipeY(z), z));
  const pipeWaterCurve = new THREE.CatmullRomCurve3(pipePts);
  const pipeStreamMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(0.32, 0.88, 1.25),
    transparent: true,
    opacity: 0.88,
  });
  const pipeWaterStream = new THREE.Mesh(new THREE.TubeGeometry(pipeWaterCurve, 64, 0.135, 10, false), pipeStreamMat);
  pipeWaterStream.layers.set(NOINK);
  root.add(pipeWaterStream);

  // Zone B set props (tool crate, spare pipes, lantern post)
  addCrate(b, 5.15, groundAt(5.15, 4.4), 4.4, -0.35, "tools");
  addBarrel(b, 5.35, groundAt(5.35, 3.3), 3.3, 0.9);
  addPail(b, 4.85, groundAt(4.85, 1.3), 1.3);
  addLanternPost(b, root, lanternFlames, 5.05, groundAt(5.05, 2.25), 2.25, -1);

  // =========================================================================
  // 4. ZONE C: VILLAGE SQUARE, STONE CISTERN & COIN TABLE (z: -24..-12, y: 2.80)
  // =========================================================================
  const vy = 2.80;
  // Cobble Village Square paving (x: -15..+10.5, z: -24.5..-11.8)
  b.add(quad(V(-15.0, vy + 0.008, -11.8), V(10.5, vy + 0.008, -11.8), V(10.5, vy + 0.008, -24.5), V(-15.0, vy + 0.008, -24.5), 6.4, 3.2), cobbleM);
  // Stone plaza curb segments at z = -11.8 (clear of trail x:-3.8 and pipe x:+3.6)
  b.add(boxGeo(V(-14.5, vy - 0.06, -11.95), V(-5.1, vy + 0.14, -11.65), 2, true), plinthM);
  b.add(boxGeo(V(-2.5, vy - 0.06, -11.95), V(2.7, vy + 0.14, -11.65), 2, true), plinthM);
  b.add(boxGeo(V(4.5, vy - 0.06, -11.95), V(9.8, vy + 0.14, -11.65), 2, true), plinthM);

  // ---- Aqueduct Stone Cistern Fountain at [3.6, 2.80, -14.2] ----
  const cx = 3.6, cz = -14.2;
  // Hollow circular carved stone basin via LatheGeometry
  const basinProf = [
    new THREE.Vector2(0.0, 0.02),
    new THREE.Vector2(1.06, 0.08),
    new THREE.Vector2(1.06, 0.88),
    new THREE.Vector2(1.00, 0.90),
    new THREE.Vector2(1.00, 0.98),
    new THREE.Vector2(1.42, 0.98),
    new THREE.Vector2(1.42, 0.84),
    new THREE.Vector2(1.34, 0.84),
    new THREE.Vector2(1.38, 0.0),
    new THREE.Vector2(0.0, 0.0),
  ];
  b.add(new THREE.LatheGeometry(basinProf, 24), stoneM, M4(cx, vy, cz));
  b.add(new THREE.TorusGeometry(1.22, 0.17, 10, 24).rotateX(Math.PI / 2), plinthM, M4(cx, vy + 0.94, cz));

  // North Stone Aqueduct Headwall & Copper Feed Riser (facing +Z South toward camera!)
  b.add(boxGeo(V(cx - 0.68, vy, cz - 1.62), V(cx + 0.68, vy + 2.15, cz - 0.96), 2, true), stoneM);
  b.add(boxGeo(V(cx - 0.78, vy + 2.15, cz - 1.72), V(cx + 0.78, vy + 2.34, cz - 0.88), 1.5, true), plinthM);
  // Copper feed pipe looping cleanly from pipe end (3.6, 3.40, -12.55) outside cistern wall around east edge to lion headwall
  const riserCurve = new THREE.CatmullRomCurve3([
    V(3.6, 3.40, -12.55),
    V(4.65, 3.48, -12.65),
    V(5.12, 3.85, -13.95),
    V(4.65, 4.18, -15.35),
    V(3.6, 4.18, -15.35),
  ]);
  b.add(new THREE.TubeGeometry(riserCurve, 24, 0.145, 12, false), copperM);

  // Brass Lion Spout Head at [3.6, 4.18, -15.12] facing +Z
  const lPos = V(cx, vy + 1.38, cz - 0.92);
  b.add(new THREE.TorusGeometry(0.24, 0.075, 10, 16), brassM, M4(lPos.x, lPos.y, lPos.z));
  b.add(new THREE.SphereGeometry(0.20, 12, 10), brassM, M4(lPos.x, lPos.y, lPos.z + 0.05));
  b.add(new THREE.BoxGeometry(0.16, 0.14, 0.18), brassM, M4(lPos.x, lPos.y - 0.04, lPos.z + 0.17));
  b.add(new THREE.CylinderGeometry(0.065, 0.075, 0.18, 12).rotateX(Math.PI / 2), brassM, M4(lPos.x, lPos.y - 0.06, lPos.z + 0.24));

  // cisternWater (rising circular turquoise water surface inside basin)
  const cisternWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.04, 1.04, 0.08, 24),
    springWaterMat,
  );
  cisternWater.position.set(cx, vy + 0.14, cz);
  cisternWater.layers.set(NOINK);
  root.add(cisternWater);

  // cisternSpoutStream (parabolic crystal stream arcing cleanly from lion mouth inside cistern pool)
  const spoutCurve = new THREE.CatmullRomCurve3([
    V(cx, vy + 1.32, cz - 0.68),
    V(cx, vy + 1.24, cz - 0.44),
    V(cx, vy + 0.94, cz - 0.24),
    V(cx, vy + 0.32, cz - 0.12),
  ]);
  const cisternSpoutStream = new THREE.Mesh(
    new THREE.TubeGeometry(spoutCurve, 20, 0.062, 10, false),
    lamPhong("spoutWaterM", () => ({
      color: "#8ce8ff",
      emissive: "#32b8f0",
      emissiveIntensity: 0.45,
      specular: "#ffffff",
      shininess: 95,
      transparent: true,
      opacity: 0.88,
    }), 0.3),
  );
  cisternSpoutStream.layers.set(NOINK);
  root.add(cisternSpoutStream);

  // ---- Overflowing Copper Coin Hopper at [5.2, 2.80, -13.0] ----
  const hx = 5.2, hz = -13.0;
  for (const [dx, dz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) {
    b.add(boxGeo(V(hx + dx - 0.045, vy, hz + dz - 0.045), V(hx + dx + 0.045, vy + 0.72, hz + dz + 0.045), 1), timberM);
  }
  b.add(new THREE.CylinderGeometry(0.46, 0.18, 0.48, 16).translate(0, vy + 0.86, 0), copperM, M4(hx, 0, hz));
  b.add(new THREE.TorusGeometry(0.46, 0.035, 8, 18).rotateX(Math.PI / 2), brassM, M4(hx, vy + 1.10, hz));
  // Link pipe from cistern east wall to coin hopper
  const linkCurve = new THREE.CatmullRomCurve3([V(cx + 1.28, vy + 0.82, cz + 0.35), V(hx - 0.25, vy + 1.18, hz - 0.1)]);
  b.add(new THREE.TubeGeometry(linkCurve, 10, 0.055, 8, false), brassM);
  // Overflowing gold coin mound inside hopper
  b.add(new THREE.SphereGeometry(0.38, 14, 10), goldMat, M4(hx, vy + 1.02, hz, 0, 1.0, 0.55, 1.0));
  for (const [cxo, cyo, czo] of [[-0.16, 1.16, 0.12], [0.14, 1.14, -0.10], [0.02, 1.22, 0.02]]) {
    b.add(new THREE.CylinderGeometry(0.08, 0.085, 0.08, 12), goldMat, M4(hx + cxo, vy + cyo, hz + czo));
  }

  // ---- Man A Coin Counting Table & Barrel at [-4.4, 2.80, -14.5] ----
  const tx = -4.4, tz = -14.5;
  b.add(boxGeo(V(tx - 0.88, vy + 0.76, tz - 0.54), V(tx + 0.88, vy + 0.82, tz + 0.54), 1.5, true), honeyCedarM);
  b.add(boxGeo(V(tx - 0.76, vy + 0.24, tz - 0.42), V(tx + 0.76, vy + 0.28, tz + 0.42), 1.5, true), oakM);
  for (const lx of [tx - 0.78, tx + 0.78]) for (const lz of [tz - 0.44, tz + 0.44]) {
    b.add(boxGeo(V(lx - 0.05, vy, lz - 0.05), V(lx + 0.05, vy + 0.76, lz + 0.05), 1), timberM);
  }
  // Open tally ledger + oak barrel + wooden stool + bucket
  const ledgerM = lam("ledgerMat", () => ({ map: ledgerTex() }));
  b.add(boxGeo(V(tx + 0.16, vy + 0.82, tz - 0.22), V(tx + 0.66, vy + 0.845, tz + 0.20), 0, true), ledgerM);
  addBarrel(b, tx - 1.25, vy, tz + 0.45, 0.96, 0.4);
  addPail(b, tx - 1.15, vy, tz + 1.32);
  b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 12).translate(0, 0.44, 0), oakM, M4(tx, vy, tz - 0.92));
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    b.add(new THREE.CylinderGeometry(0.025, 0.02, 0.44, 6).translate(Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13), timberM, M4(tx, vy, tz - 0.92));
  }

  // 10 Stackable bucketCoins meshes on Man A's counting table (y = vy + 0.82 = 3.62)
  const bucketCoins: THREE.Mesh[] = [];
  const bucketSlots: [number, number, number][] = [
    [-0.64, -0.32, 0.12], [-0.42, -0.34, 0.18], [-0.20, -0.30, 0.14],
    [-0.66, -0.06, 0.22], [-0.44, -0.04, 0.16], [-0.22, -0.08, 0.24],
    [-0.60, 0.22, 0.15],  [-0.38, 0.24, 0.20],  [-0.16, 0.20, 0.11],
    [-0.02, -0.18, 0.17],
  ];
  for (let i = 0; i < 10; i++) {
    const [dx, dz, h] = bucketSlots[i];
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.086, h, 14), goldMat);
    stack.position.set(tx + dx, vy + 0.82 + h / 2, tz + dz);
    stack.rotation.y = i * 0.6;
    stack.castShadow = true;
    stack.receiveShadow = true;
    root.add(stack);
    bucketCoins.push(stack);
  }

  // ---- Village Square Market Stalls, Cottages & Props (leaving plaza x:-2.2..2.2, z:-19.2..-14.8 open!) ----
  const addMarketStall = (sx: number, sz: number, stripe: string, withSign = false) => {
    const awnM = lam("awn_" + stripe, () => ({ map: awningTex(stripe), side: THREE.DoubleSide }));
    for (const [dx, dz, h] of [[-1.55, -0.85, 2.75], [1.55, -0.85, 2.75], [-1.55, 0.85, 2.32], [1.55, 0.85, 2.32]] as const) {
      b.add(boxGeo(V(sx + dx - 0.065, vy, sz + dz - 0.065), V(sx + dx + 0.065, vy + h, sz + dz + 0.065), 1), timberM);
    }
    b.add(boxGeo(V(sx - 1.52, vy, sz - 0.55), V(sx + 1.52, vy + 0.86, sz + 0.25), 1.5, true), oakM);
    b.add(boxGeo(V(sx - 1.58, vy + 0.84, sz - 0.62), V(sx + 1.58, vy + 0.90, sz + 0.32), 1.5, true), honeyCedarM);
    // Sloped striped canopy tilted forward (+Z)
    b.add(quad(V(sx - 1.75, vy + 2.30, sz + 1.05), V(sx + 1.75, vy + 2.30, sz + 1.05), V(sx + 1.75, vy + 2.84, sz - 0.98), V(sx - 1.75, vy + 2.84, sz - 0.98), 2.5, 1), awnM);
    b.add(quad(V(sx - 1.75, vy + 2.08, sz + 1.05), V(sx + 1.75, vy + 2.08, sz + 1.05), V(sx + 1.75, vy + 2.30, sz + 1.05), V(sx - 1.75, vy + 2.30, sz + 1.05), 2.5, 0.25), awnM);
    if (withSign) {
      const signM = lam("villageSignM", () => ({ map: villageSignTex(), side: THREE.DoubleSide }));
      b.add(quad(V(sx - 0.95, vy + 2.34, sz + 0.92), V(sx + 0.95, vy + 2.34, sz + 0.92), V(sx + 0.95, vy + 2.94, sz + 0.92), V(sx - 0.95, vy + 2.94, sz + 0.92)), signM);
      b.add(boxGeo(V(sx - 0.98, vy + 2.32, sz + 0.86), V(sx + 0.98, vy + 2.96, sz + 0.90), 1), timberM);
    }
    addCrate(b, sx - 0.95, vy + 0.90, sz - 0.15, 0.1, "apples");
    addCrate(b, sx + 0.75, vy + 0.90, sz - 0.12, -0.15, "bread");
    addBrassLantern(b, root, lanternFlames, sx + 1.25, vy + 2.10, sz + 0.78, vy + 2.30);
  };
  addMarketStall(-8.6, -21.4, "#c6503e", true);
  addMarketStall(-1.6, -22.2, "#4a7866", false);

  // Background Village Cottages framing North edge (z: -25.5..-30.5)
  const addBgCottage = (cx2: number, cz2: number, w: number, d: number, h: number, wallCol: string, shutterCol: string, slateRoof: boolean) => {
    const fM = lam("bgF_" + cx2, () => ({ map: facadeHD("bg_" + cx2, w, h, { wall: wallCol, shutter: shutterCol, door: true, timber: true }) }));
    const sM = lam("bgS_" + cx2, () => ({ map: facadeHD("bgs_" + cx2, d, h, { wall: wallCol, shutter: shutterCol, timber: true }) }));
    const rM = slateRoof ? roofSlateM : roofTerracottaM;
    b.add(boxGeo(V(cx2 - w / 2 - 0.1, vy, cz2 - d / 2 - 0.1), V(cx2 + w / 2 + 0.1, vy + 0.35, cz2 + d / 2 + 0.1), 2), stoneM);
    b.add(quad(V(cx2 - w / 2, vy, cz2 + d / 2), V(cx2 + w / 2, vy, cz2 + d / 2), V(cx2 + w / 2, vy + h, cz2 + d / 2), V(cx2 - w / 2, vy + h, cz2 + d / 2)), fM);
    b.add(quad(V(cx2 + w / 2, vy, cz2 - d / 2), V(cx2 - w / 2, vy, cz2 - d / 2), V(cx2 - w / 2, vy + h, cz2 - d / 2), V(cx2 + w / 2, vy + h, cz2 - d / 2)), fM);
    b.add(quad(V(cx2 - w / 2, vy, cz2 - d / 2), V(cx2 - w / 2, vy, cz2 + d / 2), V(cx2 - w / 2, vy + h, cz2 + d / 2), V(cx2 - w / 2, vy + h, cz2 - d / 2)), sM);
    b.add(quad(V(cx2 + w / 2, vy, cz2 + d / 2), V(cx2 + w / 2, vy, cz2 - d / 2), V(cx2 + w / 2, vy + h, cz2 - d / 2), V(cx2 + w / 2, vy + h, cz2 + d / 2)), sM);
    b.add(tri(V(cx2 - w / 2, vy + h, cz2 - d / 2), V(cx2 - w / 2, vy + h, cz2 + d / 2), V(cx2 - w / 2, vy + h + 2.0, cz2)), lam("bgG_" + cx2, () => ({ color: wallCol, side: THREE.DoubleSide })));
    b.add(tri(V(cx2 + w / 2, vy + h, cz2 + d / 2), V(cx2 + w / 2, vy + h, cz2 - d / 2), V(cx2 + w / 2, vy + h + 2.0, cz2)), lam("bgG_" + cx2, () => ({ color: wallCol, side: THREE.DoubleSide })));
    b.add(quad(V(cx2 - w / 2 - 0.35, vy + h - 0.15, cz2 + d / 2 + 0.35), V(cx2 + w / 2 + 0.35, vy + h - 0.15, cz2 + d / 2 + 0.35), V(cx2 + w / 2 + 0.35, vy + h + 2.05, cz2), V(cx2 - w / 2 - 0.35, vy + h + 2.05, cz2), 2.5, 1.5), rM);
    b.add(quad(V(cx2 + w / 2 + 0.35, vy + h - 0.15, cz2 - d / 2 - 0.35), V(cx2 - w / 2 - 0.35, vy + h - 0.15, cz2 - d / 2 - 0.35), V(cx2 - w / 2 - 0.35, vy + h + 2.05, cz2), V(cx2 + w / 2 + 0.35, vy + h + 2.05, cz2), 2.5, 1.5), rM);
    b.add(boxGeo(V(cx2 + w * 0.22, vy + h + 0.5, cz2 - 0.4), V(cx2 + w * 0.22 + 0.65, vy + h + 2.7, cz2 + 0.25), 1.5), stoneM);
  };
  addBgCottage(-11.8, -26.8, 6.0, 4.6, 3.4, "#f0dfc0", "#4a6c58", false);
  addBgCottage(-4.2, -28.0, 6.6, 4.8, 3.8, "#f5e9d4", "#8a483a", true);
  addBgCottage(4.2, -26.4, 6.2, 4.6, 3.5, "#ead5b2", "#3e657a", false);

  // Handcart, crates, barrels, stone bench & lanterns in Village Square
  const hcx = -8.8, hcz = -16.8, hYaw = 0.45;
  const hcM = M4(hcx, vy, hcz, hYaw);
  b.add(boxGeo(V(-0.55, 0.44, -0.78), V(0.55, 0.50, 0.78), 1.5, true), honeyCedarM, hcM);
  for (const sx of [-0.51, 0.51]) b.add(boxGeo(V(sx - 0.04, 0.50, -0.78), V(sx + 0.04, 0.78, 0.78), 1, true), oakM, hcM);
  addWheel(b, hcx - Math.cos(hYaw) * 0.62, vy + 0.46, hcz + Math.sin(hYaw) * 0.62, 0.44, hYaw + Math.PI / 2);
  addWheel(b, hcx + Math.cos(hYaw) * 0.62, vy + 0.46, hcz - Math.sin(hYaw) * 0.62, 0.44, hYaw + Math.PI / 2);
  addSacks(b, hcx, vy + 0.50, hcz, 0.78, hYaw);
  addSacks(b, -10.8, vy, -20.5, 0.95, 0.2);
  addBarrel(b, -6.4, vy, -20.6, 0.92);
  addBarrel(b, 1.4, vy, -21.2, 0.96, 0.8);
  addCrate(b, 2.2, vy, -21.1, 0.2, "apples");
  addFlowerBox(b, -3.5, vy, -20.2, 1.4);
  addFlowerBox(b, 1.2, vy, -19.8, 1.3);
  addLanternPost(b, root, lanternFlames, -2.55, vy, -19.4, 1);
  addLanternPost(b, root, lanternFlames, 6.25, vy, -19.1, -1);

  // =========================================================================
  // 5. ZONE D: MAN B'S SUNLIT COTTAGE (pos = [13.5, 2.80, -16.5])
  // =========================================================================
  // Footprint x: 9.8..17.4, z: -20.0..-13.0, floor y = 2.80 (honey-cedar planks L* >= 26!)
  const xW = 9.8, xE = 17.4, zN = -20.0, zS = -13.0;
  const cotPlasterM = lam("cotPlasterWarm", () => ({ color: "#f2e2c6", side: THREE.DoubleSide }));
  const cotExtM = lam("cotExtWarm", () => ({ map: facadeHD("manBCot", 7.6, 3.8, { wall: "#f2e2c6", shutter: "#4a7866", timber: true }), side: THREE.DoubleSide }));
  const shutterM = lam("sageShutter", () => ({ color: "#4d7c6a" }));

  // Foundation plinth, honey-cedar floor deck & wide West Veranda Porch (x: 8.5..9.8)
  b.add(boxGeo(V(xW - 0.14, vy - 0.08, zN - 0.14), V(xE + 0.14, vy + 0.06, zS + 0.14), 2, true), stoneM);
  b.add(boxGeo(V(xW, vy + 0.01, zN), V(xE, vy + 0.07, zS), 2, true), honeyCedarM);
  b.add(boxGeo(V(8.5, vy + 0.005, -18.3), V(xW, vy + 0.065, -14.7), 2, true), stoneM);
  b.add(boxGeo(V(8.15, vy + 0.0, -18.1), V(8.5, vy + 0.035, -14.9), 2, true), plinthM);

  // West Wall (x = 9.8) with WIDE OPEN ARCHWAY at [9.8, 2.80, -16.5] (w: 3.0m -> z:-18.0..-15.0, h: 3.2m -> y:2.86..6.06)
  b.add(boxGeo(V(xW - 0.09, vy + 0.06, zN), V(xW + 0.09, vy + 3.85, -18.0), 2, true), honeyCedarM);
  b.add(boxGeo(V(xW - 0.09, vy + 0.06, -15.0), V(xW + 0.09, vy + 3.85, zS), 2, true), honeyCedarM);
  b.add(boxGeo(V(xW - 0.09, vy + 3.26, -18.0), V(xW + 0.09, vy + 3.85, -15.0), 2, true), honeyCedarM);
  // Archway timber jambs & heavy lintel beam
  b.add(boxGeo(V(xW - 0.14, vy + 0.06, -18.14), V(xW + 0.14, vy + 3.36, -18.0), 1), oakM);
  b.add(boxGeo(V(xW - 0.14, vy + 0.06, -15.0), V(xW + 0.14, vy + 3.36, -14.86), 1), oakM);
  b.add(boxGeo(V(xW - 0.15, vy + 3.26, -18.18), V(xW + 0.15, vy + 3.44, -14.82), 1, true), oakM);
  // Exterior West plaster cladding around archway (so exterior reads crisp half-timber!)
  b.add(quad(V(xW - 0.10, vy + 0.06, -15.0), V(xW - 0.10, vy + 0.06, zS), V(xW - 0.10, vy + 3.85, zS), V(xW - 0.10, vy + 3.85, -15.0)), cotPlasterM);
  b.add(quad(V(xW - 0.10, vy + 0.06, zN), V(xW - 0.10, vy + 0.06, -18.0), V(xW - 0.10, vy + 3.85, -18.0), V(xW - 0.10, vy + 3.85, zN)), cotPlasterM);
  b.add(quad(V(xW - 0.10, vy + 3.26, -18.0), V(xW - 0.10, vy + 3.26, -15.0), V(xW - 0.10, vy + 3.85, -15.0), V(xW - 0.10, vy + 3.85, -18.0)), cotPlasterM);

  // South Wall (z = -13.0) with LARGE OPEN SOUTH WINDOW at [12.5, 4.35, -13.0] (w: 2.6m -> x:11.2..13.8, h: 1.9m -> y:3.40..5.30)
  b.add(boxGeo(V(xW, vy + 0.06, zS - 0.09), V(11.2, vy + 3.85, zS + 0.09), 2, true), honeyCedarM);
  b.add(boxGeo(V(13.8, vy + 0.06, zS - 0.09), V(xE, vy + 3.85, zS + 0.09), 2, true), honeyCedarM);
  b.add(boxGeo(V(11.2, vy + 0.06, zS - 0.09), V(13.8, 3.40, zS + 0.09), 2, true), honeyCedarM);
  b.add(boxGeo(V(11.2, 5.30, zS - 0.09), V(13.8, vy + 3.85, zS + 0.09), 2, true), honeyCedarM);
  // Exterior South plaster overlay & open window sill/lintel/shutters/flowerbox
  b.add(quad(V(xW, vy + 0.06, zS + 0.10), V(11.2, vy + 0.06, zS + 0.10), V(11.2, vy + 3.85, zS + 0.10), V(xW, vy + 3.85, zS + 0.10)), cotPlasterM);
  b.add(quad(V(13.8, vy + 0.06, zS + 0.10), V(xE, vy + 0.06, zS + 0.10), V(xE, vy + 3.85, zS + 0.10), V(13.8, vy + 3.85, zS + 0.10)), cotPlasterM);
  b.add(quad(V(11.2, vy + 0.06, zS + 0.10), V(13.8, vy + 0.06, zS + 0.10), V(13.8, 3.40, zS + 0.10), V(11.2, 3.40, zS + 0.10)), cotPlasterM);
  b.add(quad(V(11.2, 5.30, zS + 0.10), V(13.8, 5.30, zS + 0.10), V(13.8, vy + 3.85, zS + 0.10), V(11.2, vy + 3.85, zS + 0.10)), cotPlasterM);
  b.add(boxGeo(V(11.12, 3.34, zS - 0.16), V(13.88, 3.44, zS + 0.18), 1, true), oakM);
  b.add(boxGeo(V(11.12, 5.26, zS - 0.14), V(13.88, 5.38, zS + 0.16), 1, true), oakM);
  for (const wx of [11.16, 13.84]) b.add(boxGeo(V(wx - 0.06, 3.40, zS - 0.12), V(wx + 0.06, 5.30, zS + 0.14), 1), oakM);
  b.add(boxGeo(V(0, 0, -0.04), V(0.62, 1.82, 0.04), 0), shutterM, M4(11.12, 3.42, zS + 0.14, 2.55));
  b.add(boxGeo(V(-0.62, 0, -0.04), V(0, 1.82, 0.04), 0), shutterM, M4(13.88, 3.42, zS + 0.14, -2.55));
  addFlowerBox(b, 12.5, 3.12, zS + 0.25, 2.2);

  // North Wall (z = -20.0) & East Wall (x = 17.4) with open East Garden Window (z:-17.4..-15.6, y:3.6..5.1)
  b.add(boxGeo(V(xW, vy + 0.06, zN - 0.09), V(xE, vy + 3.85, zN + 0.09), 2, true), honeyCedarM);
  b.add(quad(V(xE, vy + 0.06, zN - 0.10), V(xW, vy + 0.06, zN - 0.10), V(xW, vy + 3.85, zN - 0.10), V(xE, vy + 3.85, zN - 0.10)), cotExtM);
  b.add(boxGeo(V(xE - 0.09, vy + 0.06, zN), V(xE + 0.09, vy + 3.85, -17.4), 2, true), honeyCedarM);
  b.add(boxGeo(V(xE - 0.09, vy + 0.06, -15.6), V(xE + 0.09, vy + 3.85, zS), 2, true), honeyCedarM);
  b.add(boxGeo(V(xE - 0.09, vy + 0.06, -17.4), V(xE + 0.09, 3.60, -15.6), 2, true), honeyCedarM);
  b.add(boxGeo(V(xE - 0.09, 5.10, -17.4), V(xE + 0.09, vy + 3.85, -15.6), 2, true), honeyCedarM);
  b.add(boxGeo(V(xE - 0.14, 3.54, -17.46), V(xE + 0.14, 3.64, -15.54), 1, true), oakM);
  b.add(boxGeo(V(xE - 0.14, 5.06, -17.46), V(xE + 0.14, 5.16, -15.54), 1, true), oakM);

  // West & East Gables (y = 6.65..8.55) + Interior Honey-Cedar Rafters
  const yEave = vy + 3.85, yRidge = vy + 5.75, zMid = (zN + zS) / 2;
  b.add(tri(V(xW, yEave, zS), V(xW, yEave, zN), V(xW, yRidge, zMid)), cotPlasterM);
  b.add(tri(V(xE, yEave, zN), V(xE, yEave, zS), V(xE, yRidge, zMid)), cotPlasterM);
  for (const rx of [10.0, 12.4, 14.8, 17.2]) {
    b.add(boxGeo(V(rx - 0.07, yEave - 0.14, zN), V(rx + 0.07, yEave, zS), 1, true), oakM);
    for (const side of [-1, 1]) {
      const p0 = V(rx, yEave, zMid + side * 3.5), p1 = V(rx, yRidge, zMid);
      const { m } = segMat4(p0, p1);
      b.add(new THREE.BoxGeometry(0.11, 1.0, 0.11), oakM, m);
    }
  }
  b.add(boxGeo(V(xW - 0.45, yRidge - 0.10, zMid - 0.09), V(xE + 0.45, yRidge + 0.10, zMid + 0.09), 1, true), oakM);

  // Pitched Terracotta Roof with Skylight Opening (x: 11.4..14.8, z: -16.2..-14.0)
  const cotRoofY = (z: number) => yRidge - (Math.abs(z - zMid) / 3.95) * (yRidge - (yEave - 0.24));
  const addCotSlope = (x0: number, x1: number, zLo: number, zHi: number) => {
    const yLo = cotRoofY(zLo), yHi = cotRoofY(zHi);
    const u = (x1 - x0) / 3.2, v = Math.hypot(zHi - zLo, yHi - yLo) / 3.2;
    if (zLo > zMid) {
      b.add(quad(V(x0, yLo, zLo), V(x1, yLo, zLo), V(x1, yHi, zHi), V(x0, yHi, zHi), u, v), roofTerracottaM);
    } else {
      b.add(quad(V(x1, yLo, zLo), V(x0, yLo, zLo), V(x0, yHi, zHi), V(x1, yHi, zHi), u, v), roofTerracottaM);
    }
  };
  addCotSlope(xW - 0.45, xE + 0.45, zN - 0.45, zMid); // North full slope
  addCotSlope(xW - 0.45, 11.4, zS + 0.45, zMid);     // South west wing
  addCotSlope(14.8, xE + 0.45, zS + 0.45, zMid);     // South east wing
  addCotSlope(11.4, 14.8, zS + 0.45, -14.0);         // South eave strip below skylight
  addCotSlope(11.4, 14.8, -16.2, zMid);              // South ridge strip above skylight
  // Skylight curb + open sunbeam louvers
  for (const lx of [11.4, 13.1, 14.8]) {
    const { m } = segMat4(V(lx, cotRoofY(-14.0) + 0.03, -14.0), V(lx, cotRoofY(-16.2) + 0.03, -16.2));
    b.add(new THREE.BoxGeometry(0.08, 1.0, 0.08), oakM, m);
  }
  b.add(boxGeo(V(11.36, cotRoofY(-14.0) - 0.03, -14.04), V(14.84, cotRoofY(-14.0) + 0.08, -13.94), 1), oakM);
  b.add(boxGeo(V(11.36, cotRoofY(-16.2) - 0.03, -16.24), V(14.84, cotRoofY(-16.2) + 0.08, -16.14), 1), oakM);

  // Soft Golden Volumetric Sunbeams (NOINK additive shafts through skylight & window)
  const sunbeamTex = ctex("cottageSunbeam", 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(255,228,145,0.28)");
    gr.addColorStop(0.65, "rgba(255,216,130,0.14)");
    gr.addColorStop(1, "rgba(255,216,130,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
  const sunbeamM = new THREE.MeshBasicMaterial({
    map: sunbeamTex,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [bx2, bz2] of [[12.2, -14.4], [14.0, -15.8]] as const) {
    const beamMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 4.2), sunbeamM);
    beamMesh.position.set(bx2, vy + 2.35, bz2);
    beamMesh.rotation.set(0.38, -0.35, 0.18);
    beamMesh.layers.set(NOINK);
    root.add(beamMesh);
  }

  // ---- Cozy Wooden Quilt Bed at [14.2, 2.80, -16.5] ----
  const bedX = 14.2, bedZ = -16.5;
  b.add(boxGeo(V(bedX - 0.92, vy + 0.07, bedZ - 0.72), V(bedX + 1.05, vy + 0.44, bedZ + 0.72), 1.5, true), honeyCedarM);
  b.add(boxGeo(V(bedX + 0.95, vy + 0.44, bedZ - 0.74), V(bedX + 1.09, vy + 1.24, bedZ + 0.74), 1.2, true), oakM); // headboard
  b.add(boxGeo(V(bedX - 0.96, vy + 0.44, bedZ - 0.74), V(bedX - 0.86, vy + 0.78, bedZ + 0.74), 1.2, true), oakM); // footboard
  // Cream mattress & pillow
  const linenM = lam("whiteLinen", () => ({ color: "#f6efe2" }));
  b.add(boxGeo(V(bedX - 0.84, vy + 0.44, bedZ - 0.64), V(bedX + 0.94, vy + 0.62, bedZ + 0.64), 0, true), linenM);
  b.add(new THREE.SphereGeometry(0.28, 12, 10), linenM, M4(bedX + 0.68, vy + 0.66, bedZ - 0.24, 0, 0.85, 0.42, 1.15));
  b.add(new THREE.SphereGeometry(0.28, 12, 10), linenM, M4(bedX + 0.68, vy + 0.66, bedZ + 0.24, 0, 0.85, 0.42, 1.15));
  // Patchwork Quilt Blanket
  const quiltM = lam("quiltMat", () => ({ map: rep(quiltHD(), 1.2, 1.0) }));
  b.add(boxGeo(V(bedX - 0.86, vy + 0.46, bedZ - 0.67), V(bedX + 0.44, vy + 0.66, bedZ + 0.67), 1.4, true), quiltM);

  // ---- Bedside Table & Lamp at [15.65, 2.80, -14.90] ----
  b.add(boxGeo(V(15.32, vy + 0.07, -15.22), V(15.98, vy + 0.66, -14.58), 1.2, true), honeyCedarM);
  b.add(boxGeo(V(15.28, vy + 0.64, -15.26), V(16.02, vy + 0.70, -14.54), 1.2, true), oakM);
  b.add(new THREE.CylinderGeometry(0.08, 0.09, 0.14, 10), lam("mugCeramic", () => ({ color: "#e8dfd0" })), M4(15.52, vy + 0.77, -14.82));
  addBrassLantern(b, root, lanternFlames, 15.78, vy + 0.88, -14.98, null);

  // ---- Passive Brass Coin Chest, Delivery Chute, 14 Stacks & 12 Falling Coins at [14.10, 2.80, -14.40] ----
  const chX = 14.10, chZ = -14.40;
  const velvetM = lam("chestLining", () => ({ color: "#9c4738", side: THREE.DoubleSide }));
  b.add(boxGeo(V(chX - 0.56, vy + 0.07, chZ - 0.36), V(chX + 0.56, vy + 0.14, chZ + 0.36), 1, true), oakM);
  b.add(boxGeo(V(chX - 0.56, vy + 0.14, chZ - 0.36), V(chX + 0.56, vy + 0.48, chZ - 0.29), 1, true), oakM);
  b.add(boxGeo(V(chX - 0.56, vy + 0.14, chZ + 0.29), V(chX + 0.56, vy + 0.48, chZ + 0.36), 1, true), oakM);
  b.add(boxGeo(V(chX - 0.56, vy + 0.14, chZ - 0.29), V(chX - 0.49, vy + 0.48, chZ + 0.29), 1, true), oakM);
  b.add(boxGeo(V(chX + 0.49, vy + 0.14, chZ - 0.29), V(chX + 0.56, vy + 0.48, chZ + 0.29), 1, true), oakM);
  b.add(boxGeo(V(chX - 0.48, vy + 0.15, chZ - 0.28), V(chX + 0.48, vy + 0.38, chZ + 0.28), 0, true), velvetM);
  for (const bx2 of [chX - 0.45, chX + 0.45]) b.add(boxGeo(V(bx2 - 0.035, vy + 0.07, chZ - 0.37), V(bx2 + 0.035, vy + 0.49, chZ + 0.37), 0, true), brassM);
  // Open hinged chest lid tilted back
  const lidM = new THREE.Matrix4().compose(V(chX, vy + 0.48, chZ - 0.36), new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), 1.85), V(1, 1, 1));
  b.add(boxGeo(V(-0.56, 0, 0), V(0.56, 0.14, 0.72), 1, true), oakM, lidM);
  for (const bx2 of [-0.45, 0.45]) b.add(boxGeo(V(bx2 - 0.035, -0.01, -0.01), V(bx2 + 0.035, 0.15, 0.73), 0, true), brassM, lidM);

  // Brass Coin Delivery Chute curving from south wall into beside-bed chest
  const chuteCurve = new THREE.CatmullRomCurve3([
    V(12.20, vy + 1.85, -13.05),
    V(13.15, vy + 1.46, -13.85),
    V(13.78, vy + 1.02, chZ),
  ]);
  b.add(new THREE.TubeGeometry(chuteCurve, 16, 0.085, 10, false), copperM);
  b.add(new THREE.CylinderGeometry(0.115, 0.095, 0.14, 12).rotateZ(Math.PI / 4), brassM, M4(13.78, vy + 1.02, chZ));

  // 14 passiveCoins stacks inside chest
  const passiveCoins: THREE.Mesh[] = [];
  const passiveSlots: [number, number, number, boolean][] = [
    [-0.33, 0.38, -0.14, false], [-0.11, 0.38, -0.14, true], [0.12, 0.38, -0.13, false], [0.34, 0.38, -0.12, true],
    [-0.28, 0.38, 0.12, true],  [0.0, 0.38, 0.14, false],  [0.26, 0.38, 0.12, false],
    [-0.30, 0.48, 0.0, false],  [-0.08, 0.49, 0.02, true], [0.16, 0.48, -0.02, false], [0.32, 0.48, 0.04, true],
    [-0.18, 0.58, -0.02, false], [0.06, 0.60, 0.01, false], [0.22, 0.56, 0.05, true],
  ];
  const pStackGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.12, 14);
  const pBarGeo = boxGeo(V(-0.10, -0.04, -0.06), V(0.10, 0.04, 0.06), 0.3, true);
  for (let i = 0; i < 14; i++) {
    const [dx, dy, dz, isBar] = passiveSlots[i];
    const m = new THREE.Mesh(isBar ? pBarGeo : pStackGeo, goldMat);
    m.position.set(chX + dx, vy + dy, chZ + dz);
    m.rotation.y = i * 0.45;
    if (isBar) m.rotation.z = i % 2 ? 0.10 : -0.12;
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
    passiveCoins.push(m);
  }

  // 12 fallingCoins gleaming spinning gold discs along chute drop arc
  const fallingCoins: THREE.Mesh[] = [];
  const coinDiscGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.018, 14);
  for (let i = 0; i < 12; i++) {
    const u = i / 11;
    const coin = new THREE.Mesh(coinDiscGeo, goldMat);
    coin.position.set(13.78 + u * 0.34, vy + 0.96 - u * 0.42, chZ + Math.sin(i * 1.4) * 0.05);
    coin.rotation.set(i * 0.5, i * 0.8, i * 0.3);
    coin.castShadow = true;
    root.add(coin);
    fallingCoins.push(coin);
  }

  // Cottage interior props (wooden chair, woven rug, barrel, shelf) + archway lantern + warm PointLights
  const rugM = lam("cottageRug", () => ({ color: "#c9624c" }));
  b.add(boxGeo(V(12.2, vy + 0.07, -17.8), V(13.8, vy + 0.085, -15.6), 0, true), rugM);
  addBarrel(b, 16.5, vy + 0.07, -13.8, 0.9, 0.3);
  addSacks(b, 16.3, vy + 0.07, -18.8, 0.85, -0.4);
  addLanternPost(b, root, lanternFlames, 9.45, vy, -14.7, -1);

  const cGlow1 = new THREE.PointLight("#ffd085", 2.6, 11.5, 1.2);
  cGlow1.position.set(13.8, vy + 2.1, -16.2);
  const cGlow2 = new THREE.PointLight("#ffca76", 2.2, 10.5, 1.2);
  cGlow2.position.set(12.0, vy + 1.65, -14.2);
  root.add(cGlow1, cGlow2);
  cottageGlows.push(cGlow1, cGlow2);

  // =========================================================================
  // 6. FOREGROUND FRAMING TREES, ORCHARD OUTSIDE WINDOW & 360-DEG HILLS
  // =========================================================================
  // Lush trees framing sides & behind cottage east window (zero path blockers!)
  addVeg(b, "round", -11.5, groundAt(-11.5, 11.5), 11.5, 5.2, 101, 0);
  addVeg(b, "tall", -10.8, groundAt(-10.8, 1.5), 1.5, 5.6, 202, 0);
  addVeg(b, "fat", -11.2, groundAt(-11.2, -7.5), -7.5, 5.0, 303, 0);
  addVeg(b, "apple", 10.2, groundAt(10.2, 11.0), 11.0, 4.8, 404, 0);
  addVeg(b, "tall", 9.6, groundAt(9.6, 2.5), 2.5, 5.8, 505, 0);
  addVeg(b, "round", 10.4, groundAt(10.4, -5.5), -5.5, 5.1, 606, 0);
  // Orchard trees directly outside Man B's East window & North cottage yard
  addVeg(b, "apple", 19.8, vy, -16.2, 4.6, 707, 0);
  addVeg(b, "round", 20.4, vy, -13.5, 5.0, 808, 0);
  addVeg(b, "tall", 18.6, vy, -21.2, 5.6, 909, 0);
  addVeg(b, "bush", 18.2, vy, -14.0, 1.4, 1010, 0);
  addVeg(b, "bush", -13.8, vy, -14.2, 1.35, 1111, 0);
  addVeg(b, "bush", 8.2, groundAt(8.2, -9.8), -9.8, 1.3, 1212, 0);

  // 360-degree rolling pastel hills & distant cedar/cypress/round clusters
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
    b.add(hillGeo, hillMats[i % hillMats.length], M4(x, terrainHeight(x, z) - 4, z, i * 0.4, sx, sy, sz));
  });

  // Distant valley cottages on hillside horizon
  const distWall = lam("distWall", () => ({ color: "#efe0c4" }));
  const distRoof = lam("distRoof", () => ({ color: "#c46a52", side: THREE.DoubleSide }));
  for (const [fx, fz, fyaw] of [[-58, -48, 0.4], [64, -44, -0.5], [-66, 52, 0.8], [58, 66, -0.7]] as const) {
    const fy = terrainHeight(fx, fz);
    const fm = M4(fx, fy, fz, fyaw);
    b.add(boxGeo(V(-3.4, 0, -2.4), V(3.4, 3.1, 2.4), 0), distWall, fm);
    b.add(quad(V(-3.7, 3.0, 2.7), V(3.7, 3.0, 2.7), V(3.7, 5.2, 0), V(-3.7, 5.2, 0)), distRoof, fm);
    b.add(quad(V(3.7, 3.0, -2.7), V(-3.7, 3.0, -2.7), V(-3.7, 5.2, 0), V(3.7, 5.2, 0)), distRoof, fm);
  }

  // 120+ perimeter cedar/cypress/round/apple treeline surrounding 360 deg
  const treeKinds: VegKind[] = ["round", "fat", "tall", "cone", "apple"];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2 + r() * 0.14;
    const dist = i < 46 ? 27 + r() * 24 : 52 + r() * 140;
    const tx2 = Math.cos(a) * dist, tz2 = Math.sin(a) * dist;
    // Keep spring pool & south camera vista unobstructed near centerline
    if (Math.abs(tx2) < 12 && tz2 > 16 && tz2 < 46) continue;
    const ty2 = terrainHeight(tx2, tz2);
    const h = 4.6 + r() * 4.4 + (dist > 80 ? 3.2 : 0);
    addVeg(b, pick(treeKinds), tx2, ty2, tz2, h, i * 173 + tx2, dist > 95 ? 2 : dist > 48 ? 1 : 0);
    if (i % 3 === 0 && dist < 85) {
      addVeg(b, "bush", tx2 + (r() - 0.5) * 4, ty2, tz2 + (r() - 0.5) * 4, 1.3 + r() * 0.6, i * 97);
    }
  }

  b.build(root);

  return {
    root,
    refs: {
      pipeSegments,
      trestles,
      valveWheel,
      burstJoint,
      repairCollar,
      burstJets,
      pipeWaterStream,
      cisternWater,
      cisternSpoutStream,
      bucketCoins,
      passiveCoins,
      fallingCoins,
      cottageGlows,
      lanternFlames,
      springWater,
    },
  };
};
