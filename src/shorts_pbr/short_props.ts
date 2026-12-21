/**
 * Upgraded Shorts Modeled Hero Props & Clutter / Imperfection Kit (`src/shorts_pbr/short_props.ts`).
 * Built on RoundedBoxGeometry (`pbrBox`), MeshPhysicalMaterial (`pbrGlass`, `pbrFabric`, `pbrLacquer`, `pbrGold`),
 * real SpotLights + light cones, and asymmetric clutter helpers so no scene feels sterile or boxy.
 */
import * as THREE from "three";
import {
  addLightCone,
  addPbrPointLight,
  addPbrSpotLight,
  deformClothMound,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrChrome,
  pbrCyl,
  pbrEmissiveSign,
  pbrFabric,
  pbrGlass,
  pbrGold,
  pbrLacquer,
  pbrStd,
  tagRenderLayer,
} from "../longform/pbr_base/pbr_kit";

export const SHORT_FPS = 30;
export const SHORT_W = 1440;
export const SHORT_H = 2560;

/** Simple deterministic PRNG for organic clutter placement. */
export function makeRng(seed: number): () => number {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Framed picture / shop sign / notice with optional natural crooked hang (`tiltDeg`). */
export function addCrookedFrame(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  ry: number,
  tiltDeg: number,
  drawArt: (g: CanvasRenderingContext2D, cw: number, ch: number) => void,
  frameHex = "#4f321e",
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(0, ry, THREE.MathUtils.degToRad(tiltDeg));
  const frameMat = pbrLacquer(frameHex, { roughness: 0.42, clearcoat: 0.55 });
  const rim = 0.045;
  pbrBox(g, w + rim * 2, rim, 0.055, frameMat, 0, h * 0.5 + rim * 0.5, 0, { radius: 0.012 });
  pbrBox(g, w + rim * 2, rim, 0.055, frameMat, 0, -h * 0.5 - rim * 0.5, 0, { radius: 0.012 });
  pbrBox(g, rim, h, 0.055, frameMat, -w * 0.5 - rim * 0.5, 0, 0, { radius: 0.012 });
  pbrBox(g, rim, h, 0.055, frameMat, w * 0.5 + rim * 0.5, 0, 0, { radius: 0.012 });
  const artTex = makeCanvasTex(512, Math.max(128, Math.round(512 * (h / w))), drawArt);
  const art = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    pbrStd("#ffffff", { map: artTex, roughness: 0.68 }),
  );
  art.position.set(0, 0, 0.008);
  art.receiveShadow = true;
  g.add(art);
  // Thin protective glass pane over artwork
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), pbrGlass("#eef6ff", { opacity: 0.16, roughness: 0.12 }));
  glass.position.set(0, 0, 0.022);
  g.add(glass);
  parent.add(g);
  return g;
}

/** Floor scuffs, dust smudges, wood chips, or gravel scatter to break up sterile floors. */
export function addFloorClutter(
  parent: THREE.Object3D,
  cx: number,
  cy: number,
  cz: number,
  spanW: number,
  spanD: number,
  count: number,
  seed: number,
  kind: "dust_scuffs" | "wood_chips" | "pebbles" = "dust_scuffs",
): THREE.Group {
  const grp = new THREE.Group();
  grp.position.set(cx, cy, cz);
  const rnd = makeRng(seed);
  const mats =
    kind === "wood_chips"
      ? [pbrStd("#8c6239", { roughness: 0.85 }), pbrStd("#a87b4c", { roughness: 0.82 })]
      : kind === "pebbles"
      ? [pbrStd("#6a655e", { roughness: 0.88 }), pbrStd("#524d47", { roughness: 0.90 })]
      : [pbrStd("#3e3124", { roughness: 0.92 }), pbrStd("#564636", { roughness: 0.94 })];

  for (let i = 0; i < count; i++) {
    const px = (rnd() - 0.5) * spanW;
    const pz = (rnd() - 0.5) * spanD;
    const m = mats[i % mats.length];
    if (kind === "pebbles") {
      const r = 0.02 + rnd() * 0.045;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), m);
      rock.position.set(px, r * 0.5, pz);
      rock.scale.set(1.15, 0.65, 0.95);
      rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      rock.castShadow = true;
      rock.receiveShadow = true;
      grp.add(rock);
    } else if (kind === "wood_chips") {
      pbrBox(grp, 0.05 + rnd() * 0.07, 0.008, 0.018 + rnd() * 0.025, m, px, 0.005, pz, {
        ry: rnd() * Math.PI,
        radius: 0.002,
      });
    } else {
      const scuff = new THREE.Mesh(
        new THREE.CircleGeometry(0.08 + rnd() * 0.14, 12),
        new THREE.MeshStandardMaterial({
          color: i % 2 === 0 ? "#4a3c2e" : "#2f2419",
          roughness: 0.95,
          transparent: true,
          opacity: 0.22 + rnd() * 0.16,
          depthWrite: false,
        }),
      );
      scuff.rotation.x = -Math.PI / 2;
      scuff.position.set(px, 0.003, pz);
      scuff.scale.set(1 + rnd() * 0.8, 0.6 + rnd() * 0.6, 1);
      scuff.rotation.z = rnd() * Math.PI;
      grp.add(scuff);
    }
  }
  parent.add(grp);
  return grp;
}

/** Shaped hero shop cot/bed with timber rails, fabric mattress, puffy pillow, and wrinkled blanket folds. */
export function addShapedCot(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ry = 0,
  blanketHex = "#6b4732",
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const wood = pbrLacquer("#5d381e", { roughness: 0.56, clearcoat: 0.42 });
  const mattressMat = pbrFabric("#dbd2c2", { roughness: 0.9, sheen: 0.72, seed: 301 });
  const blanketMat = pbrFabric(blanketHex, { roughness: 0.88, sheen: 0.88, seed: 302 });
  const pillowMat = pbrFabric("#ede5d6", { roughness: 0.86, sheen: 0.82, seed: 303 });

  // Four tapered legs + frame rails + slatted headboard
  for (const [lx, lz] of [[-0.42, -0.82], [0.42, -0.82], [-0.42, 0.82], [0.42, 0.82]]) {
    pbrBox(g, 0.075, 0.34, 0.075, wood, lx, 0.17, lz, { radius: 0.015 });
  }
  pbrBox(g, 0.94, 0.09, 1.76, wood, 0, 0.30, 0, { radius: 0.025 });
  pbrBox(g, 0.96, 0.52, 0.07, wood, 0, 0.58, -0.86, { radius: 0.025 });
  // Soft rounded mattress (`top = 0.50` relative to `y=0`, tagged "behind" so seated card renders cleanly)
  const cotMatt = pbrBox(g, 0.88, 0.16, 1.68, mattressMat, 0, 0.42, 0, { radius: 0.06, segments: 3 });
  // Puffy slightly angled pillow raised softly so it frames the sleeper's shoulders cleanly
  const cotPillow = pbrBox(g, 0.62, 0.14, 0.36, pillowMat, -0.02, 0.56, -0.56, { rx: 0.22, ry: 0.06, rz: -0.04, radius: 0.055, segments: 3 });
  tagRenderLayer(cotMatt, "behind");
  tagRenderLayer(cotPillow, "behind");
  // Wrinkled Gaussian-mounded blanket drape (`0.16 * exp(-d²/(2·0.35²))`) + cloth folds, tagged "front"
  const cotBlanketGeo = deformClothMound(
    new THREE.BoxGeometry(0.94, 0.10, 1.16, 20, 3, 18),
    [{ x: 0.0, z: -0.22, peak: 0.16, sigma: 0.35 }],
  );
  const bPos = cotBlanketGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < bPos.count; i++) {
    if (bPos.getY(i) > 0.02) {
      const ux = bPos.getX(i) * 5.2;
      const uz = bPos.getZ(i) * 4.4;
      bPos.setY(i, bPos.getY(i) + Math.sin(ux + uz * 0.8) * 0.014 + Math.cos(ux * 1.7 - uz) * 0.008);
    }
  }
  bPos.needsUpdate = true;
  cotBlanketGeo.computeVertexNormals();
  const cotBlanket = new THREE.Mesh(cotBlanketGeo, blanketMat);
  cotBlanket.position.set(0.01, 0.48, 0.25);
  cotBlanket.castShadow = cotBlanket.receiveShadow = true;
  tagRenderLayer(cotBlanket, "front");
  g.add(cotBlanket);

  parent.add(g);
  return g;
}

/** Shaped hero shovel with D-grip, tapered ash handle, steel collar, and angled cupped spade blade. */
export function addShovelProp(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  g.scale.setScalar(scale);

  const wood = pbrLacquer("#9c6334", { roughness: 0.44, clearcoat: 0.58, seed: 401 });
  const steel = pbrChrome("#7e8a98", 0.32);
  const darkIron = pbrStd("#464e5a", { roughness: 0.46, metalness: 0.72 });

  // Shaft along Y (0 at blade tip -> +1.35 top D-handle)
  pbrCyl(g, 0.022, 0.024, 0.96, wood, 0, 0.78, 0, { seg: 12 });
  // D-handle top
  pbrBox(g, 0.13, 0.026, 0.028, darkIron, 0, 1.34, 0, { radius: 0.01 });
  pbrBox(g, 0.022, 0.085, 0.024, darkIron, -0.055, 1.29, 0, { radius: 0.008 });
  pbrBox(g, 0.022, 0.085, 0.024, darkIron, 0.055, 1.29, 0, { radius: 0.008 });
  pbrCyl(g, 0.018, 0.018, 0.11, wood, 0, 1.34, 0, { rz: Math.PI / 2, seg: 10 });
  // Steel neck collar
  pbrCyl(g, 0.028, 0.032, 0.14, darkIron, 0, 0.32, 0, { seg: 12 });
  // Cupped spade blade (3 overlapping tapered plates for real curved spade silhouette)
  pbrBox(g, 0.23, 0.24, 0.014, steel, 0, 0.17, 0.012, { rx: 0.08, radius: 0.006 });
  pbrBox(g, 0.15, 0.09, 0.012, steel, 0, 0.04, 0.024, { rx: 0.14, ry: 0, rz: 0, radius: 0.005 });
  // Top foot-tread lip on shovel shoulder
  pbrBox(g, 0.24, 0.022, 0.036, steel, 0, 0.285, 0.006, { radius: 0.008 });

  parent.add(g);
  return g;
}

/** Shaped miner's pickaxe with tapered oak handle, forged steel socket, and curved dual-tip pick head. */
export function addPickaxeProp(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.set(rx, ry, rz);
  g.scale.setScalar(scale);

  const wood = pbrLacquer("#8a532a", { roughness: 0.50, clearcoat: 0.45 });
  const iron = pbrStd("#4e5664", { roughness: 0.38, metalness: 0.78 });
  const tipSteel = pbrChrome("#98a4b4", 0.26);

  pbrCyl(g, 0.025, 0.022, 0.92, wood, 0, 0.48, 0, { seg: 12 });
  pbrBox(g, 0.12, 0.085, 0.072, iron, 0, 0.88, 0, { radius: 0.018 });
  // Curved left & right pick wings
  pbrBox(g, 0.26, 0.045, 0.042, tipSteel, -0.17, 0.85, 0, { rz: 0.22, radius: 0.014 });
  pbrBox(g, 0.26, 0.045, 0.042, tipSteel, 0.17, 0.85, 0, { rz: -0.22, radius: 0.014 });

  parent.add(g);
  return g;
}

/** Modeled leather miner boots pair (tall ankle shafts, heels, rubberized soles). */
export function addBootPair(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ry = 0,
  scale = 1,
  leatherHex = "#6b4124",
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.scale.setScalar(scale);
  const leather = pbrLacquer(leatherHex, { roughness: 0.52, clearcoat: 0.32 });
  const sole = pbrStd("#261c17", { roughness: 0.88 });
  const brass = pbrBrass("#c8983a", 0.3);

  for (const [side, yaw] of [[-0.085, 0.09], [0.085, -0.14]] as const) {
    const b = new THREE.Group();
    b.position.set(side, 0, side > 0 ? 0.03 : -0.02);
    b.rotation.y = yaw;
    pbrBox(b, 0.115, 0.032, 0.25, sole, 0, 0.016, 0, { radius: 0.012 });
    pbrBox(b, 0.105, 0.095, 0.23, leather, 0, 0.075, 0.01, { radius: 0.035 });
    pbrBox(b, 0.098, 0.16, 0.115, leather, 0, 0.165, -0.055, { radius: 0.03 });
    pbrCyl(b, 0.008, 0.008, 0.02, brass, -0.045, 0.21, -0.01, { rz: Math.PI / 2, seg: 8 });
    pbrCyl(b, 0.008, 0.008, 0.02, brass, 0.045, 0.21, -0.01, { rz: Math.PI / 2, seg: 8 });
    g.add(b);
  }
  parent.add(g);
  return g;
}

/** Stacked coiled hemp rope (`TorusGeometry` rings slightly offset). */
export function addRopeCoil(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  scale = 1,
  layers = 4,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const rope = pbrStd("#c89e64", { roughness: 0.90, bumpScale: 0.02, roughnessMap: makeRoughnessNoiseTex(512, 145, 0.4, [4, 4]) });
  for (let i = 0; i < layers; i++) {
    const r = 0.18 - i * 0.012;
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.028, 10, 24), rope);
    t.rotation.x = Math.PI / 2 + (i % 2 === 0 ? 0.03 : -0.02);
    t.position.set((i % 2) * 0.012, 0.028 + i * 0.046, 0);
    t.castShadow = true;
    t.receiveShadow = true;
    g.add(t);
  }
  parent.add(g);
  return g;
}

/** Hammered gold pan with swirling water disc and gleaming MeshPhysicalMaterial gold nuggets. */
export function addGoldPanProp(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  withGold = true,
  scale = 1,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);
  const pan = pbrChrome("#667180", 0.34);
  const gold = pbrGold("#f6c536", 0.16);

  // Outer conical rim + flat bottom disc
  pbrCyl(g, 0.22, 0.14, 0.065, pan, 0, 0.032, 0, { seg: 20 });
  pbrCyl(g, 0.135, 0.135, 0.018, pbrStd("#3f4652", { roughness: 0.55, metalness: 0.6 }), 0, 0.02, 0, { seg: 18 });

  if (withGold) {
    const pts: [number, number, number, number][] = [
      [-0.035, 0.042, 0.015, 0.024],
      [0.04, 0.044, -0.02, 0.028],
      [0.0, 0.040, 0.045, 0.019],
      [-0.05, 0.038, -0.035, 0.017],
    ];
    for (const [nx, ny, nz, nr] of pts) {
      const nug = new THREE.Mesh(new THREE.DodecahedronGeometry(nr, 1), gold);
      nug.position.set(nx, ny, nz);
      nug.scale.set(1.2, 0.72, 0.9);
      nug.castShadow = true;
      g.add(nug);
    }
  }
  parent.add(g);
  return g;
}

/** Heavy wooden supply cart with spoked wheels, metal rims, plank bed, and angled handles. */
export function addWoodenCart(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ry = 0,
  fillShovels = false,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const oak = pbrLacquer("#704422", { roughness: 0.62, clearcoat: 0.25 });
  const iron = pbrStd("#383e48", { roughness: 0.45, metalness: 0.75 });

  // Bed + angled side boards + front board + twin pull shafts
  pbrBox(g, 0.88, 0.06, 1.32, oak, 0, 0.42, 0, { radius: 0.015 });
  pbrBox(g, 0.055, 0.34, 1.32, oak, -0.44, 0.60, 0, { rz: 0.08, radius: 0.015 });
  pbrBox(g, 0.055, 0.34, 1.32, oak, 0.44, 0.60, 0, { rz: -0.08, radius: 0.015 });
  pbrBox(g, 0.88, 0.34, 0.055, oak, 0, 0.60, -0.64, { radius: 0.015 });
  pbrBox(g, 0.05, 0.05, 0.65, oak, -0.34, 0.41, 0.92, { rx: 0.14, radius: 0.012 });
  pbrBox(g, 0.05, 0.05, 0.65, oak, 0.34, 0.41, 0.92, { rx: 0.14, radius: 0.012 });
  // Support legs
  pbrBox(g, 0.055, 0.38, 0.055, oak, -0.34, 0.20, 0.50, { radius: 0.01 });
  pbrBox(g, 0.055, 0.38, 0.055, oak, 0.34, 0.20, 0.50, { radius: 0.01 });
  // Twin spoked wheels
  for (const sx of [-0.52, 0.52]) {
    const w = new THREE.Group();
    w.position.set(sx, 0.32, -0.10);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.032, 10, 24), iron);
    rim.rotation.y = Math.PI / 2;
    rim.castShadow = true;
    w.add(rim);
    const hub = pbrCyl(w, 0.06, 0.06, 0.09, iron, 0, 0, 0, { rz: Math.PI / 2, seg: 12 });
    void hub;
    for (let s = 0; s < 6; s++) {
      pbrBox(w, 0.025, 0.56, 0.03, oak, 0, 0, 0, { rx: (s * Math.PI) / 6, radius: 0.008 });
    }
    g.add(w);
  }
  if (fillShovels) {
    for (let i = 0; i < 6; i++) {
      addShovelProp(
        g,
        -0.25 + i * 0.10,
        0.58 + (i % 2) * 0.04,
        0.15 - (i % 3) * 0.12,
        -1.15 + (i % 2) * 0.12,
        0.18 * (i - 2.5),
        0.10 * ((i % 3) - 1),
        0.92,
      );
    }
  }
  parent.add(g);
  return g;
}

/** Timbered gold-mine portal with crooked beams, iron lantern, volumetric spot cone, and boulder surround. */
export function addMineTunnelPortal(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ry = 0,
  withLanternLight = true,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const timber = pbrStd("#4c301c", { roughness: 0.86, bumpScale: 0.025 });
  const darkVoid = new THREE.MeshStandardMaterial({ color: "#0b090e", roughness: 0.98 });

  // Deep dark mine mouth
  pbrBox(g, 2.35, 2.75, 1.2, darkVoid, 0, 1.38, -0.55, { sharp: true, cast: false });
  // Left & right thick timber posts + slightly crooked top crossbeam + diagonal braces
  pbrBox(g, 0.28, 2.95, 0.28, timber, -1.25, 1.48, 0.05, { rz: 0.02, radius: 0.028 });
  pbrBox(g, 0.28, 2.95, 0.28, timber, 1.25, 1.48, 0.05, { rz: -0.015, radius: 0.028 });
  pbrBox(g, 3.05, 0.30, 0.32, timber, 0, 2.96, 0.05, { rz: -0.018, radius: 0.03 });
  pbrBox(g, 0.18, 0.82, 0.18, timber, -0.92, 2.52, 0.04, { rz: -0.78, radius: 0.02 });
  pbrBox(g, 0.18, 0.82, 0.18, timber, 0.92, 2.52, 0.04, { rz: 0.78, radius: 0.02 });

  // Hanging brass & glass mine lantern + spot beam
  const lx = 0.86, ly = 2.45, lz = 0.22;
  pbrCyl(g, 0.008, 0.008, 0.38, pbrChrome("#2c303a", 0.4), lx, ly + 0.19, lz, { seg: 8 });
  pbrCyl(g, 0.08, 0.10, 0.06, pbrBrass("#c89038", 0.3), lx, ly + 0.02, lz, { seg: 12 });
  pbrCyl(g, 0.075, 0.075, 0.14, pbrGlass("#ffe4aa", { opacity: 0.45 }), lx, ly - 0.08, lz, { seg: 12 });
  const flame = new THREE.Mesh(
    new THREE.SphereGeometry(0.036, 10, 8),
    new THREE.MeshBasicMaterial({ color: "#ffd884" }),
  );
  flame.position.set(lx, ly - 0.08, lz);
  g.add(flame);

  if (withLanternLight) {
    addPbrPointLight(g, "#ffb85a", 2.4, 7.5, lx, ly - 0.10, lz + 0.2, 1.4);
    addPbrSpotLight(g, "#ffcb78", 2.8, 9.5, lx, ly, lz + 0.12, 0.1, 0.2, 1.8, { angle: 0.65, penumbra: 0.72 });
    const cone = addLightCone(g, "#ffd48a", 0.06, 0.88, 2.25, 0.13);
    cone.position.set(lx, ly - 0.12, lz);
    cone.rotation.z = 0.22;
  }

  // Timber ore rail pair emerging onto apron
  const railMat = pbrChrome("#6b7380", 0.38);
  pbrBox(g, 0.055, 0.05, 3.6, railMat, -0.45, 0.045, 1.2, { radius: 0.008 });
  pbrBox(g, 0.055, 0.05, 3.6, railMat, 0.45, 0.045, 1.2, { radius: 0.008 });
  for (let i = 0; i < 8; i++) {
    pbrBox(g, 1.25, 0.045, 0.12, timber, 0, 0.022, -0.2 + i * 0.42, { ry: (i % 2 === 0 ? 0.02 : -0.015), radius: 0.01 });
  }

  parent.add(g);
  return g;
}

/** Outfitter storefront counter + striped fabric awning + lantern + crooked ledger/coin jar clutter. */
export function addOutfittersCounter(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  ry = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const oak = pbrLacquer("#6e4120", { roughness: 0.42, clearcoat: 0.56 });
  const top = pbrLacquer("#8a552c", { roughness: 0.32, clearcoat: 0.72 });
  const brass = pbrBrass("#d6a444", 0.25);

  pbrBox(g, 2.25, 0.88, 0.68, oak, 0, 0.44, 0, { radius: 0.03 });
  pbrBox(g, 2.38, 0.08, 0.80, top, 0, 0.91, 0, { radius: 0.024 });
  pbrBox(g, 2.10, 0.06, 0.04, brass, 0, 0.76, 0.35, { radius: 0.01 });

  // Open ledger book (slightly skewed) + glass jar of brass coins + oil lamp on counter
  pbrBox(g, 0.36, 0.03, 0.26, pbrStd("#efe5cd", { roughness: 0.86 }), -0.52, 0.965, 0.06, { ry: 0.18, radius: 0.006 });
  pbrCyl(g, 0.075, 0.075, 0.17, pbrGlass("#dff0ff", { opacity: 0.38 }), 0.58, 1.035, 0.04, { seg: 14 });
  pbrCyl(g, 0.062, 0.062, 0.075, pbrGold("#f2c238", 0.18), 0.58, 0.985, 0.04, { seg: 12 });

  parent.add(g);
  return g;
}

/** Striped canvas shop awning using MeshPhysicalMaterial fabric sheen. */
export function addShopAwning(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  ry = 0,
  c1 = "#b83a2e",
  c2 = "#efe4cc",
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const tex = makeCanvasTex(512, 256, (c, cw, ch) => {
    const n = 10;
    const sw = cw / n;
    for (let i = 0; i < n; i++) {
      c.fillStyle = i % 2 === 0 ? c1 : c2;
      c.fillRect(i * sw, 0, sw + 1, ch);
    }
    c.fillStyle = "rgba(0,0,0,0.14)";
    c.fillRect(0, ch - 26, cw, 26);
  });
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex,
    roughness: 0.86,
    sheen: 0.85,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color("#fff4e0"),
  });
  pbrBox(g, w, 0.08, d, mat, 0, 0, 0, { rx: 0.24, radius: 0.025 });
  // Hanging valance trim
  pbrBox(g, w, 0.18, 0.04, mat, 0, -0.18, d * 0.46, { radius: 0.015 });
  parent.add(g);
  return g;
}

export { pbrEmissiveSign, pbrStd, pbrGlass, pbrFabric, pbrLacquer, pbrGold, pbrBrass, pbrChrome, pbrBox, pbrCyl };
