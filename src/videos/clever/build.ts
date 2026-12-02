// Unified cut-free 3D world & procedural set architecture for `clever` ("The Barren Field & The Roadside Inn").
// Imports the shared Realism Engine (`../../../src/shared/kit`) for 3D relief architecture, beveled wood/flagstone,
// forked multi-branch trees, riveted stenciled crates, books, and clutter — wrapped cleanly with twoTone cel shading.
import * as THREE from "three";
import {
  KitBatch,
  KitMatCache,
  createKitMats,
  kitBox,
  kitQuad,
  addWindow3D,
  addDoor3D,
  addDetailedHouse,
  addRoomInteriorTrim,
  addDetailedBed,
  addForkedTree,
  addRivetedCrate,
  addBookProp,
  addDeskClutter,
  beveledPlanksHD,
  flagstoneHD,
  windowGlassHD,
  stencilSignTex,
  quiltedWallTex,
} from "../../../src/shared/kit";
import {
  rng,
  ctex,
  rep,
  dryEarthHD,
  dryGrassHD,
  dustyTrailHD,
  mossStoneHD,
  stoneHD,
  roofHD,
  quiltHD,
  sackTex,
  barrelTex,
  awningTex,
} from "./paint";
import { twoTone } from "./shade";
import { NOINK } from "./ink";

export type Kit = Record<string, THREE.Object3D>;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Shared flat central terrace ground elevation (`CONTRACT.md` §2). */
export const groundAt = (_x: number, _z: number): number => 0;

export type CleverRefs = {
  heroFurniture: THREE.Group;
  saleSign: THREE.Group;
  highwaySlab: THREE.Group;
  innGroup: THREE.Group;
  innSign: THREE.Group;
  carts: THREE.Group[];
  cartWheels: THREE.Group[][];
  lanternFlames: THREE.Mesh[];
  innGlows: THREE.PointLight[];
};

// ---------------- Local Two-Tone Material Cache (L* >= 18 floor) ----------------
const mats = new Map<string, THREE.Material>();

const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters) => {
  let m = mats.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    mats.set(key, m);
  }
  return m;
};

const lamPhong = (key: string, make: () => THREE.MeshPhongMaterialParameters, liftK = 0.22) => {
  let m = mats.get(key) as THREE.MeshPhongMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial(make()), liftK);
    mats.set(key, m);
  }
  return m;
};

// ---------------- Geometry & Matrix Helpers ----------------
const M4 = (px: number, py: number, pz: number, yaw = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(px, py, pz), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));

/** Segment transform — ALWAYS pass height `1.0` to BoxGeometry/CylinderGeometry to prevent double-scaling! */
const segMat4 = (a: THREE.Vector3, b: THREE.Vector3) => {
  const dir = b.clone().sub(a);
  const len = dir.length() || 1e-4;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return { m: new THREE.Matrix4().compose(mid, q, V(1, len, 1)), len };
};

const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, uv0 = [0, 0], uv1 = [1, 0], uv2 = [0.5, 1]) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c].flatMap((v) => [v.x, v.y, v.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([...uv0, ...uv1, ...uv2], 2));
  return g;
};

// ---------------- Distant Perimeter Tree Helper (Dist > 34m) ----------------
type FarVegKind = "round" | "fat" | "tall" | "cone" | "bush";
const FAR_LEAF = ["#6ba14d", "#5f9446", "#78ac59", "#699a51", "#538443"];

const farLeafMat = (i: number) =>
  lam("farLeaf_" + (i % FAR_LEAF.length), () => ({ color: FAR_LEAF[i % FAR_LEAF.length] }));

function addFarVeg(b: KitBatch, k: FarVegKind, x: number, y: number, z: number, h: number, seed: number) {
  const r = rng(Math.abs(Math.floor(seed)) % 200000 + 13);
  const U = (a: number, c: number) => a + (c - a) * r();
  const leaf = farLeafMat(k === "cone" ? 4 : Math.floor(r() * 4));
  const bark = lam("farBark", () => ({ color: "#8c5b3b" }));
  const puff = new THREE.SphereGeometry(1, 10, 7);
  const trunk = new THREE.CylinderGeometry(0.6, 1, 1, 7).translate(0, 0.5, 0);

  const put = (px: number, py: number, pz: number, rad: number, sy = 0.9) =>
    b.add(puff, leaf, M4(x + px, y + py, z + pz, r() * 6.28, rad, rad * sy, rad));

  if (k === "bush") {
    put(0, 0.42 * h, 0, 0.48 * h);
    put(0.32 * h, 0.28 * h, 0.14 * h, 0.34 * h);
    put(-0.3 * h, 0.28 * h, -0.14 * h, 0.34 * h);
    return;
  }

  b.add(trunk, bark, M4(x, y - 0.12, z, r() * 6.28, 0.05 * h, 0.45 * h, 0.05 * h));
  if (k === "cone") {
    put(0, 0.34 * h, 0, 0.25 * h, 0.65);
    put(0, 0.56 * h, 0, 0.19 * h, 0.72);
    put(0, 0.76 * h, 0, 0.12 * h, 0.85);
  } else {
    const cy = 0.62 * h;
    put(0, cy, 0, 0.27 * h);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + U(-0.3, 0.3);
      put(Math.cos(a) * 0.19 * h, cy - 0.04 * h, Math.sin(a) * 0.19 * h, 0.19 * h);
    }
    put(0, cy + 0.16 * h, 0, 0.18 * h);
  }
}

// ---------------- Shared Set Prop Helpers ----------------
function addBarrel(b: KitBatch, x: number, y: number, z: number, scale = 1, yaw = 0) {
  const m = lam("cleverBarrelM", () => ({ map: barrelTex() }));
  const capM = lam("cleverOakWood", () => ({ color: "#ab7446" }));
  b.add(new THREE.CylinderGeometry(0.32, 0.29, 0.74, 14).translate(0, 0.37, 0), m, M4(x, y, z, yaw, scale, scale, scale));
  b.add(new THREE.CylinderGeometry(0.33, 0.33, 0.05, 14).translate(0, 0.73, 0), capM, M4(x, y, z, yaw, scale, scale, scale));
}

function addSacks(b: KitBatch, x: number, y: number, z: number, scale = 1, yaw = 0) {
  const m = lam("cleverSackM", () => ({ map: sackTex() }));
  const tieM = lam("cleverRopeM", () => ({ color: "#b68f58" }));
  const base = M4(x, y, z, yaw, scale, scale, scale);
  const put = (dx: number, dy: number, dz: number, sx: number, sy: number, sz: number, ry = 0) => {
    b.add(new THREE.SphereGeometry(0.26, 12, 10), m, base.clone().multiply(M4(dx, dy, dz, ry, sx, sy, sz)));
    b.add(new THREE.CylinderGeometry(0.08, 0.11, 0.07, 8), tieM, base.clone().multiply(M4(dx, dy + 0.22 * sy, dz, ry)));
  };
  put(0, 0.19, 0, 1.22, 0.75, 0.92, 0.1);
  put(0.28, 0.16, 0.12, 1.05, 0.68, 0.88, -0.4);
  put(-0.08, 0.42, 0.04, 0.95, 0.65, 0.82, 0.5);
}

function addFlowerBox(b: KitBatch, x: number, y: number, z: number, w = 1.2, yaw = 0) {
  const boxM = lam("cleverDarkWood", () => ({ color: "#754b2f" }));
  const leafM = lam("cleverFlowerLeaf", () => ({ color: "#5f9648" }));
  const fCols = [
    lam("flPink", () => ({ color: "#e88b98" })),
    lam("flGold", () => ({ color: "#f0c858" })),
    lam("flCream", () => ({ color: "#f7f1de" })),
  ];
  const M = M4(x, y, z, yaw);
  b.add(kitBox(V(-w / 2, 0, -0.14), V(w / 2, 0.22, 0.14), 1, true), boxM, M);
  const sp = new THREE.SphereGeometry(0.11, 8, 6);
  const fl = new THREE.SphereGeometry(0.055, 7, 6);
  const n = Math.max(3, Math.round(w / 0.28));
  for (let i = 0; i < n; i++) {
    const px = -w * 0.36 + (i / Math.max(1, n - 1)) * w * 0.72;
    b.add(sp, leafM, M.clone().multiply(M4(px, 0.25, 0, 0, 1.2, 0.75, 1.0)));
    b.add(fl, fCols[i % fCols.length], M.clone().multiply(M4(px + 0.04, 0.33, 0.03)));
  }
}

function addBrassLantern(
  b: KitBatch,
  parent: THREE.Object3D,
  lanternFlames: THREE.Mesh[],
  x: number,
  y: number,
  z: number,
  hangTopY: number | null,
) {
  const brass = lamPhong("cleverBrass", () => ({ color: "#dfa946", specular: "#fff3bd", shininess: 70 }));
  const iron = lam("cleverIron", () => ({ color: "#433e48" })); // L* >= 25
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
  b: KitBatch,
  parent: THREE.Object3D,
  lanternFlames: THREE.Mesh[],
  x: number,
  y: number,
  z: number,
  armDirX = -1,
) {
  const timber = lam("cleverDarkTimber", () => ({ color: "#6d462d" }));
  const stoneM = lam("cleverPostStone", () => ({ map: stoneHD("stoneHD") }));
  b.add(kitBox(V(x - 0.07, y, z - 0.07), V(x + 0.07, y + 2.35, z + 0.07), 1), timber);
  b.add(kitBox(V(x - 0.11, y, z - 0.11), V(x + 0.11, y + 0.24, z + 0.11), 0), stoneM);
  const ax = x + armDirX * 0.36;
  b.add(kitBox(V(Math.min(x, ax) - 0.04, y + 2.24, z - 0.04), V(Math.max(x, ax) + 0.04, y + 2.34, z + 0.04), 1), timber);
  addBrassLantern(b, parent, lanternFlames, ax, y + 1.98, z, y + 2.24);
}

function addMarketStall(
  b: KitBatch,
  mc: KitMatCache,
  parent: THREE.Object3D,
  lanternFlames: THREE.Mesh[],
  sx: number,
  sz: number,
  stripe: string,
  crateLabel: string,
  crateSubline: string,
) {
  const timberM = lam("cleverDarkTimber", () => ({ color: "#6d462d" }));
  const oakM = lam("cleverOakWood", () => ({ color: "#ab7446" }));
  const counterTopM = lam("cleverCounterTop", () => ({
    map: beveledPlanksHD("stallTop", { baseHex: "#d69860", rows: 6, cols: 2 }),
  }));
  const awnM = lam("cleverAwn_" + stripe, () => ({ map: awningTex(stripe), side: THREE.DoubleSide }));

  for (const [dx, dz, h] of [[-1.55, -0.85, 2.75], [1.55, -0.85, 2.75], [-1.55, 0.85, 2.32], [1.55, 0.85, 2.32]] as const) {
    b.add(kitBox(V(sx + dx - 0.065, 0, sz + dz - 0.065), V(sx + dx + 0.065, h, sz + dz + 0.065), 1), timberM);
  }
  b.add(kitBox(V(sx - 1.52, 0, sz - 0.55), V(sx + 1.52, 0.86, sz + 0.25), 1.5, true), oakM);
  b.add(kitBox(V(sx - 1.58, 0.84, sz - 0.62), V(sx + 1.58, 0.90, sz + 0.32), 1.5, true), counterTopM);
  // Sloped striped canopy tilted toward road (+Z)
  b.add(kitQuad(V(sx - 1.75, 2.30, sz + 1.05), V(sx + 1.75, 2.30, sz + 1.05), V(sx + 1.75, 2.84, sz - 0.98), V(sx - 1.75, 2.84, sz - 0.98), 2.5, 1), awnM);
  b.add(kitQuad(V(sx - 1.75, 2.08, sz + 1.05), V(sx + 1.75, 2.08, sz + 1.05), V(sx + 1.75, 2.30, sz + 1.05), V(sx - 1.75, 2.30, sz + 1.05), 2.5, 0.25), awnM);

  // Market apples & bread + stenciled riveted crate on counter/beside stall
  const redApple = lam("cleverAppleRed", () => ({ color: "#cf5342" }));
  const goldApple = lam("cleverAppleGold", () => ({ color: "#d6b848" }));
  const crust = lam("cleverBread", () => ({ color: "#d69448" }));
  const sp = new THREE.SphereGeometry(0.065, 8, 6);
  b.add(kitBox(V(sx - 1.25, 0.90, sz - 0.35), V(sx - 0.55, 1.14, sz + 0.18), 0.9, true), oakM);
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -1; iz <= 1; iz++) {
      b.add(sp, (ix + iz) % 3 === 0 ? goldApple : redApple, M4(sx - 0.90 + ix * 0.11, 1.15 + ((ix + iz) & 1) * 0.03, sz - 0.08 + iz * 0.11));
    }
  }
  const loaf = new THREE.SphereGeometry(0.10, 9, 7);
  for (const [lx, lz, ry] of [[0.55, -0.12, 0.2], [0.85, -0.08, -0.35], [0.70, 0.08, 0.45]] as const) {
    b.add(loaf, crust, M4(sx + lx, 0.96, sz + lz, ry, 1.45, 0.72, 0.92));
  }
  addRivetedCrate(b, mc, [sx + 2.15, 0, sz + 0.35], { size: 0.78, yaw: -0.25, label: crateLabel, subline: crateSubline });
  addBarrel(b, sx - 2.10, 0, sz + 0.30, 0.95, 0.3);
  addBrassLantern(b, parent, lanternFlames, sx + 1.25, 2.10, sz + 0.78, 2.30);
}

function addBoulderCluster(b: KitBatch, x: number, z: number, scale: number, seed: number) {
  const r = rng(seed);
  const rockM = lam("cleverMossRock", () => ({ map: mossStoneHD() }));
  const mossCapM = lam("cleverMossCap", () => ({ color: "#799652" }));
  const g1 = new THREE.DodecahedronGeometry(1, 1);
  const g2 = new THREE.DodecahedronGeometry(1, 0);

  // Main faceted boulder seated solidly on y = 0
  b.add(g1, rockM, M4(x, 0.36 * scale, z, r() * 6.28, 0.95 * scale, 0.68 * scale, 0.82 * scale));
  // Moss tuft cap hugging top ridge
  b.add(new THREE.SphereGeometry(0.32 * scale, 8, 6), mossCapM, M4(x + 0.12 * scale, 0.66 * scale, z - 0.08 * scale, r(), 1.35, 0.45, 1.1));
  // 2-3 smaller companion stones
  for (let i = 0; i < 3; i++) {
    const a = r() * Math.PI * 2;
    const dist = (0.75 + r() * 0.55) * scale;
    const sr = (0.24 + r() * 0.24) * scale;
    b.add(g2, rockM, M4(x + Math.cos(a) * dist, sr * 0.42, z + Math.sin(a) * dist, r() * 6.28, sr * 1.2, sr * 0.78, sr));
  }
}

function addDryShrubTuft(b: KitBatch, x: number, z: number, scale: number, seed: number) {
  const r = rng(seed);
  const dryLeafM = lam("cleverDryShrub", () => ({ color: "#a59b52" }));
  const twigM = lam("cleverDryTwig", () => ({ color: "#7b6149" }));
  const puff = new THREE.SphereGeometry(0.18, 8, 6);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + r() * 0.5;
    const d = (0.14 + r() * 0.12) * scale;
    b.add(puff, dryLeafM, M4(x + Math.cos(a) * d, 0.16 * scale, z + Math.sin(a) * d, r(), scale * 1.1, scale * 0.78, scale));
  }
  for (let i = 0; i < 3; i++) {
    const p0 = V(x, 0.04, z);
    const p1 = V(x + (r() - 0.5) * 0.5 * scale, 0.36 * scale + r() * 0.16, z + (r() - 0.5) * 0.5 * scale);
    b.add(new THREE.CylinderGeometry(0.012, 0.022, 1.0, 5), twigM, segMat4(p0, p1).m);
  }
}

function addWoodenTable(
  b: KitBatch,
  mc: KitMatCache,
  parent: THREE.Object3D,
  lanternFlames: THREE.Mesh[],
  pos: [number, number, number],
  opts: { w?: number; d?: number; yaw?: number; clutterSeed?: number; bookTitle?: string; mugCount?: number; candle?: boolean } = {},
) {
  const { w = 1.48, d = 0.88, yaw = 0, clutterSeed = 41, bookTitle = "MENU", mugCount = 2, candle = false } = opts;
  const hw = w * 0.5, hd = d * 0.5;
  const M = M4(pos[0], pos[1], pos[2], yaw);
  const topM = lam("tablePlankTop", () => ({
    map: beveledPlanksHD("tblTop", { baseHex: "#d89c60", rows: 5, cols: 2 }),
  }));
  const legM = lam("cleverDarkTimber", () => ({ color: "#6d462d" }));
  const mugM = lam("cleverCeramicMug", () => ({ color: "#f0e5cf" }));
  const brassM = lamPhong("cleverBrass", () => ({ color: "#dfa946", specular: "#fff3bd", shininess: 70 }));

  b.add(kitBox(V(-hw, 0.72, -hd), V(hw, 0.78, hd), 1.2, true), topM, M);
  b.add(kitBox(V(-hw + 0.08, 0.22, -hd + 0.08), V(hw - 0.08, 0.27, hd - 0.08), 1, true), legM, M);
  for (const sx of [-hw + 0.09, hw - 0.09]) {
    for (const sz of [-hd + 0.09, hd - 0.09]) {
      b.add(kitBox(V(sx - 0.045, 0, sz - 0.045), V(sx + 0.045, 0.72, sz + 0.045), 1, true), legM, M);
    }
  }

  const toLocal = (lx: number, ly: number, lz: number): [number, number, number] => {
    const p = V(lx, ly, lz).applyMatrix4(M);
    return [p.x, p.y, p.z];
  };

  addBookProp(b, mc, toLocal(hw * 0.34, 0.78, 0.08), { open: true, yaw: yaw + 0.18, title: bookTitle });
  addDeskClutter(b, mc, toLocal(-hw * 0.24, 0.78, -0.05), { radius: 0.32, seed: clutterSeed, withBottle: true });

  for (let i = 0; i < mugCount; i++) {
    const mx = -0.35 + i * 0.42;
    const mz = 0.22 - i * 0.14;
    const mm = M.clone().multiply(M4(mx, 0.78, mz));
    b.add(new THREE.CylinderGeometry(0.055, 0.048, 0.13, 10).translate(0, 0.065, 0), mugM, mm);
    b.add(new THREE.TorusGeometry(0.036, 0.011, 6, 10, Math.PI).rotateZ(-Math.PI / 2), mugM, mm.clone().multiply(M4(0.052, 0.065, 0)));
  }

  if (candle) {
    const cp = toLocal(-0.02, 0.78, -0.22);
    b.add(new THREE.CylinderGeometry(0.05, 0.065, 0.04, 10), brassM, M4(cp[0], cp[1] + 0.02, cp[2]));
    b.add(new THREE.CylinderGeometry(0.024, 0.026, 0.14, 8), mugM, M4(cp[0], cp[1] + 0.10, cp[2]));
    const fl = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 8, 6),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.0, 0.65), toneMapped: false }),
    );
    fl.scale.set(0.8, 1.4, 0.8);
    fl.position.set(cp[0], cp[1] + 0.19, cp[2]);
    fl.layers.set(NOINK);
    parent.add(fl);
    lanternFlames.push(fl);
  }
}

function addDiningChair(b: KitBatch, pos: [number, number, number], yaw = 0) {
  const M = M4(pos[0], pos[1], pos[2], yaw);
  const seatM = lam("chairPlank", () => ({
    map: beveledPlanksHD("chairWood", { baseHex: "#c9864e", rows: 4, cols: 2 }),
  }));
  const legM = lam("cleverDarkTimber", () => ({ color: "#6d462d" }));
  b.add(kitBox(V(-0.22, 0.42, -0.22), V(0.22, 0.47, 0.22), 0.6, true), seatM, M);
  for (const sx of [-0.18, 0.18]) {
    for (const sz of [-0.18, 0.18]) {
      b.add(kitBox(V(sx - 0.03, 0, sz - 0.03), V(sx + 0.03, 0.42, sz + 0.03), 0.5), legM, M);
    }
    b.add(kitBox(V(sx - 0.03, 0.47, -0.20), V(sx + 0.03, 0.96, -0.15), 0.5), legM, M);
  }
  b.add(kitBox(V(-0.20, 0.66, -0.20), V(0.20, 0.90, -0.15), 0.5, true), seatM, M);
}

// ---------------- Valley Terrain & Distant Hills ----------------
function terrainHeight(x: number, z: number): number {
  const dx = Math.max(0, Math.abs(x) - 27);
  const dz = Math.max(0, -24 - z, z - 25);
  const dOut = Math.hypot(dx, dz);
  if (dOut <= 0.001) return 0;
  const t = Math.min(1, dOut / 150);
  const wave = 0.55 * Math.sin(x * 0.032) * Math.cos(z * 0.03) + 0.35 * Math.sin((x + z) * 0.02);
  return t * t * 17.5 + t * (2.0 + wave * 1.5);
}

function buildTerrain(b: KitBatch) {
  const xs: number[] = [-480, -320, -210, -135, -80, -48, -32];
  for (let x = -27; x <= 27; x += 2.25) xs.push(x);
  xs.push(32, 48, 80, 135, 210, 320, 480);

  const zs: number[] = [-480, -320, -210, -135, -80, -48, -32];
  for (let z = -24; z <= 25; z += 2.0) zs.push(z);
  zs.push(32, 48, 80, 135, 210, 320, 480);

  const nx = xs.length;
  const nz = zs.length;
  const ys = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      ys[j * nx + i] = terrainHeight(xs[i], zs[j]);
    }
  }

  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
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
  const grassM = lam("cleverDryGrass", () => ({ map: dryGrassHD() }));
  b.add(g, grassM);
}

// =========================================================================
// MAIN WORLD BUILDER (`buildCleverWorld`)
// =========================================================================
export const buildCleverWorld = (_kit: Kit): { root: THREE.Group; refs: CleverRefs } => {
  const root = new THREE.Group();
  const b = new KitBatch();
  const mc = createKitMats(twoTone);
  const r = rng(2026);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length) % a.length];

  const lanternFlames: THREE.Mesh[] = [];
  const innGlows: THREE.PointLight[] = [];

  // Shared materials (L* >= 18 floor everywhere)
  const dryEarthM = lam("cleverDryEarth", () => ({ map: dryEarthHD() }));
  const dustyTrailM = lam("cleverDustyTrail", () => ({ map: dustyTrailHD() }));
  const stoneM = lam("cleverStone", () => ({ map: stoneHD("stoneHD") }));
  const plinthM = lam("cleverPlinth", () => ({ map: stoneHD("copeHD") }));
  const honeyCedarM = lam("cleverHoneyCedar", () => ({
    map: beveledPlanksHD("honeyFloor", { baseHex: "#d89860", seamHex: "#5c341c", rows: 8, cols: 4 }),
    side: THREE.DoubleSide,
  }));
  const oakM = lam("cleverOakWood", () => ({ color: "#ab7446" }));
  const timberM = lam("cleverDarkTimber", () => ({ color: "#6d462d" }));
  const ironM = lam("cleverIron", () => ({ color: "#433e48" }));
  const ropeM = lam("cleverRopeM", () => ({ color: "#b68f58" }));
  const roofTerracottaM = lam("cleverRoofTerra", () => ({
    map: roofHD("#c96b52"),
    side: THREE.DoubleSide,
  }));
  const flagstoneRoadM = lam("cleverFlagstoneRoad", () => ({
    map: flagstoneHD("kingsHighway", { baseHex: "#d4c8ba", mortarHex: "#7c6e64", rows: 6, cols: 6, repeat: [12, 1.4] }),
  }));
  const curbStoneM = lam("cleverCurbStone", () => ({
    map: flagstoneHD("highwayCurb", { baseHex: "#dcd2c6", mortarHex: "#82756b", rows: 4, cols: 4 }),
  }));

  // =========================================================================
  // 0. UNIFIED TERRAIN & DUSTY ROAD BED
  // =========================================================================
  buildTerrain(b);

  // Permanent dusty cart track along z = -5.5 (x: -36..+36) visible in Beats 1..4 before highwaySlab rolls in
  b.add(kitQuad(V(-36, 0.008, -3.2), V(36, 0.008, -3.2), V(36, 0.008, -7.8), V(-36, 0.008, -7.8), 18, 1.15), dustyTrailM);

  // Dusty connecting footpath from Hero's Cottage East Archway [-8.2, 0, 4.0] toward Zone A & Road
  b.add(kitQuad(V(-8.2, 0.010, 5.2), V(-5.6, 0.010, 5.2), V(-5.6, 0.010, 2.8), V(-8.2, 0.010, 2.8), 1.3, 1.2), dustyTrailM);
  b.add(kitQuad(V(-8.6, 0.010, 0.6), V(-6.4, 0.010, 0.6), V(-6.4, 0.010, -3.3), V(-8.6, 0.010, -3.3), 1.1, 2.0), dustyTrailM);

  // =========================================================================
  // 1. ZONE A: DRY BARREN ROCKY FIELD (x: -6..+8, z: +4..+18, y: 0)
  // =========================================================================
  // Layered sun-baked cracked dry earth pad (keeps y = 0.012 flush with groundAt = 0)
  b.add(kitQuad(V(-6.4, 0.012, 18.4), V(8.4, 0.012, 18.4), V(8.4, 0.012, 3.6), V(-6.4, 0.012, 3.6), 3.7, 3.7), dryEarthM);
  // Subtle dry soil mounds around field perimeter
  for (const [mx, mz, sx, sz] of [[-5.0, 15.8, 1.8, 1.4], [6.6, 15.2, 1.9, 1.5], [7.0, 6.2, 1.7, 1.3], [-4.8, 5.4, 1.5, 1.2]] as const) {
    b.add(new THREE.SphereGeometry(1, 12, 8), dryEarthM, M4(mx, -0.06, mz, 0.3, sx, 0.14, sz));
  }

  // Moss-flecked 3D boulders (`rockClusters` — keeping central hero/brother/merchant area x:-2..+3.5, z:6.5..11.5 clear!)
  addBoulderCluster(b, -4.8, 14.8, 1.05, 311);
  addBoulderCluster(b, 5.5, 14.2, 1.15, 312); // foreground framing boulder beside FOR SALE sign!
  addBoulderCluster(b, -5.2, 6.2, 0.92, 313);
  addBoulderCluster(b, 6.4, 6.8, 1.00, 314);
  addBoulderCluster(b, 6.8, 11.2, 0.88, 315);
  addBoulderCluster(b, -4.4, 11.8, 0.82, 316);
  addBoulderCluster(b, 0.8, 16.2, 0.96, 317);
  addBoulderCluster(b, 4.6, 16.5, 0.86, 318);
  addBoulderCluster(b, -1.8, 16.6, 0.74, 319);

  // Dry shrub tufts across barren plot
  for (const [sx, sz, sc, sd] of [
    [-5.6, 13.6, 1.1, 401], [-3.2, 15.4, 0.95, 402], [2.4, 15.8, 1.05, 403],
    [7.2, 13.4, 1.15, 404], [7.3, 8.8, 0.9, 405], [5.8, 5.0, 1.0, 406],
    [-4.9, 8.6, 0.88, 407], [-2.4, 5.2, 0.85, 408], [4.2, 13.4, 0.82, 409],
    [-5.8, 16.6, 1.05, 410], [6.8, 16.2, 0.95, 411], [1.6, 17.2, 1.0, 412],
  ] as const) {
    addDryShrubTuft(b, sx, sz, sc, sd);
  }

  // Gnarled dry-bark `addForkedTree` silhouette at [8.2, 0, 14.5] using custom parched palette via KitMatCache
  const dryTreeMc = createKitMats(twoTone);
  dryTreeMc.lam("kitBark", () => ({ color: "#8e7660" }));
  dryTreeMc.lam("kitLeafSun", () => ({ color: "#a8a458" }));
  dryTreeMc.lam("kitLeafMid", () => ({ color: "#8e8f48" }));
  dryTreeMc.lam("kitLeafShade", () => ({ color: "#787a3d" }));
  addForkedTree(b, dryTreeMc, [8.2, 0, 14.5], { height: 5.1, seed: 77 });

  // Surveyor stakes & taut hemp twine along South, East & West boundaries (leaving North road & West path open!)
  const stakePts: [number, number][] = [
    [-5.8, 6.2], [-5.8, 11.4], [-5.8, 17.4],
    [-1.4, 17.4], [3.2, 17.4], [7.6, 17.4],
    [7.6, 12.2], [7.6, 6.8], [7.6, 4.2],
  ];
  const flagM = lam("surveyorFlag", () => ({ color: "#d65844", side: THREE.DoubleSide }));
  for (let i = 0; i < stakePts.length; i++) {
    const [sx, sz] = stakePts[i];
    b.add(new THREE.CylinderGeometry(0.032, 0.042, 0.72, 7).translate(0, 0.36, 0), timberM, M4(sx, 0, sz));
    b.add(new THREE.ConeGeometry(0.036, 0.10, 7).translate(0, 0.77, 0), oakM, M4(sx, 0, sz));
    b.add(kitQuad(V(0.02, 0.56, 0), V(0.24, 0.62, 0), V(0.24, 0.70, 0), V(0.02, 0.68, 0)), flagM, M4(sx, 0, sz, 0.4 * i));
    if (i < stakePts.length - 1) {
      const [nx, nz] = stakePts[i + 1];
      b.add(new THREE.CylinderGeometry(0.011, 0.011, 1.0, 5), ropeM, segMat4(V(sx, 0.52, sz), V(nx, 0.52, nz)).m);
    }
  }

  // Rustic neighbour split-rail fence shifted left (`-5.4..-2.5, z=11.6`) clear of Beat 2 trio sightlines
  for (const fx of [-5.4, -3.95, -2.5]) {
    b.add(kitBox(V(fx - 0.06, 0, 11.54), V(fx + 0.06, 0.96, 11.66), 0.8, true), timberM);
  }
  for (const ry of [0.38, 0.76]) {
    b.add(new THREE.BoxGeometry(0.06, 1.0, 0.08), oakM, segMat4(V(-5.4, ry, 11.6), V(-2.5, ry, 11.6)).m);
  }

  // Abandoned rustic Zone A storytelling props (wheelbarrow, spade, clay jug, stone cairn)
  // Wheelbarrow at [6.2, 0, 8.2]
  const wbM = M4(6.2, 0, 8.2, -0.55);
  b.add(kitBox(V(-0.34, 0.28, -0.45), V(0.34, 0.54, 0.45), 0.9, true), oakM, wbM);
  b.add(new THREE.TorusGeometry(0.22, 0.032, 7, 14).rotateY(Math.PI / 2), timberM, wbM.clone().multiply(M4(0, 0.22, 0.56)));
  for (const sx of [-0.26, 0.26]) {
    b.add(kitBox(V(sx - 0.03, 0, -0.35), V(sx + 0.03, 0.28, -0.29), 0), timberM, wbM);
    b.add(new THREE.BoxGeometry(0.05, 1.0, 0.05), timberM, wbM.clone().multiply(segMat4(V(sx, 0.34, -0.38), V(sx * 1.15, 0.42, -0.95)).m));
  }
  // Spade stuck into dry dirt at [5.1, 0, 9.4]
  const spM = M4(5.1, 0, 9.4, 0.3).multiply(new THREE.Matrix4().makeRotationZ(0.18));
  b.add(kitBox(V(-0.11, 0.02, -0.015), V(0.11, 0.28, 0.015), 0), ironM, spM);
  b.add(new THREE.CylinderGeometry(0.024, 0.024, 0.95, 7).translate(0, 0.72, 0), oakM, spM);
  b.add(kitBox(V(-0.08, 1.18, -0.025), V(0.08, 1.23, 0.025), 0), timberM, spM);
  // Cracked clay water jug + stone cairn marker
  b.add(new THREE.CylinderGeometry(0.11, 0.16, 0.34, 10).translate(0, 0.17, 0), lam("clayJug", () => ({ color: "#c97a54" })), M4(5.4, 0, 9.7));
  for (const [cy, cr] of [[0.14, 0.28], [0.34, 0.21], [0.50, 0.15], [0.62, 0.10]] as const) {
    b.add(new THREE.DodecahedronGeometry(cr, 0), lam("cairnStone", () => ({ map: mossStoneHD() })), M4(-5.0, cy, 16.2, cy * 4, 1.25, 0.72, 1.1));
  }

  // `saleSign` (`THREE.Group`) at [3.6, 0, 12.2] using `stencilSignTex("sale", "FOR SALE", "BARREN LAND")`
  const saleSign = new THREE.Group();
  saleSign.position.set(3.6, 0, 12.2);
  saleSign.rotation.y = -0.22;
  const ssb = new KitBatch();
  const saleBoardM = lam("saleSignBoard", () => ({
    map: stencilSignTex("sale", "FOR SALE", "BARREN LAND", { bgHex: "#dca05c", inkHex: "#2e1a12" }),
  }));
  const postM = M4(0, 0, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(-0.06));
  ssb.add(kitBox(V(-0.065, 0, -0.065), V(0.065, 1.88, 0.065), 1, true), timberM, postM);
  ssb.add(kitBox(V(-0.68, 1.10, -0.045), V(0.68, 1.82, 0.045), 1, true), oakM, postM);
  // Double-sided readable stencil faces (+Z and -Z with proper left-to-right UVs)
  ssb.add(kitQuad(V(-0.64, 1.14, 0.048), V(0.64, 1.14, 0.048), V(0.64, 1.78, 0.048), V(-0.64, 1.78, 0.048)), saleBoardM, postM);
  ssb.add(kitQuad(V(0.64, 1.14, -0.048), V(-0.64, 1.14, -0.048), V(-0.64, 1.78, -0.048), V(0.64, 1.78, -0.048)), saleBoardM, postM);
  ssb.add(new THREE.BoxGeometry(0.055, 1.0, 0.055), timberM, postM.clone().multiply(segMat4(V(0.05, 0.72, 0), V(0.42, 1.12, 0)).m));
  ssb.build(saleSign);
  root.add(saleSign);

  // =========================================================================
  // 2. ZONE B: HERO'S COTTAGE (x: -15.5..-8.2, z: +0.5..+7.5, y: 0)
  // =========================================================================
  const xW = -15.5, xE = -8.2, zN = 0.5, zS = 7.5;
  const zMid = (zN + zS) * 0.5; // 4.0
  const yEave = 3.85, yRidge = 5.75;
  const cotPlasterM = lam("cotPlasterWarm", () => ({ color: "#f4e4c8", side: THREE.DoubleSide }));

  // Stone foundation plinth & warm honey-cedar beveled plank floor (`y: 0.07`)
  b.add(kitBox(V(xW - 0.14, -0.06, zN - 0.14), V(xE + 0.14, 0.06, zS + 0.14), 2, true), stoneM);
  b.add(kitBox(V(xW, 0.01, zN), V(xE, 0.07, zS), 2, true), honeyCedarM);
  // East stone threshold stoop outside open archway [-8.2, 0, +4.0]
  b.add(kitBox(V(xE, 0.0, 2.35), V(xE + 0.95, 0.065, 5.65), 1.8, true), plinthM);

  // East Wall (x = -8.2) with WIDE OPEN ARCHWAY at [-8.2, 0, +4.0] (w = 3.0m -> z: 2.5..5.5, h = 3.2m -> y: 0.07..3.27)
  b.add(kitBox(V(xE - 0.09, 0.06, zN), V(xE + 0.09, yEave, 2.5), 2, true), honeyCedarM);
  b.add(kitBox(V(xE - 0.09, 0.06, 5.5), V(xE + 0.09, yEave, zS), 2, true), honeyCedarM);
  b.add(kitBox(V(xE - 0.09, 3.27, 2.5), V(xE + 0.09, yEave, 5.5), 2, true), honeyCedarM);
  // Exterior East plaster & heavy oak archway jambs/lintel
  b.add(kitQuad(V(xE + 0.10, 0.06, 2.5), V(xE + 0.10, 0.06, zN), V(xE + 0.10, yEave, zN), V(xE + 0.10, yEave, 2.5)), cotPlasterM);
  b.add(kitQuad(V(xE + 0.10, 0.06, zS), V(xE + 0.10, 0.06, 5.5), V(xE + 0.10, yEave, 5.5), V(xE + 0.10, yEave, zS)), cotPlasterM);
  b.add(kitQuad(V(xE + 0.10, 3.27, 5.5), V(xE + 0.10, 3.27, 2.5), V(xE + 0.10, yEave, 2.5), V(xE + 0.10, yEave, 5.5)), cotPlasterM);
  b.add(kitBox(V(xE - 0.14, 0.06, 2.36), V(xE + 0.14, 3.36, 2.50), 1), oakM);
  b.add(kitBox(V(xE - 0.14, 0.06, 5.50), V(xE + 0.14, 3.36, 5.64), 1), oakM);
  b.add(kitBox(V(xE - 0.15, 3.27, 2.32), V(xE + 0.15, 3.45, 5.68), 1, true), oakM);

  // North Wall (z = +0.5), West Wall (x = -15.5) & South Wall (z = +7.5)
  b.add(kitBox(V(xW, 0.06, zN - 0.09), V(xE, yEave, zN + 0.09), 2, true), honeyCedarM);
  b.add(kitQuad(V(xE, 0.06, zN - 0.10), V(xW, 0.06, zN - 0.10), V(xW, yEave, zN - 0.10), V(xE, yEave, zN - 0.10)), cotPlasterM);

  b.add(kitBox(V(xW - 0.09, 0.06, zN), V(xW + 0.09, yEave, zS), 2, true), honeyCedarM);
  b.add(kitQuad(V(xW - 0.10, 0.06, zN), V(xW - 0.10, 0.06, zS), V(xW - 0.10, yEave, zS), V(xW - 0.10, yEave, zN)), cotPlasterM);

  b.add(kitBox(V(xW, 0.06, zS - 0.09), V(xE, yEave, zS + 0.09), 2, true), honeyCedarM);
  b.add(kitQuad(V(xW, 0.06, zS + 0.10), V(xE, 0.06, zS + 0.10), V(xE, yEave, zS + 0.10), V(xW, yEave, zS + 0.10)), cotPlasterM);

  // Timber corner trim posts on cottage exterior
  for (const cx2 of [xW, xE]) {
    for (const cz2 of [zN, zS]) {
      b.add(kitBox(V(cx2 - 0.11, 0.06, cz2 - 0.11), V(cx2 + 0.11, yEave, cz2 + 0.11), 0, true), timberM);
    }
  }

  // Real 3D South Window at [-11.8, 1.85, +7.5] + North Window at [-11.8, 1.85, +0.5] via `addWindow3D`!
  addWindow3D(b, mc, [-11.8, 1.85, zS + 0.10], { w: 1.55, h: 1.45, yaw: 0, shutterHex: "#4d7c6a", curtainHex: "#f4d4be" });
  addWindow3D(b, mc, [-11.8, 1.85, zN - 0.10], { w: 1.35, h: 1.30, yaw: Math.PI, shutterHex: "#4d7c6a", curtainHex: "#f4d4be" });
  addFlowerBox(b, -11.8, 0.86, zS + 0.28, 1.75);

  // Interior Trim (`addRoomInteriorTrim` positioned cleanly on North half z:0.6..2.45 so East Archway z:2.5..5.5 stays 100% open!)
  addRoomInteriorTrim(
    b,
    mc,
    { x0: -15.35, x1: -8.38, yFloor: 0.07, yEave, z0: 0.62, z1: 2.42, skipWestDoor: false },
    { wainscotHex: "#c98552", trimHex: "#784930", quiltedWallHex: "#8c2c38" },
  );
  // Complete matching wainscoting, baseboards & upper quilted damask panels along West, South & SE pier walls
  const wainsM = lam("cotWainsMatch", () => ({
    map: beveledPlanksHD("wains", { baseHex: "#c98552", vertical: true, rows: 12, cols: 2 }),
  }));
  const cotDamaskM = lam("cotDamaskFull", () => ({
    map: quiltedWallTex("cotRoom", "#8c2c38"),
    side: THREE.DoubleSide,
  }));
  b.add(kitBox(V(-15.35, 0.07, 2.42), V(-15.27, 1.15, 7.38), 1), wainsM);
  b.add(kitBox(V(-15.35, 1.13, 2.42), V(-15.23, 1.21, 7.38), 0), timberM);
  b.add(kitQuad(V(-15.29, 1.21, 7.38), V(-15.29, 1.21, 2.42), V(-15.29, yEave, 2.42), V(-15.29, yEave, 7.38), 1.8, 1.0), cotDamaskM);
  b.add(kitBox(V(-15.35, 0.07, 7.30), V(-8.38, 1.15, 7.38), 1), wainsM);
  b.add(kitBox(V(-15.35, 1.13, 7.26), V(-8.38, 1.21, 7.38), 0), timberM);
  b.add(kitQuad(V(-8.38, 1.21, 7.29), V(-15.35, 1.21, 7.29), V(-15.35, yEave, 7.29), V(-8.38, yEave, 7.29), 2.4, 1.0), cotDamaskM);
  b.add(kitBox(V(-8.46, 0.07, 5.58), V(-8.38, 1.15, 7.38), 1), wainsM);
  b.add(kitBox(V(-8.50, 1.13, 5.58), V(-8.38, 1.21, 7.38), 0), timberM);
  b.add(kitQuad(V(-8.47, 1.21, 5.58), V(-8.47, 1.21, 7.38), V(-8.47, yEave, 7.38), V(-8.47, yEave, 5.58), 0.7, 1.0), cotDamaskM);
  b.add(kitQuad(V(-8.47, 1.21, 0.70), V(-8.47, 1.21, 2.42), V(-8.47, yEave, 2.42), V(-8.47, yEave, 0.70), 0.7, 1.0), cotDamaskM);

  // Stack of leather books on the East-pier wall shelf (`[-8.64, 1.81, 1.52]`)
  addBookProp(b, mc, [-8.62, 1.81, 1.52], { open: false, yaw: 0.35 });

  // Detailed turned-post Bed at `[-13.8, 0.07, 2.2]`
  addDetailedBed(b, mc, [-13.8, 0.07, 2.2], { yaw: 0, frameHex: "#9f643c", quiltHex: "#c95b4e" });
  // Patchwork quilt overlay accent
  b.add(kitBox(V(-14.68, 0.56, 1.54), V(-13.38, 0.77, 2.86), 1.4, true), lam("cotQuilt", () => ({ map: rep(quiltHD(), 1.1, 1.0) })));

  // Gables, Interior Honey-Cedar Rafters, Overhanging Terracotta Roof & Stone Chimney
  b.add(tri(V(xW, yEave, zS), V(xW, yEave, zN), V(xW, yRidge, zMid)), cotPlasterM);
  b.add(tri(V(xE, yEave, zN), V(xE, yEave, zS), V(xE, yRidge, zMid)), cotPlasterM);
  for (const rx of [-15.2, -13.0, -10.8, -8.5]) {
    b.add(kitBox(V(rx - 0.07, yEave - 0.14, zN), V(rx + 0.07, yEave, zS), 1, true), oakM);
    for (const side of [-1, 1]) {
      b.add(new THREE.BoxGeometry(0.11, 1.0, 0.11), oakM, segMat4(V(rx, yEave, zMid + side * 3.5), V(rx, yRidge, zMid)).m);
    }
  }
  b.add(kitBox(V(xW - 0.45, yRidge - 0.10, zMid - 0.09), V(xE + 0.45, yRidge + 0.10, zMid + 0.09), 1, true), oakM);
  b.add(kitQuad(V(xW - 0.45, yEave - 0.24, zS + 0.45), V(xE + 0.45, yEave - 0.24, zS + 0.45), V(xE + 0.45, yRidge + 0.02, zMid), V(xW - 0.45, yRidge + 0.02, zMid), 3.2, 1.8), roofTerracottaM);
  b.add(kitQuad(V(xE + 0.45, yEave - 0.24, zN - 0.45), V(xW - 0.45, yEave - 0.24, zN - 0.45), V(xW - 0.45, yRidge + 0.02, zMid), V(xE + 0.45, yRidge + 0.02, zMid), 3.2, 1.8), roofTerracottaM);
  // Chimney on West-South roof slope
  b.add(kitBox(V(-14.9, yEave + 0.4, 5.2), V(-14.1, yRidge + 0.9, 6.0), 1.5, true), stoneM);
  b.add(kitBox(V(-15.0, yRidge + 0.85, 5.1), V(-14.0, yRidge + 1.04, 6.1), 1, true), plinthM);

  // Cozy cottage interior hearth, woven rug, crate & archway lantern
  b.add(kitBox(V(-13.2, 0.07, 3.2), V(-10.2, 0.085, 5.6), 0, true), lam("cotRug", () => ({ color: "#c9624c" })));
  b.add(kitBox(V(-15.3, 0.07, 5.0), V(-14.55, 1.25, 6.3), 1.5, true), stoneM);
  b.add(kitBox(V(-14.7, 0.14, 5.35), V(-14.48, 0.36, 5.95), 0), lam("hearthEmber", () => ({ color: "#e87838", emissive: "#d9521e", emissiveIntensity: 0.55 })));
  addRivetedCrate(b, mc, [-14.4, 0.07, 6.65], { size: 0.72, yaw: 0.15, label: "GRAIN", subline: "STORE DRY" });
  addLanternPost(b, root, lanternFlames, -7.85, 0, 5.95, 1);

  // Permanent "Broke" low stool + stoneware bowl + crusty loaf tucked cleanly under the dining table at [-11.5, 0.07, 4.4]
  b.add(kitBox(V(-12.22, 0.07, 4.18), V(-11.78, 0.47, 4.62), 0.8, true), lam("brokeCrateSeat", () => ({
    map: beveledPlanksHD("brokeSeat", { baseHex: "#b8824c", rows: 4, cols: 2 }),
  })));
  b.add(kitBox(V(-11.68, 0.07, 4.22), V(-11.24, 0.38, 4.64), 0.7, true), oakM);
  b.add(new THREE.CylinderGeometry(0.16, 0.11, 0.10, 12).translate(0, 0.43, 0), lam("stoneBowl", () => ({ color: "#c9beb0" })), M4(-11.46, 0, 4.43));
  b.add(new THREE.SphereGeometry(0.085, 8, 6), lam("crustLoaf", () => ({ color: "#d69448" })), M4(-11.46, 0.45, 4.43, 0.2, 1.3, 0.65, 0.9));

  // Sunlit cottage volumetric sunbeams (NOINK) + 2 warm PointLights keeping cottage interior luminous in twilight
  const sunbeamTex = ctex("cleverSunbeam", 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, "rgba(255,228,145,0.26)");
    gr.addColorStop(0.65, "rgba(255,216,130,0.12)");
    gr.addColorStop(1, "rgba(255,216,130,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  });
  const sunbeamM = new THREE.MeshBasicMaterial({
    map: sunbeamTex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const [bx2, bz2] of [[-9.6, 4.0], [-11.8, 6.1]] as const) {
    const beamMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 3.6), sunbeamM);
    beamMesh.position.set(bx2, 2.0, bz2);
    beamMesh.rotation.set(0.35, 0.4, -0.25);
    beamMesh.layers.set(NOINK);
    root.add(beamMesh);
  }
  const cotGlow1 = new THREE.PointLight("#ffd085", 2.4, 11.0, 1.3);
  cotGlow1.position.set(-11.5, 2.4, 4.1);
  const cotGlow2 = new THREE.PointLight("#ffc872", 1.9, 9.5, 1.3);
  cotGlow2.position.set(-13.6, 1.9, 2.8);
  root.add(cotGlow1, cotGlow2);

  // `heroFurniture` (`THREE.Group`) centered cleanly around local pivot `[-11.5, 0, 4.4]`
  const heroFurniture = new THREE.Group();
  heroFurniture.position.set(-11.5, 0, 4.4);
  const hfb = new KitBatch();
  addWoodenTable(hfb, mc, heroFurniture, lanternFlames, [0, 0.07, 0], {
    w: 1.54,
    d: 0.94,
    yaw: 0,
    clutterSeed: 55,
    bookTitle: "SAVINGS",
    mugCount: 2,
    candle: true,
  });
  addDiningChair(hfb, [-0.98, 0.07, 0], Math.PI / 2);
  addDiningChair(hfb, [0.98, 0.07, 0], -Math.PI / 2);
  // Small wooden side cabinet behind table (local z = -1.15, clear of bed)
  hfb.add(kitBox(V(-0.45, 0.07, -1.35), V(0.45, 1.15, -0.92), 1, true), oakM);
  hfb.add(kitBox(V(-0.50, 1.13, -1.40), V(0.50, 1.21, -0.88), 1, true), timberM);
  hfb.build(heroFurniture);
  root.add(heroFurniture);

  // =========================================================================
  // 3. ZONE C: TWIN MARKET TOWNS, HIGHWAY SLAB & 4 WOODEN MERCHANT CARTS
  // =========================================================================
  // `highwaySlab` (`THREE.Group`) centered at `[0, 0, -5.5]` (local x: -24..+24, z: -2.5..+2.5 -> world z: -8.0..-3.0)
  const highwaySlab = new THREE.Group();
  highwaySlab.position.set(0, 0, -5.5);
  const hwb = new KitBatch();
  hwb.add(kitBox(V(-24.0, 0.0, -2.25), V(24.0, 0.048, 2.25), 0, true), flagstoneRoadM);
  // Segmented beveled stone curbs along North (-2.38) & South (+2.38) road shoulders
  for (let cx2 = -24; cx2 < 24; cx2 += 2.0) {
    hwb.add(kitBox(V(cx2 + 0.03, 0.0, -2.52), V(cx2 + 1.97, 0.14, -2.22), 1.4, true), curbStoneM);
    hwb.add(kitBox(V(cx2 + 0.03, 0.0, 2.22), V(cx2 + 1.97, 0.14, 2.52), 1.4, true), curbStoneM);
  }
  // Carved mileage bollards along North curb only (keeping South curb open for workers & Inn)
  for (let mx = -20; mx <= 20; mx += 8) {
    hwb.add(new THREE.CylinderGeometry(0.11, 0.14, 0.52, 10).translate(0, 0.26, 0), plinthM, M4(mx, 0.14, -2.38));
    hwb.add(new THREE.SphereGeometry(0.12, 10, 8), plinthM, M4(mx, 0.66, -2.38));
  }
  hwb.build(highwaySlab);
  root.add(highwaySlab);

  // Road Construction Props along North shoulder (`[-8.2, 0, -8.8]` & `[+8.2, 0, -8.8]`)
  addRivetedCrate(b, mc, [-8.2, 0, -8.9], { size: 0.80, yaw: 0.2, label: "TOOLS", subline: "ROAD CREW" });
  addRivetedCrate(b, mc, [8.2, 0, -8.9], { size: 0.80, yaw: -0.25, label: "STONE", subline: "KING'S HWY" });
  addBarrel(b, -6.8, 0, -9.0, 0.92, 0.4);
  addBarrel(b, 6.8, 0, -9.0, 0.92, -0.3);

  // West Market Town (`x = -20, z = -8.5`): 4 Detailed Houses + Market Stall + Crates + Forked Orchard Trees
  addDetailedHouse(b, mc, [-21.5, 0, -13.2], { w: 6.4, d: 4.8, h: 3.5, yaw: 0.08, wallHex: "#f3e2c6", roofHex: "#c96d54", shutterHex: "#556f8c" });
  addDetailedHouse(b, mc, [-15.0, 0, -14.6], { w: 5.6, d: 4.4, h: 3.3, yaw: -0.18, wallHex: "#eed4b4", roofHex: "#5c7082", shutterHex: "#8d493c" });
  addDetailedHouse(b, mc, [-26.8, 0, -9.8], { w: 5.8, d: 4.6, h: 3.6, yaw: 0.62, wallHex: "#f6ebd6", roofHex: "#cc7b54", shutterHex: "#4d7a64" });
  addDetailedHouse(b, mc, [-23.5, 0, 1.6], { w: 5.4, d: 4.2, h: 3.2, yaw: Math.PI - 0.35, wallHex: "#f0dcc0", roofHex: "#c46850", shutterHex: "#66789c" });
  addMarketStall(b, mc, root, lanternFlames, -19.2, -9.4, "#c6503e", "MARKET", "FRESH GOODS");
  addSacks(b, -21.8, 0, -9.5, 0.95, 0.3);
  addLanternPost(b, root, lanternFlames, -16.4, 0, -8.8, -1);

  // East Market Town (`x = +20, z = -8.5`): 4 Detailed Houses + Market Stall + Crates + Forked Orchard Trees
  addDetailedHouse(b, mc, [20.5, 0, -13.2], { w: 6.6, d: 4.8, h: 3.6, yaw: -0.12, wallHex: "#f4e5cb", roofHex: "#c86c52", shutterHex: "#4d7864" });
  addDetailedHouse(b, mc, [14.2, 0, -14.6], { w: 5.8, d: 4.4, h: 3.3, yaw: 0.22, wallHex: "#ebd2b0", roofHex: "#5b6e82", shutterHex: "#924a3e" });
  addDetailedHouse(b, mc, [26.6, 0, -9.8], { w: 6.0, d: 4.6, h: 3.5, yaw: -0.62, wallHex: "#f5ead4", roofHex: "#cf7d52", shutterHex: "#5a6c94" });
  addDetailedHouse(b, mc, [21.8, 0, 1.4], { w: 5.6, d: 4.4, h: 3.3, yaw: Math.PI + 0.32, wallHex: "#f0ddc0", roofHex: "#c2694f", shutterHex: "#4a7668" });
  addMarketStall(b, mc, root, lanternFlames, 19.2, -9.4, "#4a7866", "MARKET", "FRESH GOODS");
  addSacks(b, 22.0, 0, -9.6, 0.95, -0.4);
  addLanternPost(b, root, lanternFlames, 16.2, 0, -8.8, 1);

  // Hero/Midground Multi-Branch Trees (`addForkedTree`) framing towns, road & cottage yard (zero sightline blockers!)
  const forkedTrees: [number, number, number, number, boolean][] = [
    [-24.2, -16.5, 5.6, 101, true],
    [-12.2, -11.4, 5.2, 102, false],
    [-18.8, 5.8, 5.4, 103, true],
    [-17.2, 11.4, 5.0, 104, false],
    [11.8, -11.6, 5.3, 105, false],
    [24.5, -16.8, 5.8, 106, true],
    [16.8, 5.4, 5.2, 107, true],
    [13.4, 13.8, 5.5, 108, false],
    [-2.5, -13.8, 5.9, 109, false],
    [4.6, -14.2, 5.7, 110, true],
  ];
  for (const [tx, tz, th, tsd, apples] of forkedTrees) {
    addForkedTree(b, mc, [tx, 0, tz], { height: th, seed: tsd, withApples: apples });
  }

  // 4 Wooden Merchant Carts (`carts[0..3]`, `cartWheels[0..3]`) built cleanly around local `(0, 0, 0)` facing `+Z`
  const carts: THREE.Group[] = [];
  const cartWheels: THREE.Group[][] = [];
  const cartColors = ["#c45b44", "#4d7868", "#587098", "#b88244"];

  for (let ci = 0; ci < 4; ci++) {
    const cart = new THREE.Group();
    const cb = new KitBatch();
    const wheels: THREE.Group[] = [];
    const trimCol = lam("cartTrim_" + ci, () => ({ color: cartColors[ci] }));
    const canvasM = lam("cartCanvas", () => ({ color: "#efe4cc", side: THREE.DoubleSide }));
    const bedPlankM = lam("cartBedWood", () => ({
      map: beveledPlanksHD("cartBed", { baseHex: "#c98b52", rows: 6, cols: 2 }),
    }));

    // Chassis beams, axles & plank cargo bed
    cb.add(kitBox(V(-0.62, 0.36, -1.10), V(0.62, 0.44, 1.10), 1.2, true), bedPlankM);
    for (const az of [-0.72, 0.72]) {
      cb.add(new THREE.CylinderGeometry(0.045, 0.045, 1.66, 8).rotateZ(Math.PI / 2), ironM, M4(0, 0.42, az));
    }
    // Side rails & headboard/tailgate
    for (const sx of [-0.62, 0.62]) {
      cb.add(kitBox(V(sx - 0.04, 0.44, -1.10), V(sx + 0.04, 0.84, 1.10), 1, true), trimCol);
      for (const pz of [-0.95, -0.32, 0.32, 0.95]) {
        cb.add(kitBox(V(sx - 0.055, 0.42, pz - 0.04), V(sx + 0.055, 0.92, pz + 0.04), 0), timberM);
      }
    }
    cb.add(kitBox(V(-0.62, 0.44, -1.12), V(0.62, 0.88, -1.04), 1, true), oakM);
    cb.add(kitBox(V(-0.62, 0.44, 1.04), V(0.62, 0.74, 1.12), 1, true), oakM);
    // Front wooden pull shafts (+Z)
    for (const sx of [-0.42, 0.42]) {
      cb.add(kitBox(V(sx - 0.035, 0.38, 1.10), V(sx + 0.035, 0.45, 2.05), 0.8), timberM);
    }
    cb.add(kitBox(V(-0.46, 0.39, 1.88), V(0.46, 0.44, 1.94), 0.8), oakM);

    // Arched canvas hoop cover over rear half (`z: -1.05..+0.08`)
    const canopyGeo = new THREE.CylinderGeometry(0.66, 0.66, 1.12, 12, 1, true, 0, Math.PI).rotateZ(Math.PI / 2).rotateY(Math.PI / 2);
    cb.add(canopyGeo, canvasM, M4(0, 0.86, -0.48));
    for (const hz of [-1.02, -0.48, 0.06]) {
      cb.add(new THREE.TorusGeometry(0.65, 0.022, 6, 14, Math.PI).rotateY(0), timberM, M4(0, 0.86, hz));
    }

    // Packed cargo: mini `addRivetedCrate("CARGO", "KEEP DRY")`, grain sacks & oak barrel
    addRivetedCrate(cb, mc, [-0.22, 0.44, 0.48], { size: 0.56, yaw: 0.14 * (ci % 2 ? 1 : -1), label: "CARGO", subline: "KEEP DRY" });
    addSacks(cb, 0.24, 0.44, 0.36, 0.68, 0.4);
    addBarrel(cb, -0.18, 0.44, -0.38, 0.72, 0.2);

    // Small glowing cart lantern at front right corner
    addBrassLantern(cb, cart, lanternFlames, 0.68, 0.98, 0.96, 1.06);
    cb.build(cart);

    // 4 Spoked Wheel `THREE.Group`s at wheel axles (rotated into YZ plane so `wheel.rotation.x` rolls forward along +Z!)
    const wheelRadius = 0.42;
    for (const [wx, wz] of [[-0.80, 0.72], [0.80, 0.72], [-0.80, -0.72], [0.80, -0.72]] as const) {
      const wg = new THREE.Group();
      wg.position.set(wx, wheelRadius, wz);
      const wb = new KitBatch();
      const ym = M4(0, 0, 0, Math.PI / 2);
      wb.add(new THREE.TorusGeometry(wheelRadius - 0.03, 0.042, 8, 20), oakM, ym);
      wb.add(new THREE.TorusGeometry(wheelRadius, 0.016, 6, 20), ironM, ym);
      wb.add(new THREE.CylinderGeometry(0.075, 0.075, 0.14, 10).rotateZ(Math.PI / 2), timberM);
      for (let si = 0; si < 8; si++) {
        const a = (si * Math.PI) / 4;
        const sm = new THREE.Matrix4().makeRotationX(a);
        wb.add(new THREE.CylinderGeometry(0.020, 0.020, wheelRadius * 1.85, 6), oakM, sm);
      }
      wb.build(wg);
      cart.add(wg);
      wheels.push(wg);
    }

    root.add(cart);
    carts.push(cart);
    cartWheels.push(wheels);
  }

  // =========================================================================
  // 4. ZONE D: GRAND "WAYFARER'S INN" (`innGroup` at `[2.5, 0.0, +9.5]`)
  // =========================================================================
  const innGroup = new THREE.Group();
  innGroup.position.set(2.5, 0.0, 9.5);
  const ib = new KitBatch();

  // Pre-seed Inn KitMatCache with warm sunlit amber glowing window glass + curtains
  const innMc = createKitMats(twoTone);
  innMc.lam("winGlass_#f4c2a8", () => ({
    map: windowGlassHD("innAmberGlass", { glassHex: "#f7c264", glareHex: "#fff2c2", curtainHex: "#f4c2a8" }),
    emissive: "#cf7d22",
    emissiveIntensity: 0.34,
  }));

  const iw = 8.6, id = 5.8, ih = 4.5;
  const ihw = iw * 0.5, ihd = id * 0.5;
  const innPlasterM = lam("innWarmPlaster", () => ({ color: "#f6e7cd" }));
  const innRoofM = lam("innRoof", () => ({
    map: beveledPlanksHD("innRoof", { baseHex: "#c9664c", seamHex: "#6e3326", rows: 10, cols: 6 }),
    side: THREE.DoubleSide,
  }));
  const innPorchFloorM = lam("innPorchFloor", () => ({
    map: beveledPlanksHD("innPorch", { baseHex: "#cfa068", seamHex: "#5c341c", rows: 8, cols: 4 }),
  }));

  // Stone foundation plinth & two-story warm plaster body
  ib.add(kitBox(V(-ihw - 0.16, 0, -ihd - 0.16), V(ihw + 0.16, 0.44, ihd + 0.16), 2, true), curbStoneM);
  ib.add(kitBox(V(-ihw, 0.44, -ihd), V(ihw, ih, ihd), 0, true), innPlasterM);

  // Half-timber corner posts, story belt-course & vertical timber studs
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      ib.add(kitBox(V(sx * ihw - 0.13, 0.44, sz * ihd - 0.13), V(sx * ihw + 0.13, ih, sz * ihd + 0.13), 0, true), timberM);
    }
  }
  ib.add(kitBox(V(-ihw - 0.08, 2.65, -ihd - 0.08), V(ihw + 0.08, 2.84, ihd + 0.08), 1, true), timberM);
  for (const bx2 of [-2.3, 0, 2.3]) {
    ib.add(kitBox(V(bx2 - 0.08, 2.84, -ihd - 0.05), V(bx2 + 0.08, ih, -ihd + 0.05), 0), timberM);
    ib.add(kitBox(V(bx2 - 0.08, 2.84, ihd - 0.05), V(bx2 + 0.08, ih, ihd + 0.05), 0), timberM);
  }

  // East & West Gable Triangles (`ih..ih+2.3`)
  ib.add(
    new THREE.ExtrudeGeometry(
      new THREE.Shape([new THREE.Vector2(-ihd, 0), new THREE.Vector2(ihd, 0), new THREE.Vector2(0, 2.35)]),
      { depth: iw, bevelEnabled: false },
    ).rotateY(Math.PI / 2).translate(-ihw, ih, 0),
    innPlasterM,
  );

  // Overhanging Main Pitched Roof + Exposed Eaves Rafters + Tall Stone Chimney
  const iov = 0.52;
  const iRidge = ih + 2.42;
  const iEave = ih - 0.24;
  ib.add(kitQuad(V(-ihw - iov, iEave, ihd + iov), V(ihw + iov, iEave, ihd + iov), V(ihw + iov, iRidge, 0), V(-ihw - iov, iRidge, 0), 3.6, 2.2), innRoofM);
  ib.add(kitQuad(V(ihw + iov, iEave, -ihd - iov), V(-ihw - iov, iEave, -ihd - iov), V(-ihw - iov, iRidge, 0), V(ihw + iov, iRidge, 0), 3.6, 2.2), innRoofM);
  ib.add(kitBox(V(-ihw - iov - 0.06, iRidge - 0.07, -0.10), V(ihw + iov + 0.06, iRidge + 0.14, 0.10), 0, true), timberM);
  for (let rx = -ihw + 0.4; rx <= ihw - 0.35; rx += 0.98) {
    ib.add(kitBox(V(rx - 0.06, iEave - 0.09, ihd - 0.05), V(rx + 0.06, iEave + 0.06, ihd + iov - 0.04), 0), timberM);
    ib.add(kitBox(V(rx - 0.06, iEave - 0.09, -ihd - iov + 0.04), V(rx + 0.06, iEave + 0.06, -ihd + 0.05), 0), timberM);
  }
  ib.add(kitBox(V(2.5, ih + 0.5, -0.6), V(3.35, iRidge + 1.05, 0.25), 1.6, true), stoneM);
  ib.add(kitBox(V(2.40, iRidge + 1.0, -0.7), V(3.45, iRidge + 1.18, 0.35), 1, true), plinthM);

  // Front North Entrance (`addDoor3D`) & 10 Real 3D Warm Sunlit Amber Windows (`addWindow3D`)!
  addDoor3D(ib, innMc, [0, 0.44, -ihd], { yaw: Math.PI, w: 1.32, h: 2.25, doorHex: "#8d5634" });
  // North facade (-Z, facing road & parked wagons)
  addWindow3D(ib, innMc, [-2.7, 1.68, -ihd], { yaw: Math.PI, w: 1.35, h: 1.30, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [2.7, 1.68, -ihd], { yaw: Math.PI, w: 1.35, h: 1.30, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [-2.7, 3.65, -ihd], { yaw: Math.PI, w: 1.18, h: 1.12, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [0, 3.65, -ihd], { yaw: Math.PI, w: 1.24, h: 1.12, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [2.7, 3.65, -ihd], { yaw: Math.PI, w: 1.18, h: 1.12, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  // West & East facades
  addWindow3D(ib, innMc, [-ihw, 1.68, -0.8], { yaw: -Math.PI / 2, w: 1.25, h: 1.25, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [-ihw, 3.65, 0.6], { yaw: -Math.PI / 2, w: 1.15, h: 1.10, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [ihw, 1.68, -0.8], { yaw: Math.PI / 2, w: 1.25, h: 1.25, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  addWindow3D(ib, innMc, [ihw, 3.65, 0.6], { yaw: Math.PI / 2, w: 1.15, h: 1.10, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });
  // South rear window
  addWindow3D(ib, innMc, [0, 1.68, ihd], { yaw: 0, w: 1.4, h: 1.3, shutterHex: "#4d7864", curtainHex: "#f4c2a8" });

  // Covered Front Timber Porch Terrace (local z: -4.95..-2.9, x: -4.4..+4.4)
  ib.add(kitBox(V(-4.4, 0.0, -4.95), V(4.4, 0.14, -2.90), 2, true), innPorchFloorM);
  ib.add(kitBox(V(-1.4, 0.0, -5.35), V(1.4, 0.08, -4.95), 1.4, true), curbStoneM);
  // Porch timber posts & sloped overhang roof
  for (const px of [-4.2, -1.35, 1.35, 4.2]) {
    ib.add(kitBox(V(px - 0.09, 0.14, -4.85), V(px + 0.09, 2.75, -4.67), 0, true), timberM);
    ib.add(kitBox(V(px - 0.13, 0.14, -4.89), V(px + 0.13, 0.42, -4.63), 0, true), curbStoneM);
  }
  ib.add(kitQuad(V(-4.55, 2.66, -5.12), V(4.55, 2.66, -5.12), V(4.55, 3.12, -2.90), V(-4.55, 3.12, -2.90), 3.2, 1.2), innRoofM);
  // Porch balustrade rails (leaving center stairs x:-1.35..+1.35 open)
  for (const [x0, x1] of [[-4.2, -1.35], [1.35, 4.2]] as const) {
    ib.add(kitBox(V(x0, 0.88, -4.82), V(x1, 0.96, -4.70), 1), timberM);
    for (let bx2 = x0 + 0.35; bx2 < x1 - 0.15; bx2 += 0.38) {
      ib.add(kitBox(V(bx2 - 0.03, 0.14, -4.79), V(bx2 + 0.03, 0.88, -4.73), 0), oakM);
    }
  }
  addFlowerBox(ib, -2.75, 0.14, -5.10, 2.2);
  addFlowerBox(ib, 2.75, 0.14, -5.10, 2.2);

  // Warm cobble Inn courtyard plaza (`innGroup`-scoped so ground stays barren grass until Inn reveals in Beat 6!)
  const innPlazaM = lam("innPlazaCobble", () => ({
    map: flagstoneHD("innPlaza", { baseHex: "#d8c8ad", mortarHex: "#8c7a66", rows: 6, cols: 6, repeat: [5.5, 3.2] }),
  }));
  ib.add(kitBox(V(-7.0, 0.0, -12.6), V(7.0, 0.022, -4.6), 0, true), innPlazaM);

  // 3 Porch & Courtyard Tavern Dining Tables dressed with `addBookProp` & `addDeskClutter` + benches
  addWoodenTable(ib, innMc, innGroup, lanternFlames, [-2.75, 0.14, -3.90], {
    w: 1.46, d: 0.86, yaw: 0.05, clutterSeed: 701, bookTitle: "LEDGER", mugCount: 3, candle: true,
  });
  addWoodenTable(ib, innMc, innGroup, lanternFlames, [2.75, 0.14, -3.90], {
    w: 1.46, d: 0.86, yaw: -0.05, clutterSeed: 702, bookTitle: "GUESTS", mugCount: 3, candle: true,
  });
  // Courtyard table shifted cleanly left (`x = -2.55`) keeping central entrance terrace open for Innkeeper & guests!
  addWoodenTable(ib, innMc, innGroup, lanternFlames, [-2.55, 0.02, -6.45], {
    w: 1.48, d: 0.86, yaw: 0.08, clutterSeed: 703, bookTitle: "MENU", mugCount: 3, candle: true,
  });
  for (const bz of [-7.20, -5.70]) {
    ib.add(kitBox(V(-3.22, 0.40, bz - 0.16), V(-1.88, 0.46, bz + 0.16), 1, true), oakM);
    for (const bx2 of [-3.06, -2.04]) {
      ib.add(kitBox(V(bx2 - 0.04, 0.02, bz - 0.13), V(bx2 + 0.04, 0.40, bz + 0.13), 0), timberM);
    }
  }

  // Porch Provisions: `addRivetedCrate("ALE", "PROVISIONS")` (x2), ale barrels & glowing porch lanterns
  addRivetedCrate(ib, innMc, [-3.95, 0.14, -3.45], { size: 0.78, yaw: 0.25, label: "ALE", subline: "PROVISIONS" });
  addRivetedCrate(ib, innMc, [3.95, 0.14, -3.45], { size: 0.78, yaw: -0.20, label: "FOOD", subline: "FRESH BREAD" });
  addBarrel(ib, -4.65, 0.0, -4.25, 1.0, 0.3);
  addBarrel(ib, -4.85, 0.0, -3.35, 0.92, -0.5);
  addBarrel(ib, 4.65, 0.0, -4.25, 1.0, 0.2);
  addSacks(ib, 4.85, 0.0, -3.25, 0.9, 0.6);

  // Hanging Porch Brass Lanterns (`lanternFlames`)
  addBrassLantern(ib, innGroup, lanternFlames, -1.35, 2.28, -4.82, 2.66);
  addBrassLantern(ib, innGroup, lanternFlames, 1.35, 2.28, -4.82, 2.66);
  addBrassLantern(ib, innGroup, lanternFlames, -4.20, 2.28, -4.82, 2.66);
  addBrassLantern(ib, innGroup, lanternFlames, 4.20, 2.28, -4.82, 2.66);

  // `innSign` (`THREE.Group`) — Wrought-iron hanging `"WAYFARER'S INN"` / `"HOT MEALS & REST"` sign at local `[0, 3.10, -4.75]`
  const innSign = new THREE.Group();
  innSign.position.set(0, 3.10, -4.75);
  const isb = new KitBatch();
  const innSignTexM = lam("innSignBoardTex", () => ({
    map: stencilSignTex("innSign", "WAYFARER'S INN", "HOT MEALS & REST", { bgHex: "#dca058", inkHex: "#2e1a12" }),
  }));
  // Wrought-iron scroll bracket arm (`L* >= 25`)
  isb.add(kitBox(V(-0.04, 0.18, 0.0), V(0.04, 0.26, -0.72), 0), ironM);
  isb.add(new THREE.BoxGeometry(0.035, 1.0, 0.035), ironM, segMat4(V(0, -0.02, 0.02), V(0, 0.22, -0.45)).m);
  for (const sx of [-0.72, 0.72]) {
    isb.add(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 6), ironM, M4(sx, 0.10, -0.36));
  }
  isb.add(kitBox(V(-0.96, 0.16, -0.40), V(0.96, 0.24, -0.32), 0), ironM);
  // Double-sided beveled signboard
  isb.add(kitBox(V(-0.96, -0.58, -0.40), V(0.96, 0.08, -0.32), 1, true), timberM);
  isb.add(kitQuad(V(0.92, -0.54, -0.404), V(-0.92, -0.54, -0.404), V(-0.92, 0.04, -0.404), V(0.92, 0.04, -0.404)), innSignTexM);
  isb.add(kitQuad(V(-0.92, -0.54, -0.316), V(0.92, -0.54, -0.316), V(0.92, 0.04, -0.316), V(-0.92, 0.04, -0.316)), innSignTexM);
  isb.build(innSign);
  innGroup.add(innSign);

  // Warm `innGlows` PointLights inside Inn & over Porch
  const innGlow1 = new THREE.PointLight("#ffd082", 2.8, 13.5, 1.2);
  innGlow1.position.set(0, 2.35, -3.7);
  const innGlow2 = new THREE.PointLight("#ffc874", 2.4, 12.0, 1.2);
  innGlow2.position.set(0, 2.2, 0.2);
  innGroup.add(innGlow1, innGlow2);
  innGlows.push(innGlow1, innGlow2);

  ib.build(innGroup);
  root.add(innGroup);

  // =========================================================================
  // 5. 360-DEGREE HILLSIDE HORIZON, DISTANT COTTAGES & PERIMETER TREELINE
  // =========================================================================
  const hillGeo = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const hillMats = [
    lam("cleverHillA", () => ({ color: "#82aa58" })),
    lam("cleverHillB", () => ({ color: "#769c50" })),
    lam("cleverHillC", () => ({ color: "#8fb462" })),
    lam("cleverHillD", () => ({ color: "#96ad68" })),
  ];
  const hills: [number, number, number, number, number][] = [
    [-210, 180, 145, 34, 115], [160, 240, 175, 42, 130], [270, 50, 150, 32, 125],
    [220, -190, 165, 38, 130], [10, -260, 195, 46, 135], [-210, -210, 160, 36, 125],
    [-290, -10, 155, 34, 140], [380, -120, 210, 52, 160], [-380, 150, 220, 56, 165],
    [40, 380, 240, 58, 165], [-340, -320, 220, 54, 155], [340, 310, 215, 50, 150],
  ];
  hills.forEach(([x, z, sx, sy, sz], i) => {
    // Sink hill base at y = -2 so no hemisphere bottom rim ever floats in the sky above horizon terrain!
    b.add(hillGeo, hillMats[i % hillMats.length], M4(x, -2.0, z, i * 0.4, sx, sy * 0.82, sz));
  });

  // Distant hillside valley farmsteads
  const distWall = lam("cleverDistWall", () => ({ color: "#efe0c4" }));
  const distRoof = lam("cleverDistRoof", () => ({ color: "#c46a52", side: THREE.DoubleSide }));
  for (const [fx, fz, fyaw] of [[-58, -46, 0.4], [62, -44, -0.5], [-64, 50, 0.8], [58, 62, -0.7]] as const) {
    const fy = terrainHeight(fx, fz);
    const fm = M4(fx, fy, fz, fyaw);
    b.add(kitBox(V(-3.4, 0, -2.4), V(3.4, 3.1, 2.4), 0), distWall, fm);
    b.add(kitQuad(V(-3.7, 3.0, 2.7), V(3.7, 3.0, 2.7), V(3.7, 5.2, 0), V(-3.7, 5.2, 0)), distRoof, fm);
    b.add(kitQuad(V(3.7, 3.0, -2.7), V(-3.7, 3.0, -2.7), V(-3.7, 5.2, 0), V(3.7, 5.2, 0)), distRoof, fm);
  }

  // 105 perimeter trees surrounding 360 deg (leaving camera vistas & road approaches clear)
  const treeKinds: FarVegKind[] = ["round", "fat", "tall", "cone"];
  for (let i = 0; i < 105; i++) {
    const a = (i / 105) * Math.PI * 2 + r() * 0.14;
    const dist = i < 38 ? 34 + r() * 22 : 56 + r() * 135;
    const tx2 = Math.cos(a) * dist;
    const tz2 = Math.sin(a) * dist;
    // Keep road corridor (|z + 5.5| < 5.5) clear
    if (Math.abs(tz2 + 5.5) < 5.5) continue;
    const ty2 = terrainHeight(tx2, tz2);
    const h = 4.8 + r() * 4.2 + (dist > 80 ? 3.2 : 0);
    addFarVeg(b, pick(treeKinds), tx2, ty2, tz2, h, i * 173 + tx2);
    if (i % 3 === 0 && dist < 85) {
      addFarVeg(b, "bush", tx2 + (r() - 0.5) * 4, ty2, tz2 + (r() - 0.5) * 4, 1.3 + r() * 0.6, i * 97);
    }
  }

  b.build(root);

  return {
    root,
    refs: {
      heroFurniture,
      saleSign,
      highwaySlab,
      innGroup,
      innSign,
      carts,
      cartWheels,
      lanternFlames,
      innGlows,
    },
  };
};
