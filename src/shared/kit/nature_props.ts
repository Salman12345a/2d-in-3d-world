// Organic Multi-Branch Foliage, Hero Stenciled & Riveted Props, Books/Clutter, and GLB TwoTone Bridge.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { KitBatch, KitMatCache, TwoToneFn, kitBox, kitQuad } from "./arch";
import { beveledPlanksHD, kitRng, openBookTex, stencilSignTex } from "./textures";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

const segMat = (a: THREE.Vector3, b: THREE.Vector3) => {
  const dir = b.clone().sub(a);
  const len = dir.length() || 1e-4;
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dir.normalize());
  return { m: new THREE.Matrix4().compose(mid, q, V(1, len, 1)), len };
};

const posM = (x: number, y: number, z: number, yaw = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), yaw), V(sx, sy, sz));

/** Multi-branch forked tree with asymmetric upper-lit / lower-shaded clustered leaf canopy & root tufts. */
export function addForkedTree(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: { height?: number; seed?: number; withApples?: boolean } = {},
) {
  const { height = 5.4, seed = 42, withApples = false } = opts;
  const r = kitRng(seed);
  const s = height / 5.4;

  const barkM = mc.lam("kitBark", () => ({ color: "#8c5b3b" }));
  const rootRockM = mc.lam("kitRootRock", () => ({ color: "#aba298" }));
  const leafTopM = mc.lam("kitLeafSun", () => ({ color: "#7fc15a" }));
  const leafMidM = mc.lam("kitLeafMid", () => ({ color: "#62a349" }));
  const leafLowM = mc.lam("kitLeafShade", () => ({ color: "#4d873f" }));

  const base = V(...pos);
  const forkBase = V(pos[0] + (r() - 0.5) * 0.14 * s, pos[1] + 2.15 * s, pos[2] + (r() - 0.5) * 0.14 * s);

  // Main tapered bark trunk (`height = 1.0` inside CylinderGeometry so segMat scales cleanly!)
  const { m: tm } = segMat(base.clone().add(V(0, -0.08, 0)), forkBase);
  b.add(new THREE.CylinderGeometry(0.20 * s, 0.34 * s, 1.0, 10), barkM, tm);

  // Exposed root buttress flares & small moss boulders
  for (let ri = 0; ri < 3; ri++) {
    const a = (ri / 3) * Math.PI * 2 + r() * 0.5;
    const pOut = V(pos[0] + Math.cos(a) * 0.42 * s, pos[1] + 0.04, pos[2] + Math.sin(a) * 0.42 * s);
    const pIn = V(pos[0] + Math.cos(a) * 0.14 * s, pos[1] + 0.55 * s, pos[2] + Math.sin(a) * 0.14 * s);
    b.add(new THREE.CylinderGeometry(0.08 * s, 0.14 * s, 1.0, 7), barkM, segMat(pOut, pIn).m);
    if (ri === 0) {
      b.add(new THREE.DodecahedronGeometry(0.24 * s, 1), rootRockM, posM(pos[0] - Math.cos(a) * 0.36 * s, pos[1] + 0.10, pos[2] - Math.sin(a) * 0.36 * s, r(), 1.2, 0.7, 1.0));
    }
  }

  // 4 organic forked branches rising to asymmetric canopy sub-crowns
  const puffGeo = new THREE.SphereGeometry(1, 14, 10);
  const branches: [number, number, number, number][] = [
    [0.0, 1.85, 0.0, 1.38],
    [-0.95, 1.35, 0.55, 1.05],
    [0.98, 1.42, 0.48, 1.08],
    [0.08, 1.28, -0.96, 1.02],
  ];
  for (let bi = 0; bi < branches.length; bi++) {
    const [bx, by, bz, cr] = branches[bi];
    const yaw = r() * 0.4 - 0.2;
    const tip = V(
      forkBase.x + (bx * Math.cos(yaw) - bz * Math.sin(yaw)) * s,
      forkBase.y + by * s,
      forkBase.z + (bz * Math.cos(yaw) + bx * Math.sin(yaw)) * s,
    );
    b.add(new THREE.CylinderGeometry(0.09 * s, 0.17 * s, 1.0, 8), barkM, segMat(forkBase, tip).m);

    // 3 overlapping organic leaf tufts around branch tip (upper sunlit crown, mid body, cooler underside)
    b.add(puffGeo, leafLowM, posM(tip.x, tip.y - 0.22 * cr * s, tip.z, r(), cr * 1.15 * s, cr * 0.76 * s, cr * 1.12 * s));
    b.add(puffGeo, leafMidM, posM(tip.x + (r() - 0.5) * 0.3 * s, tip.y + 0.06 * cr * s, tip.z + (r() - 0.5) * 0.3 * s, r(), cr * 1.08 * s, cr * 0.90 * s, cr * 1.04 * s));
    b.add(puffGeo, leafTopM, posM(tip.x + 0.12 * s, tip.y + 0.42 * cr * s, tip.z - 0.10 * s, r(), cr * 0.88 * s, cr * 0.74 * s, cr * 0.86 * s));
  }

  if (withApples) {
    const appleM = mc.lam("kitAppleRed", () => ({ color: "#e0483d" }));
    const aGeo = new THREE.SphereGeometry(0.11 * s, 9, 7);
    for (let ai = 0; ai < 7; ai++) {
      const aa = (ai / 7) * Math.PI * 2 + r() * 0.3;
      b.add(aGeo, appleM, posM(forkBase.x + Math.cos(aa) * 1.35 * s, forkBase.y + (0.85 + r() * 1.1) * s, forkBase.z + Math.sin(aa) * 1.35 * s));
    }
  }
}

/** Stenciled Hero Crate with iron corner L-brackets, 3D rivets & straw wisps (`short12_0180` signature!). */
export function addRivetedCrate(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: {
    size?: number;
    yaw?: number;
    label?: string;
    subline?: string;
    woodHex?: string;
    withStraw?: boolean;
  } = {},
) {
  const {
    size = 0.84,
    yaw = 0,
    label = "SUPPLIES",
    subline = "HANDLE WITH CARE",
    woodHex = "#d89a56",
    withStraw = true,
  } = opts;

  const h = size * 0.5;
  const M = posM(pos[0], pos[1], pos[2], yaw);
  const plankM = mc.lam(`crateWood_${woodHex}`, () => ({ map: beveledPlanksHD("crate_" + woodHex, { baseHex: woodHex, rows: 4, cols: 2 }) }));
  const stencilM = mc.lam(`crateStencil_${label}`, () => ({ map: stencilSignTex("cr_" + label, label, subline, { bgHex: woodHex }) }));
  const ironM = mc.lam("crateIron", () => ({ color: "#3b3a44" })); // >= L* 22
  const rivetM = mc.lam("crateRivet", () => ({ color: "#b6bcc8" }));
  const strawM = mc.lam("crateStraw", () => ({ color: "#efd074" }));

  // Core wooden crate body & recessed plank rim
  b.add(kitBox(V(-h, 0, -h), V(h, size, h), 0.9, true), plankM, M);
  // Stenciled front (+Z) & back (-Z) signage panels slightly recessed/framed
  b.add(kitQuad(V(-h + 0.06, 0.12, h + 0.005), V(h - 0.06, 0.12, h + 0.005), V(h - 0.06, size - 0.12, h + 0.005), V(-h + 0.06, size - 0.12, h + 0.005)), stencilM, M);
  b.add(kitQuad(V(h - 0.06, 0.12, -h - 0.005), V(-h + 0.06, 0.12, -h - 0.005), V(-h + 0.06, size - 0.12, -h - 0.005), V(h - 0.06, size - 0.12, -h - 0.005)), stencilM, M);

  // Dark cast-iron corner brackets + shiny 3D dome rivets
  const bw = size * 0.16;
  const rivGeo = new THREE.SphereGeometry(0.018, 7, 6);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      for (const y0 of [0, size - bw]) {
        b.add(kitBox(V(sx * h - (sx > 0 ? bw : 0.018), y0, sz * h - (sz > 0 ? bw : 0.018)), V(sx * h + (sx < 0 ? bw : 0.018), y0 + bw, sz * h + (sz < 0 ? bw : 0.018)), 0), ironM, M);
        const rx = sx * (h - bw * 0.45);
        const rz = sz * (h + 0.018);
        b.add(rivGeo, rivetM, M.clone().multiply(posM(rx, y0 + bw * 0.5, rz)));
      }
    }
  }

  // Slightly ajar wooden lid + golden straw wisps sticking out (`short12_0180` detail!)
  const lidM = M.clone().multiply(posM(0, size + 0.03, 0, 0.08));
  b.add(kitBox(V(-h - 0.02, 0, -h - 0.02), V(h + 0.02, 0.06, h + 0.02), 0.9, true), plankM, lidM);
  if (withStraw) {
    const r = kitRng(label.length * 31);
    for (let si = 0; si < 12; si++) {
      const sx = -h * 0.78 + (si / 11) * size * 0.78;
      const wM = M.clone().multiply(posM(sx, size - 0.02, h + 0.01, (r() - 0.5) * 0.6));
      b.add(kitBox(V(-0.01, -0.14 - r() * 0.06, -0.01), V(0.01, 0.04, 0.04 + r() * 0.04), 0), strawM, wM);
    }
  }
}

/** Multi-part Leather-Bound Books (stack of closed books OR open storybook spread with bookmark ribbon). */
export function addBookProp(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: { open?: boolean; yaw?: number; title?: string; coverHex?: string } = {},
) {
  const { open = false, yaw = 0, title = "ACCOUNT LEDGER", coverHex = "#8c352d" } = opts;
  const M = posM(pos[0], pos[1], pos[2], yaw);
  const coverM = mc.lam(`bookCover_${coverHex}`, () => ({ color: coverHex }));
  const spineB = mc.lam("bookGoldRib", () => ({ color: "#e5b84b" }));
  const paperM = mc.lam(`bookPaper_${title}`, () => ({ map: openBookTex(title, title) }));
  const edgeM = mc.lam("bookEdgeCream", () => ({ color: "#eadec6" }));

  if (open) {
    // Open angled book covers + twin sloped page blocks + red bookmark ribbon
    b.add(kitBox(V(-0.24, 0, -0.17), V(0.24, 0.018, 0.17), 0, true), coverM, M);
    b.add(kitBox(V(-0.22, 0.018, -0.155), V(0.22, 0.048, 0.155), 0), edgeM, M);
    b.add(kitQuad(V(-0.22, 0.052, 0.155), V(0.22, 0.052, 0.155), V(0.22, 0.052, -0.155), V(-0.22, 0.052, -0.155)), paperM, M);
    b.add(kitBox(V(-0.012, 0.053, 0.02), V(0.012, 0.056, 0.21), 0), mc.lam("bookRibbon", () => ({ color: "#c93838" })), M);
  } else {
    // Tidy stack of 3 colored leather books with gilt spine bands
    const cols = [coverHex, "#3c5f82", "#4e7a52"];
    for (let i = 0; i < 3; i++) {
      const cy = i * 0.058;
      const cm = M.clone().multiply(posM((i - 1) * 0.01, cy, 0, (i - 1) * 0.14));
      const cv = mc.lam(`bookStack_${cols[i]}`, () => ({ color: cols[i] }));
      b.add(kitBox(V(-0.14, 0, -0.19), V(0.14, 0.052, 0.19), 0, true), cv, cm);
      b.add(kitBox(V(-0.13, 0.008, -0.18), V(0.13, 0.044, 0.18), 0), edgeM, cm);
      b.add(kitBox(V(-0.145, 0.01, -0.14), V(-0.135, 0.042, -0.11), 0), spineB, cm);
      b.add(kitBox(V(-0.145, 0.01, 0.11), V(-0.135, 0.042, 0.14), 0), spineB, cm);
    }
  }
}

/** Counter/Floor Storytelling Clutter: labeled bottle, scattered bills/papers, inkpot (`short02_0180` look). */
export function addDeskClutter(
  b: KitBatch,
  mc: KitMatCache,
  pos: [number, number, number],
  opts: { radius?: number; seed?: number; withBottle?: boolean } = {},
) {
  const { radius = 0.65, seed = 99, withBottle = true } = opts;
  const r = kitRng(seed);
  const paperM = mc.lam("clutterPaper", () => ({ color: "#f6efe0", side: THREE.DoubleSide }));
  const pinkBillM = mc.lam("clutterPinkNote", () => ({ color: "#f0d3c6", side: THREE.DoubleSide }));

  for (let i = 0; i < 6; i++) {
    const a = r() * Math.PI * 2;
    const d = (0.2 + r() * 0.8) * radius;
    const pm = posM(pos[0] + Math.cos(a) * d, pos[1] + 0.006 + i * 0.002, pos[2] + Math.sin(a) * d, r() * Math.PI);
    b.add(kitQuad(V(-0.08, 0, -0.11), V(0.08, 0, -0.11), V(0.08, 0, 0.11), V(-0.08, 0, 0.11)), i % 3 === 0 ? pinkBillM : paperM, pm);
  }

  if (withBottle) {
    const glassM = mc.lam("clutterBottleGlass", () => ({ color: "#728c64" }));
    const labelM = mc.lam("clutterBottleLabel", () => ({ color: "#f2e7cf" }));
    const bx = pos[0] + 0.18, by = pos[1], bz = pos[2] - 0.12;
    b.add(new THREE.CylinderGeometry(0.055, 0.058, 0.18, 12), glassM, posM(bx, by + 0.09, bz));
    b.add(new THREE.CylinderGeometry(0.058, 0.058, 0.085, 12), labelM, posM(bx, by + 0.095, bz));
    b.add(new THREE.CylinderGeometry(0.022, 0.032, 0.08, 10), glassM, posM(bx, by + 0.21, bz));
    b.add(new THREE.CylinderGeometry(0.024, 0.022, 0.03, 8), mc.lam("cork", () => ({ color: "#c28e5c" })), posM(bx, by + 0.26, bz));
  }
}

/**
 * External `.glb` Two-Tone Bridge (`toLambert`):
 * Loads any stylized `.glb` world or hero prop kit via GLTFLoader, converts PBR Standard materials
 * cleanly to the active video's `twoTone` cel shader (clamping dark albedos >= L* 18), and tags
 * glass/water nodes onto `noInkLayer` (`NOINK = 3`).
 */
export async function loadGlbTwoTone(
  url: string,
  twoTone: TwoToneFn,
  opts: { noInkLayer?: number; darkFloorLuma?: number; onBeforeMaterial?: (mat: THREE.MeshLambertMaterial, srcName: string) => void } = {},
): Promise<{ scene: THREE.Group; findPart: (nameSubstr: string) => THREE.Object3D | null }> {
  const { noInkLayer = 3, darkFloorLuma = 0.028, onBeforeMaterial } = opts;
  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync(url);
  const converted = new Map<string, THREE.Material>();

  gltf.scene.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const srcMat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    const isTrans =
      !!(srcMat && "transparent" in srcMat && (srcMat as THREE.Material).transparent) ||
      /glass|water|sky|window/i.test(obj.name + " " + (srcMat?.name ?? ""));
    if (isTrans) {
      obj.layers.set(noInkLayer);
      obj.castShadow = false;
    }

    const cacheKey = srcMat?.uuid ?? obj.uuid;
    let outMat = converted.get(cacheKey);
    if (!outMat) {
      const s = srcMat as THREE.MeshStandardMaterial | undefined;
      const col = s?.color ? s.color.clone() : new THREE.Color("#ffffff");
      // Lift crushed black/near-black materials safely to L* >= 18 floor
      const lum = 0.2126 * col.r + 0.7152 * col.g + 0.0722 * col.b;
      if (lum < darkFloorLuma) {
        const lift = darkFloorLuma - lum;
        col.offsetHSL(0, 0, Math.min(0.18, lift * 1.4));
        col.setRGB(Math.max(col.r, 0.03), Math.max(col.g, 0.018), Math.max(col.b, 0.022));
      }
      const lam = twoTone(
        new THREE.MeshLambertMaterial({
          color: col,
          map: s?.map ?? null,
          side: s?.side ?? THREE.FrontSide,
          transparent: s?.transparent ?? false,
          opacity: s?.opacity ?? 1.0,
          alphaTest: s?.alphaTest ?? 0,
        }),
      );
      if (onBeforeMaterial) onBeforeMaterial(lam, srcMat?.name ?? obj.name);
      converted.set(cacheKey, lam);
      outMat = lam;
    }
    obj.material = outMat;
  });

  return {
    scene: gltf.scene,
    findPart(nameSubstr: string) {
      let found: THREE.Object3D | null = null;
      const needle = nameSubstr.toLowerCase();
      gltf.scene.traverse((o) => {
        if (!found && o.name.toLowerCase().includes(needle)) found = o;
      });
      return found;
    },
  };
}
