/**
 * Shared 3D Material, Realism Kit & World-Building Primitives for `ancestors`.
 * Reuses `src/shared/kit/` cleanly (`addDetailedHouse`, `addWindow3D`, `addDoor3D`, `addRoomInteriorTrim`,
 * `addDetailedBed`, `addForkedTree`, `addRivetedCrate`, `addBookProp`, `addDeskClutter`)
 * wrapped inside `twoTone()` cel shading with strict `L* >= 18` dark headroom.
 */
import * as THREE from "three";
import {
  KitBatch,
  KitMatCache,
  createKitMats,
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
} from "../../../../src/shared/kit";
import { twoTone } from "./shade";

export {
  KitBatch,
  createKitMats,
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
};
export type { KitMatCache };

const matCache = new Map<string, THREE.Material>();

export const lam = (key: string, make: () => THREE.MeshLambertMaterialParameters): THREE.MeshLambertMaterial => {
  let m = matCache.get(key) as THREE.MeshLambertMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshLambertMaterial(make()));
    matCache.set(key, m);
  }
  return m;
};

export const lamPhong = (key: string, make: () => THREE.MeshPhongMaterialParameters, liftK = 0.28): THREE.MeshPhongMaterial => {
  let m = matCache.get(key) as THREE.MeshPhongMaterial | undefined;
  if (!m) {
    m = twoTone(new THREE.MeshPhongMaterial(make()), liftK);
    matCache.set(key, m);
  }
  return m;
};

export const getKitMats = (): KitMatCache => createKitMats(twoTone);

export const box = (
  parent: THREE.Object3D,
  w: number, h: number, d: number,
  mat: THREE.Material,
  x: number, y: number, z: number,
  ry = 0, rx = 0, rz = 0,
  castShadow = true, receiveShadow = true
): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = castShadow;
  m.receiveShadow = receiveShadow;
  parent.add(m);
  return m;
};

export const cyl = (
  parent: THREE.Object3D,
  rt: number, rb: number, h: number,
  mat: THREE.Material,
  x: number, y: number, z: number,
  rx = 0, rz = 0, seg = 14
): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, 0, rz);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

export const groundDisc = (
  parent: THREE.Object3D,
  radius: number,
  mat: THREE.Material,
  y = 0
): THREE.Mesh => {
  const m = new THREE.Mesh(new THREE.CircleGeometry(radius, 64), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = y;
  m.receiveShadow = true;
  parent.add(m);
  return m;
};

/** Grounded 360-deg horizon hill ring (equator base set cleanly below horizon at y <= -2.0). */
export const addHorizonHills = (
  parent: THREE.Object3D,
  color: string,
  radius = 120,
  heightScale = 0.24,
  count = 14,
  seed = 11
): void => {
  const mat = lam(`hills_${color}`, () => ({ color }));
  const geo = new THREE.SphereGeometry(26, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + ((i % 3) - 1) * 0.11;
    const dist = radius + ((i * 17 + seed) % 24);
    const sx = 1.2 + ((i * 7) % 5) * 0.18;
    const sy = heightScale + ((i * 5) % 4) * 0.05;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(Math.cos(a) * dist, -2.5, Math.sin(a) * dist);
    m.scale.set(sx, sy, sx);
    m.receiveShadow = true;
    parent.add(m);
  }
};

/** Sculpted Campfire Hearth: cooking tripod + iron cauldron, charred logs & warm organic ember stones (zero sharp cones!). */
export const addCampfire = (
  parent: THREE.Object3D,
  x: number, y: number, z: number,
  scale = 1.0
): { flames: THREE.Mesh[]; light: THREE.PointLight } => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  parent.add(g);

  const stoneM = lam("camp_stone", () => ({ color: "#8c8276" }));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 2) * 0.04, 1), stoneM);
    rock.position.set(Math.cos(a) * 0.68, 0.11, Math.sin(a) * 0.68);
    rock.scale.set(1.22, 0.72, 1.02);
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);
  }

  const ashM = lam("camp_ash", () => ({ color: "#4e3f3a" }));
  const bed = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 0.07, 16), ashM);
  bed.position.y = 0.035;
  bed.receiveShadow = true;
  g.add(bed);

  const logM = lam("camp_log", () => ({ color: "#68442c" }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI + 0.25;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 1.02, 8), logM);
    log.position.set(Math.cos(a) * 0.14, 0.17, Math.sin(a) * 0.14);
    log.rotation.set(0.32 * Math.sin(a), a, Math.PI / 2 - 0.22);
    log.castShadow = true;
    g.add(log);
  }

  // Timber cooking tripod + cast-iron pot suspended gently over glowing embers
  const poleM = lam("camp_tripod", () => ({ color: "#784d2e" }));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 1.95, 7), poleM);
    p.position.set(Math.cos(a) * 0.52, 0.88, Math.sin(a) * 0.52);
    p.lookAt(0, 1.78, 0);
    p.rotateX(Math.PI / 2);
    p.castShadow = true;
    g.add(p);
  }
  cyl(g, 0.018, 0.018, 0.65, lam("camp_rope", () => ({ color: "#c29c64" })), 0, 1.38, 0, 0, 0, 6);
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.27, 14, 10), lam("camp_pot", () => ({ color: "#444854" })));
  pot.position.set(0, 0.96, 0);
  pot.scale.set(1.08, 0.85, 1.08);
  pot.castShadow = true;
  g.add(pot);

  // Soft layered glowing ember orbs instead of boxy pyramid cones
  const flames: THREE.Mesh[] = [];
  const fData: [number, number, number, string, number][] = [
    [0, 0.26, 0, "#ff7824", 0.24],
    [-0.14, 0.24, 0.10, "#ffaa2b", 0.19],
    [0.14, 0.25, -0.08, "#ff922b", 0.18],
    [0, 0.36, 0.04, "#ffe078", 0.15],
  ];
  for (const [fx, fy, fz, col, rad] of fData) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(rad, 10, 8), new THREE.MeshBasicMaterial({ color: col }));
    orb.position.set(fx, fy, fz);
    orb.scale.set(1.0, 1.45, 1.0);
    g.add(orb);
    flames.push(orb);
  }

  const light = new THREE.PointLight("#ff9e42", 4.6, 12, 1.35);
  light.position.set(0, 0.72, 0);
  g.add(light);
  return { flames, light };
};

/** Multi-blade organic botanical grass or crop tuft (replaces all geometric pyramids!). */
export const addBotanicalClump = (
  parent: THREE.Object3D,
  x: number, y: number, z: number,
  colorHex = "#639c44",
  tipHex = "#8bc45a",
  scale = 1.0,
  withBerries = false
): void => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  parent.add(g);

  const leafLow = lam(`leaf_b_${colorHex}`, () => ({ color: colorHex }));
  const leafTop = lam(`leaf_t_${tipHex}`, () => ({ color: tipHex }));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + (x * 0.3);
    const lean = 0.28 + (i % 2) * 0.18;
    const h = 0.52 + (i % 3) * 0.14;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, h, 0.045), i % 2 === 0 ? leafLow : leafTop);
    blade.position.set(Math.cos(a) * 0.16, h * 0.45, Math.sin(a) * 0.16);
    blade.rotation.set(lean * Math.sin(a), a, -lean * Math.cos(a));
    blade.castShadow = true;
    blade.receiveShadow = true;
    g.add(blade);
  }
  if (withBerries) {
    const bm = lam("clump_berry", () => ({ color: "#d6453a" }));
    for (let j = 0; j < 4; j++) {
      const a = j * 1.6;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), bm);
      b.position.set(Math.cos(a) * 0.24, 0.38 + (j % 2) * 0.12, Math.sin(a) * 0.24);
      g.add(b);
    }
  }
};

/** Natural multi-rock boulder cluster with grass tufts nestled at base. */
export const addRockCluster = (
  parent: THREE.Object3D,
  x: number, y: number, z: number,
  rockHex = "#9c8770",
  scale = 1.0
): void => {
  const rMat = lam(`rock_${rockHex}`, () => ({ color: rockHex }));
  const parts: [number, number, number, number, number][] = [
    [0, 0.32, 0, 0.65, 0.46],
    [0.48, 0.20, 0.25, 0.40, 0.30],
    [-0.42, 0.18, -0.20, 0.36, 0.26],
  ];
  for (const [rx, ry, rz, sx, sy] of parts) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), rMat);
    m.position.set(x + rx * scale, y + ry * scale, z + rz * scale);
    m.scale.set(sx * scale, sy * scale, sx * 0.88 * scale);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
  }
};

/** Prehistoric ribbed timber shelter with beveled thatch/hide canopy, ridge lashing & stacked firewood. */
export const addHideShelter = (
  parent: THREE.Object3D,
  x: number, y: number, z: number,
  ry = 0, scale = 1.0
): void => {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.scale.setScalar(scale);
  parent.add(g);

  const poleM = lam("shelter_pole", () => ({ color: "#784d2d" }));
  const hideTex = beveledPlanksHD("hide_thatch", { baseHex: "#c99660", seamHex: "#6e4628", rows: 8, cols: 3, repeat: [2, 2] });
  const hideM = lam("shelter_hide", () => ({ map: hideTex, side: THREE.DoubleSide }));
  const furM = lam("shelter_fur", () => ({ color: "#ad7444" }));

  for (const sx of [-1.45, 0, 1.45]) {
    cyl(g, 0.06, 0.08, 2.75, poleM, sx, 1.15, -0.35, -0.42, 0, 7);
    cyl(g, 0.06, 0.08, 2.40, poleM, sx, 0.95, 0.75, 0.48, 0, 7);
  }
  cyl(g, 0.07, 0.07, 3.35, poleM, 0, 2.18, 0.15, 0, Math.PI / 2, 7);

  // Overlapping beveled timber/hide roof slopes + stacked firewood beside shelter
  box(g, 3.20, 0.10, 2.20, hideM, 0, 1.48, -0.45, 0, -0.58, 0);
  box(g, 3.00, 0.10, 1.65, hideM, 0, 1.64, 0.55, 0, 0.55, 0);
  box(g, 1.75, 0.06, 2.15, furM, 0, 0.03, 0.1);
  for (let row = 0; row < 2; row++) {
    for (let li = 0; li < 3 - row; li++) {
      cyl(g, 0.09, 0.09, 0.85, poleM, 1.85 + (li + row * 0.5) * 0.19, 0.10 + row * 0.15, -0.2, Math.PI / 2, 0, 7);
    }
  }
};
