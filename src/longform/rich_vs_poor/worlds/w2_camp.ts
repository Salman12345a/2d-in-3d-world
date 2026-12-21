/**
 * World 2 (`w2_camp`): Enclosed Prehistoric Canyon Hearth & Cliff Rock-Shelter.
 * Eliminates empty grass horizons with ringed ochre canyon cliffs, cave rock overhang with
 * painted frescoes, lush acacia/savanna canopy trees, glowing stone campfire pit (ember light),
 * ribbed hide shelters, drying rack, foreground chopping blocks, spears, and straw-tufted crates.
 */
import * as THREE from "three";
import {
  addPbrPointLight,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrCyl,
  pbrEmissiveSign,
  pbrStd,
} from "../../pbr_base/pbr_kit";
import type { WorldHandle } from "../shared/types";
import {
  addBarrel,
  addBoulderCluster,
  addFoliageTree,
  addLabeledCrate,
  addTimberFence,
  texCobbleStone,
  texPlankFloor,
} from "../shared/ref_props";

export function buildW2Camp(): WorldHandle {
  const root = new THREE.Group();

  // 1. Packed Earth & Hearth Cobblestone Ground (zero flat neon grass!)
  const dirtMat = pbrStd("#7f6448", {
    roughness: 0.90,
    metalness: 0.03,
    roughnessMap: makeRoughnessNoiseTex(202, 168, 0.32, [5, 5]),
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(14, 36), dirtMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const hearthStoneMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7a6856", "#45372b", 22, [3, 3]),
    roughness: 0.85,
  });
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.75, 0.04, 24), hearthStoneMat);
  apron.position.set(0, 0.02, 0.2);
  apron.receiveShadow = true;
  root.add(apron);

  // 2. Central Glowing Campfire Pit (ember logs + warm orange/amber firelight)
  const stoneRing = pbrStd("#6a6258", { roughness: 0.92 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneRing);
    m.scale.set(1.2, 0.72, 1.0);
    m.position.set(Math.cos(a) * 0.62, 0.11, 0.2 + Math.sin(a) * 0.62);
    m.rotation.y = a;
    m.castShadow = true;
    m.receiveShadow = true;
    root.add(m);
  }
  const barkMat = pbrStd("#492d1b", { roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI + 0.35;
    pbrCyl(root, 0.06, 0.07, 0.88, barkMat, Math.cos(a) * 0.18, 0.16, 0.2 + Math.sin(a) * 0.18, {
      rx: Math.PI / 2 - 0.32,
      rz: a,
    });
  }
  const emberMat = new THREE.MeshStandardMaterial({
    color: "#e85412",
    emissive: new THREE.Color("#e8500e"),
    emissiveIntensity: 1.35,
    roughness: 0.5,
  });
  const innerFlameMat = new THREE.MeshStandardMaterial({
    color: "#ff9b24",
    emissive: new THREE.Color("#ff8a14"),
    emissiveIntensity: 1.55,
    roughness: 0.4,
  });
  const flameGroup = new THREE.Group();
  flameGroup.position.set(0, 0.22, 0.2);
  for (let i = 0; i < 5; i++) {
    const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 - i * 0.01, 0), i % 2 === 0 ? emberMat : innerFlameMat);
    f.scale.set(0.82, 2.3 + (i % 2) * 0.55, 0.82);
    f.position.set(((i - 2) * 0.09), 0.18 + (i % 2) * 0.04, ((i % 3) - 1) * 0.08);
    f.rotation.y = i * 0.7;
    flameGroup.add(f);
  }
  root.add(flameGroup);
  const fireLight = addPbrPointLight(root, "#ff9238", 3.4, 12.0, 0, 0.85, 0.25);

  // Rising glowing ember sparks
  const sparks: THREE.Mesh[] = [];
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), emberMat);
    sp.position.set(((i - 2.5) * 0.14), 0.4 + i * 0.22, 0.2 + ((i % 2) - 0.5) * 0.16);
    root.add(sp);
    sparks.push(sp);
  }

  // 3. Enclosed Canyon Cliff Walls + Painted Rock-Shelter Overhang
  const cliffMat = pbrStd("#9b6f4a", {
    roughness: 0.92,
    metalness: 0.02,
    roughnessMap: makeRoughnessNoiseTex(205, 175, 0.28, [3, 3]),
  });
  const cliffDark = pbrStd("#735036", { roughness: 0.94 });

  // Semicircular tiered sandstone bluff behind & beside camp (`z = -5.5..+1.5`)
  const bluffArc: [number, number, number, number, number][] = [
    [-5.8, -1.0, 2.8, 5.4, 3.2],
    [-4.6, -4.4, 3.6, 6.2, 2.8],
    [-1.6, -6.2, 4.4, 6.8, 2.6],
    [1.8, -6.1, 4.4, 6.6, 2.6],
    [4.8, -4.2, 3.6, 6.0, 2.8],
    [5.8, -0.8, 2.8, 5.2, 3.2],
  ];
  for (let i = 0; i < bluffArc.length; i++) {
    const [bx, bz, bw, bh, bd] = bluffArc[i];
    pbrBox(root, bw, bh, bd, i % 2 === 0 ? cliffMat : cliffDark, bx, bh * 0.5, bz, {
      ry: Math.atan2(-bx, -bz),
    });
    addBoulderCluster(root, bx * 0.82, bz * 0.78, 1.15, "#876347", 10 + i);
  }
  // Dramatic Rock-Shelter Shelf Overhang casting dappled shadow across the rear wall
  pbrBox(root, 10.6, 1.35, 3.4, cliffDark, 0, 5.1, -4.5, { rx: 0.14 });

  // Cave-Wall Ochre Petroglyph Panel
  const frescoTex = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#8d6240";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#3e2212";
    g.lineWidth = 10;
    for (let x = 80; x <= 420; x += 110) {
      g.beginPath();
      g.ellipse(x, h * 0.54, 36, 24, 0, 0, Math.PI * 2);
      g.moveTo(x - 24, h * 0.72); g.lineTo(x - 28, h * 0.86);
      g.moveTo(x + 24, h * 0.72); g.lineTo(x + 28, h * 0.86);
      g.stroke();
    }
    g.strokeStyle = "#e6b874";
    g.lineWidth = 6;
    g.strokeRect(18, 18, w - 36, h - 36);
  });
  pbrBox(root, 3.2, 1.45, 0.12, pbrStd("#ffffff", { map: frescoTex, roughness: 0.88 }), 0, 2.35, -4.75);

  // Lush Savanna / Olive Trees Framing Cliff Edges
  addFoliageTree(root, -4.3, -2.5, { height: 4.5, leafColor: "#486e39", crownScale: 1.15, seed: 21 });
  addFoliageTree(root, 4.4, -2.4, { height: 4.3, leafColor: "#54763c", crownScale: 1.1, seed: 22 });
  addFoliageTree(root, -5.2, 2.4, { height: 4.0, leafColor: "#3d5e31", crownScale: 1.0, seed: 23 });

  // 4. Ribbed Hide Dwelling on Left (`x = -3.6, z = -1.6`) with Interior Warm Torch Glow
  const hideMat = pbrStd("#b78a5b", { roughness: 0.86, roughnessMap: makeRoughnessNoiseTex(211, 160, 0.25, [2, 2]) });
  const tent = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 1.78, 2.45, 8), hideMat);
  tent.position.set(-3.4, 1.22, -1.8);
  tent.castShadow = true;
  tent.receiveShadow = true;
  root.add(tent);
  // Protruding ridge poles + warm doorway torch
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    pbrCyl(root, 0.035, 0.04, 0.85, barkMat, -3.4 + Math.cos(a) * 0.16, 2.58, -1.8 + Math.sin(a) * 0.16, {
      rx: Math.sin(a) * 0.45,
      rz: -Math.cos(a) * 0.45,
    });
  }
  pbrBox(root, 0.72, 1.18, 0.28, pbrStd("#26160c", { roughness: 0.95 }), -2.65, 0.59, -0.95, { ry: 0.65 });
  addPbrPointLight(root, "#ffa84c", 1.25, 4.5, -2.5, 0.9, -0.8);

  // 5. Right Side Timber Ration Rack & Stencil Crates (`SHARE` / `HARVEST`)
  const plankMat = pbrStd("#ffffff", { map: texPlankFloor("#7d5432", "#5e3d21", 29, [2, 1]), roughness: 0.8 });
  pbrBox(root, 0.12, 2.25, 0.12, barkMat, 2.4, 1.12, -1.9);
  pbrBox(root, 0.12, 2.25, 0.12, barkMat, 4.2, 1.12, -1.1);
  pbrBox(root, 2.15, 0.10, 0.10, plankMat, 3.3, 2.08, -1.5, { ry: -0.4 });
  addLabeledCrate(root, 3.25, 0, -1.4, [0.95, 0.76, 0.82], "SURPLUS", "SHARED POOL", -0.35, true);
  addLabeledCrate(root, 3.95, 0, -0.4, [0.82, 0.68, 0.72], "FORAGE", "ROOTS & NUTS", -0.5, true);
  // Hanging cured cuts on rack
  for (let i = 0; i < 3; i++) {
    pbrBox(root, 0.22, 0.46, 0.14, pbrStd("#8b3b2c", { roughness: 0.72 }), 2.78 + i * 0.48, 1.62, -1.68 + i * 0.18, { ry: -0.4 });
  }

  // 6. Foreground Storytelling Layers (`z = +2.6..+4.5`)
  // Carved log bench + chopping stump + clay jars + planted hunting spears
  pbrCyl(root, 0.20, 0.22, 1.85, barkMat, -2.65, 0.21, 2.35, { rx: Math.PI / 2, rz: 0.28 });
  pbrCyl(root, 0.20, 0.22, 1.85, barkMat, 2.55, 0.21, 2.45, { rx: Math.PI / 2, rz: -0.34 });
  pbrCyl(root, 0.26, 0.30, 0.56, plankMat, -3.2, 0.28, 1.0);
  // Planted spears along foreground edge for dramatic vertical silhouette parallax
  const flintMat = pbrStd("#9ea6b2", { roughness: 0.45, metalness: 0.28 });
  for (const [sx, sz, rz] of [[-3.55, 2.95, 0.12], [-3.35, 3.15, -0.06], [3.45, 2.85, -0.10]] as const) {
    pbrCyl(root, 0.025, 0.032, 2.15, barkMat, sx, 1.05, sz, { rz });
    pbrCyl(root, 0.005, 0.055, 0.22, flintMat, sx - rz * 1.1, 2.18, sz, { rz });
  }
  addTimberFence(root, -4.8, 3.6, -2.9, 3.9, 2, 0.88);
  addTimberFence(root, 2.9, 3.8, 4.8, 3.4, 2, 0.88);
  addLabeledCrate(root, 3.7, 0, 2.6, [0.78, 0.64, 0.70], "TRIBE STORE", "NO HOARDING", -0.22, true);
  addBarrel(root, -2.0, -2.5, 0.9);
  pbrBox(root, 0.04, 0.04, 0.04, pbrEmissiveSign(frescoTex, "#ffd88a", 0.0), -3.2, 0.56, 1.0, { cast: false });

  return {
    id: "w2_camp",
    root,
    update: (f) => {
      const flick = 1 + 0.09 * Math.sin(f * 0.22) + 0.05 * Math.cos(f * 0.37);
      fireLight.intensity = 3.4 * flick;
      flameGroup.scale.set(1, 0.92 + 0.16 * Math.sin(f * 0.28), 1);
      for (let i = 0; i < sparks.length; i++) {
        const cyc = ((f * 0.028 + i / sparks.length) % 1);
        sparks[i].position.y = 0.38 + cyc * 1.85;
        sparks[i].position.x = Math.sin(f * 0.12 + i * 2.1) * 0.24;
        const sc = 1 - cyc * 0.75;
        sparks[i].scale.setScalar(sc);
      }
    },
  };
}
