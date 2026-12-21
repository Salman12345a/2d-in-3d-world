/**
 * World 3 (`w3_river`): Misty River Gorge, Boathouse Toll Canopy & Wet Timber Pier.
 * No bare green meadow: steep boulder gorge walls + willow foliage frame the rippling water,
 * wet satin plank dock carries a Toll Boathouse (`"PRIVATE PIER"`), wooden turnstile gate,
 * moored skiff, Tally Table with coins/ledger, stacked `"DRIED FISH"` straw crates, and foreground fence.
 */
import * as THREE from "three";
import {
  addCatenaryWire,
  addPbrPointLight,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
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
  addPendantLamp,
  addStoryTable,
  addTimberFence,
  texCobbleStone,
  texPlankFloor,
} from "../shared/ref_props";

export function buildW3River(): WorldHandle {
  const root = new THREE.Group();

  // 1. Rippling River Water Surface (`z = -8..-1.2`)
  const waterMat = pbrStd("#1d5a6d", {
    roughness: 0.16,
    metalness: 0.34,
    roughnessMap: makeRoughnessNoiseTex(303, 96, 0.45, [6, 4]),
    envMapIntensity: 1.25,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.14, -4.8);
  water.receiveShadow = true;
  root.add(water);

  // 2. Cobblestone Shore Apron + Wet Timber Boardwalk & Jutting Pier
  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#6b675c", "#3f3b34", 31, [7, 5]),
    roughness: 0.72,
  });
  pbrBox(root, 16, 0.25, 8.6, cobbleMat, 0, -0.08, 3.1, { cast: false });

  const wetPlankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#6f4a29", "#51331a", 37, [6, 4]),
    roughness: 0.44,
    metalness: 0.10,
    roughnessMap: makeRoughnessNoiseTex(307, 130, 0.38, [4, 4]),
    envMapIntensity: 0.9,
  });
  // Main waterfront boardwalk (`z = -1.3..+5.5`)
  pbrBox(root, 14.5, 0.16, 4.2, wetPlankMat, 0, 0.08, 0.75);
  // Central Fishing Pier Pier-head jutting over water (`x = -1.2..+2.0, z = -3.8..-1.3`)
  pbrBox(root, 3.3, 0.16, 2.8, wetPlankMat, 0.4, 0.08, -2.55);
  const pileMat = pbrStd("#3e2817", { roughness: 0.88 });
  for (const [px, pz] of [[-1.1, -3.7], [1.9, -3.7], [-1.1, -1.6], [1.9, -1.6], [-4.5, -1.3], [4.5, -1.3]] as const) {
    pbrCyl(root, 0.13, 0.15, 1.35, pileMat, px, 0.32, pz, { seg: 10 });
  }

  // 3. Opposite Bank Cliff Gorge + Mist Backdrop (Zero blank sky!)
  const cliffMat = pbrStd("#6a6157", { roughness: 0.90, roughnessMap: makeRoughnessNoiseTex(311, 160, 0.3, [3, 3]) });
  const cliffBank: [number, number, number, number][] = [
    [-6.2, -6.5, 4.5, 5.2],
    [-2.4, -7.4, 4.8, 5.8],
    [1.8, -7.5, 5.0, 5.4],
    [5.8, -6.6, 4.6, 5.6],
    [-7.2, 0.5, 2.8, 4.8],
    [7.2, 0.8, 2.8, 4.8],
  ];
  for (let i = 0; i < cliffBank.length; i++) {
    const [cx, cz, cw, ch] = cliffBank[i];
    pbrBox(root, cw, ch, 2.8, cliffMat, cx, ch * 0.45, cz, { ry: (i - 2) * 0.12 });
    addBoulderCluster(root, cx * 0.84, cz + 1.5, 1.1, "#787066", 40 + i);
  }
  addFoliageTree(root, -4.8, -5.0, { height: 4.8, leafColor: "#35623d", crownScale: 1.25, seed: 31 });
  addFoliageTree(root, 0.2, -5.6, { height: 4.6, leafColor: "#406d42", crownScale: 1.15, seed: 32 });
  addFoliageTree(root, 4.7, -5.1, { height: 5.0, leafColor: "#2f5737", crownScale: 1.3, seed: 33 });
  addFoliageTree(root, -5.9, 1.9, { height: 4.4, leafColor: "#3c683d", crownScale: 1.1, seed: 34 });
  addFoliageTree(root, 5.8, 2.0, { height: 4.4, leafColor: "#3c683d", crownScale: 1.1, seed: 35 });

  // 4. Right-Side Toll Boathouse Pavilion (`x = +3.6, z = -0.2`) & Private Ownership Sign
  const cabinWall = pbrStd("#5c3f28", { map: texPlankFloor("#704e32", "#4e341e", 41, [2, 2]), roughness: 0.78 });
  pbrBox(root, 2.75, 2.55, 2.2, cabinWall, 4.15, 1.35, -0.2);
  // Sloped timber shingle roof overhang extending out over Toll Booth
  pbrBox(root, 3.65, 0.18, 2.95, pbrStd("#3f2a1d", { roughness: 0.85 }), 3.75, 2.82, -0.2, { rz: 0.14 });
  // Striped Toll Canopy + Lit Cabin Window
  const canopyTex = makeCanvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? "#8a232b" : "#efe2c8";
      g.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  pbrBox(root, 1.9, 0.10, 2.2, pbrStd("#ffffff", { map: canopyTex, roughness: 0.7 }), 2.35, 2.38, -0.2, { rz: 0.25 });
  pbrBox(root, 0.10, 0.88, 1.05, pbrEmissiveSign(
    makeCanvasTex(256, 256, (g, w, h) => {
      g.fillStyle = "#ffdf98"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#3a2212"; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12);
    }),
    "#ffc968",
    0.85,
  ), 2.76, 1.48, -0.2);
  addPbrPointLight(root, "#ffcf7a", 1.85, 7.5, 2.35, 2.15, -0.2);

  // Backlit Wood Toll Signboard (`PRIVATE PIER — TOLL`)
  const tollSignTex = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#3d2214"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d4a24e"; g.lineWidth = 10; g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#ffe59c"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 58px Georgia"; g.fillText("PRIVATE PIER", w / 2, h * 0.36);
    g.fillStyle = "#f2a84a"; g.font = "bold 36px Arial"; g.fillText("CLAIMANTS ONLY • PAY TOLL", w / 2, h * 0.72);
  });
  pbrBox(root, 1.65, 0.68, 0.10, pbrEmissiveSign(tollSignTex, "#ffda92", 0.35), 2.95, 2.72, -0.20, { ry: -Math.PI / 2 });

  // Wooden Turnstile Barrier Gate Separating Owner from Outsiders
  pbrCyl(root, 0.08, 0.09, 1.15, pileMat, 1.35, 0.65, 0.55);
  pbrBox(root, 1.65, 0.09, 0.07, pbrStd("#c83d32", { roughness: 0.65 }), 0.65, 0.92, 0.55);

  // 5. Moored Wooden Skiff (`x = -2.4, z = -2.4`) + Fishing Rods & Baskets
  const boatGroup = new THREE.Group();
  boatGroup.position.set(-2.55, -0.02, -2.55);
  boatGroup.rotation.y = 0.24;
  const hullMat = pbrStd("#7e4f2a", { roughness: 0.72 });
  pbrBox(boatGroup, 2.15, 0.32, 0.76, hullMat, 0, 0.16, 0);
  pbrBox(boatGroup, 0.55, 0.06, 0.72, pbrStd("#c89b62", { roughness: 0.8 }), -0.4, 0.34, 0);
  pbrBox(boatGroup, 0.55, 0.06, 0.72, pbrStd("#c89b62", { roughness: 0.8 }), 0.4, 0.34, 0);
  root.add(boatGroup);
  addCatenaryWire(root, [-1.1, 0.82, -1.6], [-1.7, 0.28, -2.2], 0.25, 0.015, "#8b724e");

  // Hanging Brass Pier Lanterns
  addPendantLamp(root, -0.9, 1.95, 1.25, -3.6, "#ffd27e", 1.2, 5.5);
  addPendantLamp(root, 1.8, 1.95, 1.25, -3.6, "#ffd27e", 1.2, 5.5);

  // 6. Rich Trade Clutter & Foreground Rail Parallax (`z = +1.8..+4.2`)
  addStoryTable(root, 2.15, 1.45, { w: 1.35, d: 0.75, ry: -0.35, coins: true, books: true, lamp: true });
  addLabeledCrate(root, -3.4, 0.16, 0.25, [0.95, 0.74, 0.82], "DRIED FISH", "FRESH CATCH", 0.22, true);
  addLabeledCrate(root, -3.3, 0.90, 0.20, [0.68, 0.55, 0.65], "SALT BARRELS", "PROPERTY", -0.14, false);
  addLabeledCrate(root, -2.85, 0.16, 2.75, [0.88, 0.68, 0.78], "SURPLUS", "BOATHOUSE", 0.32, true);
  addBarrel(root, -4.35, 1.65, 1.0);
  addBarrel(root, 3.9, 2.5, 0.95);
  addTimberFence(root, -5.2, 3.2, -1.8, 3.4, 3, 0.92);
  addTimberFence(root, 1.8, 3.4, 5.2, 3.1, 3, 0.92);

  // Gentle water/boat bob animation
  return {
    id: "w3_river",
    root,
    update: (f) => {
      boatGroup.position.y = -0.02 + Math.sin(f * 0.06) * 0.035;
      boatGroup.rotation.z = Math.sin(f * 0.05) * 0.025;
    },
  };
}
