// Real 3D Architectural Relief Builders (replaces flat quad facades with protruding window muntins,
// curtains, louvered shutters, paneled doors, corner quoins, roof eaves rafters, wainscoting & turned beds).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { beveledPlanksHD, flagstoneHD, windowGlassHD, framedArtTex, quiltedWallTex } from "./textures";

export type TwoToneFn = <T extends THREE.MeshLambertMaterial | THREE.MeshPhongMaterial>(m: T, liftK?: number) => T;

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const f32 = (a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
  const out = new Float32Array(a.count * a.itemSize);
  for (let i = 0; i < a.count; i++) {
    for (let k = 0; k < a.itemSize; k++) out[i * a.itemSize + k] = a.getComponent(i, k);
  }
  return new THREE.Float32BufferAttribute(out, a.itemSize);
};

export const kitQuad = (
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  d: THREE.Vector3,
  u1 = 1,
  v1 = 1,
  u0 = 0,
  v0 = 0,
) => {
  const g = new THREE.BufferGeometry();
  const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
  g.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((p) => [p.x, p.y, p.z]), 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 2, 3, 4, 5].flatMap(() => [n.x, n.y, n.z]), 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2));
  return g;
};

export const kitBox = (min: THREE.Vector3, max: THREE.Vector3, tile = 0, bottom = false) => {
  const [x0, y0, z0] = [min.x, min.y, min.z];
  const [x1, y1, z1] = [max.x, max.y, max.z];
  const t = (s: number) => (tile ? s / tile : 1);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const faces = [
    kitQuad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), t(w), t(h)),
    kitQuad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), t(w), t(h)),
    kitQuad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), t(d), t(h)),
    kitQuad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), t(d), t(h)),
    kitQuad(V(x0, y1, z1), V(x1, y1, z1), V(x1, y1, z0), V(x0, y1, z0), t(w), t(d)),
  ];
  if (bottom) faces.push(kitQuad(V(x0, y0, z0), V(x1, y0, z0), V(x1, y0, z1), V(x0, y0, z1), t(w), t(d)));
  return mergeGeometries(faces, false)!;
};

export class KitBatch {
  private g = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4) {
    const src = geo.index ? geo.toNonIndexed() : geo;
    const x = new THREE.BufferGeometry();
    x.setAttribute("position", f32(src.attributes.position));
    if (src.attributes.normal) x.setAttribute("normal", f32(src.attributes.normal));
    else x.computeVertexNormals();
    x.setAttribute(
      "uv",
      src.attributes.uv
        ? f32(src.attributes.uv)
        : new THREE.Float32BufferAttribute(new Float32Array(src.attributes.position.count * 2), 2),
    );
    if (m) x.applyMatrix4(m);
    const l = this.g.get(mat);
    if (l) l.push(x);
    else this.g.set(mat, [x]);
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

export type KitMatCache = {
  lam: (key: string, make: () => THREE.MeshLambertMaterialParameters) => THREE.MeshLambertMaterial;
};

export const createKitMats = (twoTone: TwoToneFn): KitMatCache => {
  const cache = new Map<string, THREE.MeshLambertMaterial>();
  return {
    lam(key, make) {
      let m = cache.get(key);
      if (!m) {
        m = twoTone(new THREE.MeshLambertMaterial(make()));
        cache.set(key, m);
      }
      return m;
    },
  };
};

const localM4 = (pos: [number, number, number], yaw = 0) =>
  new THREE.Matrix4().compose(V(...pos), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(1, 1, 1));

/** Real 3D protruding window with casing, thick sill, 3D muntin bars, reflected glass+curtains & louvered shutters. */
export function addWindow3D(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: {
    w?: number;
    h?: number;
    yaw?: number;
    trimHex?: string;
    shutterHex?: string;
    curtainHex?: string | null;
    shutters?: boolean;
  } = {},
) {
  const {
    w = 1.25,
    h = 1.35,
    yaw = 0,
    trimHex = "#f5ede0",
    shutterHex = "#5e6a9c",
    curtainHex = "#f2cdd6",
    shutters = true,
  } = opts;

  const M = localM4(pos, yaw);
  const trimM = mc.lam(`winTrim_${trimHex}`, () => ({ color: trimHex }));
  const sillM = mc.lam(`winSill_${trimHex}`, () => ({ color: "#" + new THREE.Color(trimHex).offsetHSL(0, 0, -0.05).getHexString() }));
  const glassM = mc.lam(`winGlass_${curtainHex ?? "none"}`, () => ({
    map: windowGlassHD(curtainHex ?? "none", { curtainHex }),
  }));

  const hw = w * 0.5, hh = h * 0.5;
  // Outer protruding wooden frame casing (proud +0.07m)
  b.add(kitBox(V(-hw - 0.08, hh - 0.04, 0), V(hw + 0.08, hh + 0.09, 0.09), 0, true), trimM, M);
  b.add(kitBox(V(-hw - 0.08, -hh, 0), V(-hw + 0.05, hh, 0.08), 0, true), trimM, M);
  b.add(kitBox(V(hw - 0.05, -hh, 0), V(hw + 0.08, hh, 0.08), 0, true), trimM, M);
  // Deep projecting windowsill
  b.add(kitBox(V(-hw - 0.14, -hh - 0.09, -0.02), V(hw + 0.14, -hh + 0.02, 0.16), 0, true), sillM, M);

  // Recessed sky-reflected + curtained pane
  b.add(kitQuad(V(-hw + 0.04, -hh + 0.02, 0.02), V(hw - 0.04, -hh + 0.02, 0.02), V(hw - 0.04, hh - 0.02, 0.02), V(-hw + 0.04, hh - 0.02, 0.02)), glassM, M);

  // Real 3D wooden muntin crossbars
  b.add(kitBox(V(-0.028, -hh + 0.02, 0.02), V(0.028, hh - 0.02, 0.065), 0, true), trimM, M);
  b.add(kitBox(V(-hw + 0.04, -0.025, 0.02), V(hw - 0.04, 0.025, 0.065), 0, true), trimM, M);

  if (shutters) {
    const shutM = mc.lam(`shutter_${shutterHex}`, () => ({ color: shutterHex }));
    const slatM = mc.lam(`shutterSlat_${shutterHex}`, () => ({
      color: "#" + new THREE.Color(shutterHex).offsetHSL(0, 0, -0.08).getHexString(),
    }));
    const sw = hw * 0.68;
    for (const side of [-1, 1]) {
      const sx = side * (hw + 0.08 + sw * 0.5);
      const sPivot = M.clone().multiply(localM4([sx, 0, 0.04], side * -0.14));
      b.add(kitBox(V(-sw * 0.5, -hh, -0.025), V(sw * 0.5, hh, 0.03), 0, true), shutM, sPivot);
      for (let li = -3; li <= 3; li++) {
        b.add(kitBox(V(-sw * 0.42, li * (h * 0.12) - 0.015, 0.025), V(sw * 0.42, li * (h * 0.12) + 0.015, 0.045), 0), slatM, sPivot);
      }
    }
  }
}

/** Real 3D paneled wood door with thick architrave casing, brass doorknob, iron strap hinges & stone step. */
export function addDoor3D(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: { w?: number; h?: number; yaw?: number; doorHex?: string; trimHex?: string } = {},
) {
  const { w = 1.15, h = 2.15, yaw = 0, doorHex = "#8d5634", trimHex = "#efe5d4" } = opts;
  const M = localM4(pos, yaw);
  const doorM = mc.lam(`doorWood_${doorHex}`, () => ({ map: beveledPlanksHD(doorHex, { baseHex: doorHex, vertical: true, rows: 4, cols: 2 }) }));
  const trimM = mc.lam(`doorTrim_${trimHex}`, () => ({ color: trimHex }));
  const ironM = mc.lam("kitIronDark", () => ({ color: "#433e48" })); // L* >= 25
  const brassM = mc.lam("kitBrass", () => ({ color: "#e3af46" }));
  const stoneM = mc.lam("kitStoopStone", () => ({ map: flagstoneHD("stoop") }));

  const hw = w * 0.5;
  // Thick architrave jambs & lintel
  b.add(kitBox(V(-hw - 0.10, 0, 0), V(-hw + 0.02, h + 0.08, 0.11), 0, true), trimM, M);
  b.add(kitBox(V(hw - 0.02, 0, 0), V(hw + 0.10, h + 0.08, 0.11), 0, true), trimM, M);
  b.add(kitBox(V(-hw - 0.14, h, 0), V(hw + 0.14, h + 0.14, 0.14), 0, true), trimM, M);

  // Door leaf & raised wood panels
  b.add(kitBox(V(-hw + 0.02, 0.02, 0.01), V(hw - 0.02, h, 0.06), 0, true), doorM, M);
  for (const py of [h * 0.25, h * 0.72]) {
    b.add(kitBox(V(-hw + 0.15, py - h * 0.14, 0.05), V(hw - 0.15, py + h * 0.14, 0.095), 0, true), doorM, M);
  }
  // Brass knob + backplate & 2 iron strap hinges
  b.add(kitBox(V(hw - 0.20, h * 0.44, 0.06), V(hw - 0.11, h * 0.56, 0.085), 0), brassM, M);
  b.add(new THREE.SphereGeometry(0.048, 10, 8), brassM, M.clone().multiply(localM4([hw - 0.155, h * 0.50, 0.12])));
  for (const hy of [h * 0.24, h * 0.78]) {
    b.add(kitBox(V(-hw + 0.02, hy - 0.03, 0.055), V(-hw + 0.34, hy + 0.03, 0.08), 0), ironM, M);
  }
  // Stone entrance stoop
  b.add(kitBox(V(-hw - 0.22, -0.14, 0), V(hw + 0.22, 0.04, 0.56), 1.4, true), stoneM, M);
}

/** Detailed 3D Village Building with stone base, corner trim boards, overhanging rafters, 3D windows & door. */
export function addDetailedHouse(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: {
    w?: number;
    d?: number;
    h?: number;
    yaw?: number;
    wallHex?: string;
    roofHex?: string;
    shutterHex?: string;
    trimHex?: string;
    curtainHex?: string | null;
  } = {},
) {
  const {
    w = 6.4,
    d = 4.8,
    h = 3.5,
    yaw = 0,
    wallHex = "#f2e4cc",
    roofHex = "#d37e68",
    shutterHex = "#5e6c9c",
    trimHex = "#784932",
    curtainHex = "#f2ccd8",
  } = opts;

  const M = localM4(pos, yaw);
  const hw = w * 0.5, hd = d * 0.5;
  const plinthM = mc.lam("houseStonePlinth", () => ({ map: flagstoneHD("plinth", { baseHex: "#b8aea5" }) }));
  const wallM = mc.lam(`houseWall_${wallHex}`, () => ({ color: wallHex }));
  const roofM = mc.lam(`houseRoof_${roofHex}`, () => ({
    map: beveledPlanksHD("roof_" + roofHex, { baseHex: roofHex, seamHex: "#6e3326", rows: 8, cols: 6 }),
    side: THREE.DoubleSide,
  }));
  const trimM = mc.lam(`houseTrim_${trimHex}`, () => ({ color: trimHex }));

  // Beveled stone foundation
  b.add(kitBox(V(-hw - 0.12, 0, -hd - 0.12), V(hw + 0.12, 0.42, hd + 0.12), 2, true), plinthM, M);
  // Main plaster body
  b.add(kitBox(V(-hw, 0.42, -hd), V(hw, h, hd), 0, true), wallM, M);
  // Gable end triangles
  b.add(new THREE.ExtrudeGeometry(
    new THREE.Shape([new THREE.Vector2(-hd, 0), new THREE.Vector2(hd, 0), new THREE.Vector2(0, 2.0)]),
    { depth: w, bevelEnabled: false },
  ).rotateY(Math.PI / 2).translate(-hw, h, 0), wallM, M);

  // 4 Vertical 3D timber corner trim posts
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      b.add(kitBox(V(sx * hw - 0.11, 0.42, sz * hd - 0.11), V(sx * hw + 0.11, h, sz * hd + 0.11), 0, true), trimM, M);
    }
  }

  // Overhanging pitched roof slabs + exposed under-eave rafter tails
  const ov = 0.44;
  const ridgeH = h + 2.08;
  const eaveH = h - 0.22;
  b.add(kitQuad(V(-hw - ov, eaveH, hd + ov), V(hw + ov, eaveH, hd + ov), V(hw + ov, ridgeH, 0), V(-hw - ov, ridgeH, 0), 3, 2), roofM, M);
  b.add(kitQuad(V(hw + ov, eaveH, -hd - ov), V(-hw - ov, eaveH, -hd - ov), V(-hw - ov, ridgeH, 0), V(hw + ov, ridgeH, 0), 3, 2), roofM, M);
  // Ridge beam + exposed rafter tails along front & back eaves
  b.add(kitBox(V(-hw - ov - 0.05, ridgeH - 0.06, -0.09), V(hw + ov + 0.05, ridgeH + 0.12, 0.09), 0, true), trimM, M);
  for (let rx = -hw + 0.35; rx <= hw - 0.3; rx += 0.95) {
    b.add(kitBox(V(rx - 0.05, eaveH - 0.08, hd - 0.05), V(rx + 0.05, eaveH + 0.05, hd + ov - 0.05), 0), trimM, M);
    b.add(kitBox(V(rx - 0.05, eaveH - 0.08, -hd - ov + 0.05), V(rx + 0.05, eaveH + 0.05, -hd + 0.05), 0), trimM, M);
  }
  // Stone chimney
  b.add(kitBox(V(hw * 0.42, h + 0.75, -0.45), V(hw * 0.42 + 0.72, ridgeH + 0.75, 0.25), 1.5, true), plinthM, M);
  b.add(kitBox(V(hw * 0.42 - 0.07, ridgeH + 0.72, -0.52), V(hw * 0.42 + 0.79, ridgeH + 0.88, 0.32), 1, true), trimM, M);

  // Front (+Z) 3D Door & Flanking 3D Windows + Shutters + Curtains
  const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => {
    const p = V(lx, ly, lz).applyMatrix4(M);
    return [p.x, p.y, p.z];
  };
  addDoor3D(b, mc, toWorld(-w * 0.22, 0.42, hd), { yaw, w: 1.15, h: 2.15 });
  addWindow3D(b, mc, toWorld(w * 0.22, 1.85, hd), { yaw, w: 1.25, h: 1.25, shutterHex, curtainHex });
  // Side (+X / -X) 3D Windows
  addWindow3D(b, mc, toWorld(hw, 1.85, 0), { yaw: yaw + Math.PI / 2, w: 1.2, h: 1.25, shutterHex, curtainHex });
  addWindow3D(b, mc, toWorld(-hw, 1.85, 0), { yaw: yaw - Math.PI / 2, w: 1.2, h: 1.25, shutterHex, curtainHex });
}

/** Room Interior Trim: baseboards, waist wainscoting, ceiling rafters, framed wall art & wooden wall shelf. */
export function addRoomInteriorTrim(
  b: KitBatch,
  mc: KitMatCache,
  bounds: { x0: number; x1: number; yFloor: number; yEave: number; z0: number; z1: number; skipWestDoor?: boolean },
  opts: { wainscotHex?: string; trimHex?: string; quiltedWallHex?: string } = {},
) {
  const { x0, x1, yFloor, yEave, z0, z1, skipWestDoor = true } = bounds;
  const { wainscotHex = "#b97b4c", trimHex = "#784930", quiltedWallHex } = opts;

  const wainsM = mc.lam(`wains_${wainscotHex}`, () => ({
    map: beveledPlanksHD("wains", { baseHex: wainscotHex, vertical: true, rows: 12, cols: 2 }),
  }));
  const trimM = mc.lam(`roomTrim_${trimHex}`, () => ({ color: trimHex }));

  // Baseboards (h=0.16) & Waist Chair-rail Wainscoting (y=0.16..1.10) around North, East, and partial South/West walls
  b.add(kitBox(V(x0, yFloor, z0), V(x1, yFloor + 1.08, z0 + 0.08), 1), wainsM);
  b.add(kitBox(V(x0, yFloor + 1.06, z0), V(x1, yFloor + 1.14, z0 + 0.12), 0), trimM);
  b.add(kitBox(V(x1 - 0.08, yFloor, z0), V(x1, yFloor + 1.08, z1), 1), wainsM);
  b.add(kitBox(V(x1 - 0.12, yFloor + 1.06, z0), V(x1, yFloor + 1.14, z1), 0), trimM);
  if (!skipWestDoor) {
    b.add(kitBox(V(x0, yFloor, z0), V(x0 + 0.08, yFloor + 1.08, z1), 1), wainsM);
  }
  b.add(kitBox(V(x0, yFloor, z0), V(x1, yFloor + 0.16, z0 + 0.11), 0), trimM);
  b.add(kitBox(V(x1 - 0.11, yFloor, z0), V(x1, yFloor + 0.16, z1), 0), trimM);

  // Optional rich damask quilted upper wall panel on North wall (`short02_0180` look)
  if (quiltedWallHex) {
    const qm = mc.lam(`qWall_${quiltedWallHex}`, () => ({ map: quiltedWallTex("room", quiltedWallHex) }));
    b.add(kitQuad(V(x0 + 0.1, yFloor + 1.14, z0 + 0.09), V(x1 - 0.1, yFloor + 1.14, z0 + 0.09), V(x1 - 0.1, yEave, z0 + 0.09), V(x0 + 0.1, yEave, z0 + 0.09)), qm);
  }

  // Framed wall picture (`short05_0180`, `short02_0180`) on North wall
  const cx = (x0 + x1) * 0.5;
  const artM = mc.lam("roomFramedArt", () => ({ map: framedArtTex("home", "home!") }));
  b.add(kitBox(V(cx - 0.62, yFloor + 1.52, z0 + 0.08), V(cx + 0.62, yFloor + 2.38, z0 + 0.14), 0, true), trimM);
  b.add(kitQuad(V(cx - 0.52, yFloor + 1.62, z0 + 0.145), V(cx + 0.52, yFloor + 1.62, z0 + 0.145), V(cx + 0.52, yFloor + 2.28, z0 + 0.145), V(cx - 0.52, yFloor + 2.28, z0 + 0.145)), artM);

  // Floating timber shelf with brackets on East wall
  const sz = (z0 + z1) * 0.5;
  b.add(kitBox(V(x1 - 0.42, yFloor + 1.66, sz - 0.85), V(x1 - 0.08, yFloor + 1.74, sz + 0.85), 0, true), trimM);
  for (const bz of [sz - 0.65, sz + 0.65]) {
    b.add(kitBox(V(x1 - 0.34, yFloor + 1.48, bz - 0.04), V(x1 - 0.08, yFloor + 1.66, bz + 0.04), 0), trimM);
  }
}

/** Detailed Bed with turned corner posts & sphere finials, blanket fold & dual pillows (`short07_sheet` look). */
export function addDetailedBed(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: { yaw?: number; frameHex?: string; quiltHex?: string } = {},
) {
  const { yaw = 0, frameHex = "#9f643c", quiltHex = "#c95b4e" } = opts;
  const M = localM4(pos, yaw);
  const frameM = mc.lam(`bedFrame_${frameHex}`, () => ({ map: beveledPlanksHD("bed_" + frameHex, { baseHex: frameHex, rows: 6, cols: 2 }) }));
  const finialM = mc.lam(`bedPost_${frameHex}`, () => ({ color: "#784628" }));
  const linenM = mc.lam("bedLinenWarm", () => ({ color: "#f6efe2" }));
  const quiltM = mc.lam(`bedQuilt_${quiltHex}`, () => ({ color: quiltHex }));

  // Side rails & turned corner posts + spherical finials
  b.add(kitBox(V(-0.95, 0.18, -0.72), V(0.95, 0.46, 0.72), 1.2, true), frameM, M);
  b.add(kitBox(V(0.88, 0.46, -0.74), V(1.02, 1.24, 0.74), 1.0, true), frameM, M); // headboard
  b.add(kitBox(V(-1.02, 0.46, -0.74), V(-0.90, 0.80, 0.74), 1.0, true), frameM, M); // footboard
  for (const [px, ph] of [[0.96, 1.38], [-0.96, 0.94]] as const) {
    for (const pz of [-0.74, 0.74]) {
      b.add(new THREE.CylinderGeometry(0.055, 0.065, ph, 10).translate(px, ph * 0.5, pz), finialM, M);
      b.add(new THREE.SphereGeometry(0.085, 10, 8), finialM, M.clone().multiply(localM4([px, ph + 0.04, pz])));
    }
  }
  // Mattress, soft top-fold blanket cuff & twin pillows
  b.add(kitBox(V(-0.88, 0.46, -0.64), V(0.86, 0.64, 0.64), 0, true), linenM, M);
  b.add(kitBox(V(-0.90, 0.47, -0.68), V(0.42, 0.69, 0.68), 0, true), quiltM, M);
  b.add(kitBox(V(0.32, 0.67, -0.69), V(0.46, 0.73, 0.69), 0, true), linenM, M);
  for (const pz of [-0.25, 0.25]) {
    b.add(new THREE.SphereGeometry(0.28, 12, 8), linenM, M.clone().multiply(new THREE.Matrix4().compose(V(0.66, 0.68, pz), new THREE.Quaternion(), V(0.85, 0.42, 1.15))));
  }
}
