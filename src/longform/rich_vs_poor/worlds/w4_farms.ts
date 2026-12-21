/**
 * World 4 (`w4_farms`): Enclosed Twin Valley Estates, Market Courtyard & Carved Gatehouse Portal.
 * Replaces bare grass plains with enclosed stone boundary walls, lush hedgerow trees,
 * a warm-lit Manor Farmhouse (`left`, flourishing estate) vs. Debt Cottage (`right`, stone well),
 * wet-sheen cobblestone courtyard, market grain/surplus crates, debt-signing ledger table,
 * and the Carved Royal Stone Gatehouse at `z = -7.8` matching Portal Glide #1 (`Part 5`).
 */
import * as THREE from "three";
import {
  addPbrPointLight,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrCyl,
  pbrEmissiveSign,
  pbrStd,
  pbrWetGround,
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
  addWallSconce,
  texCobbleStone,
  texPlankFloor,
} from "../shared/ref_props";

export function buildW4Farms(): WorldHandle {
  const root = new THREE.Group();

  // 1. Cobblestone Estate Lane + Wet-Sheen Courtyard Pavement
  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7b7265", "#4c453c", 44, [8, 8]),
    roughness: 0.56,
    metalness: 0.08,
    roughnessMap: makeRoughnessNoiseTex(404, 128, 0.4, [5, 5]),
    envMapIntensity: 0.85,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), cobbleMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);

  // Cultivated earth field beds framing left & right behind estate curbs (`zero neon blank green`)
  const loamMat = pbrWetGround("#4e3b28", 45, [4, 4]);
  pbrBox(root, 4.6, 0.06, 6.2, loamMat, -4.6, 0.03, 1.4, { cast: false });
  pbrBox(root, 4.2, 0.06, 5.4, loamMat, 4.5, 0.03, 1.6, { cast: false });

  // 2. Left Manor Estate Farmhouse (`x = -4.9, z = -2.2`) with Lit Tall Windows & Canopy
  const manorWall = pbrStd("#e5d7bd", { roughness: 0.78 });
  const timber = pbrStd("#56361f", { map: texPlankFloor("#674226", "#4b2e19", 47, [3, 2]), roughness: 0.74 });
  const roofMat = pbrStd("#6a2824", { roughness: 0.76 });
  pbrBox(root, 3.8, 3.6, 4.4, manorWall, -4.9, 1.8, -2.2);
  pbrBox(root, 4.2, 0.25, 4.8, roofMat, -4.9, 3.72, -2.2, { rz: -0.18 });
  const manorWinTex = makeCanvasTex(256, 512, (g, w, h) => {
    g.fillStyle = "#ffe6a2"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#3f2614"; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  });
  for (const wz of [-3.1, -1.3]) {
    pbrBox(root, 0.10, 1.45, 0.95, pbrEmissiveSign(manorWinTex, "#ffd884", 0.95), -2.98, 2.05, wz);
    addPbrPointLight(root, "#ffcf76", 1.35, 6.5, -2.1, 2.0, wz);
  }
  const awningTex = makeCanvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? "#2f6b47" : "#f3ead4";
      g.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  pbrBox(root, 1.4, 0.08, 3.8, pbrStd("#ffffff", { map: awningTex, roughness: 0.7 }), -2.4, 2.72, -2.2, { rz: -0.28 });

  // Golden Wheat Harvest Sheaves in Raised Manor Bed
  const wheatMat = pbrStd("#d8a93e", { roughness: 0.88 });
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      pbrCyl(root, 0.14, 0.22, 0.85, wheatMat, -5.6 + r * 0.95, 0.44, 0.2 + c * 0.9, { seg: 8 });
    }
  }

  // 3. Right Modest Debt Cottage (`x = +4.9, z = -1.5`) & Stone Well (`x = +3.4, z = -2.4`)
  pbrBox(root, 3.4, 2.75, 3.8, timber, 4.9, 1.375, -1.5);
  pbrBox(root, 3.8, 0.20, 4.2, pbrStd("#4e463d", { roughness: 0.88 }), 4.9, 2.88, -1.5, { rz: 0.22 });
  pbrBox(root, 0.10, 0.85, 0.78, pbrEmissiveSign(manorWinTex, "#ffbb5c", 0.65), 3.18, 1.48, -1.5);
  addWallSconce(root, 3.16, 1.85, -0.45, -Math.PI / 2, "#ffb960", 1.15, 5.5);

  // Clear Stone Well at `(3.4, -2.4)` — visually rich & clear of center walking paths
  const stoneMat = pbrStd("#9b9182", { roughness: 0.84, roughnessMap: makeRoughnessNoiseTex(408, 165, 0.25, [2, 2]) });
  pbrCyl(root, 0.64, 0.68, 0.72, stoneMat, 3.4, 0.36, -2.4, { seg: 16 });
  pbrCyl(root, 0.48, 0.48, 0.04, pbrStd("#1d3e4d", { roughness: 0.2, metalness: 0.3 }), 3.4, 0.68, -2.4, { seg: 16 });
  pbrBox(root, 0.10, 1.25, 0.10, timber, 2.95, 1.2, -2.4);
  pbrBox(root, 0.10, 1.25, 0.10, timber, 3.85, 1.2, -2.4);
  pbrBox(root, 1.25, 0.12, 0.95, roofMat, 3.4, 1.85, -2.4);

  // 4. Enclosed Perimeter Stone Walls + Hedgerows + Canopy Trees (Zero empty horizon!)
  pbrBox(root, 5.2, 2.35, 0.48, stoneMat, -4.4, 1.175, -6.4);
  pbrBox(root, 5.2, 2.35, 0.48, stoneMat, 4.4, 1.175, -6.4);
  pbrBox(root, 0.55, 2.6, 14.0, stoneMat, -7.2, 1.3, 0.5);
  pbrBox(root, 0.55, 2.6, 14.0, stoneMat, 7.2, 1.3, 0.5);

  addFoliageTree(root, -4.2, -5.8, { height: 4.9, leafColor: "#487439", crownScale: 1.25, seed: 41 });
  addFoliageTree(root, 4.1, -5.8, { height: 4.8, leafColor: "#3f6a33", crownScale: 1.2, seed: 42 });
  addFoliageTree(root, -6.1, 2.6, { height: 4.5, leafColor: "#4f7a3c", crownScale: 1.15, seed: 43 });
  addFoliageTree(root, 6.1, 2.8, { height: 4.5, leafColor: "#3e6532", crownScale: 1.15, seed: 44 });
  addBoulderCluster(root, -3.1, -5.5, 0.9, "#7d7468", 45);
  addBoulderCluster(root, 3.0, -5.4, 0.9, "#7d7468", 46);

  // 5. Carved Royal Gatehouse Archway at `z = -7.6` (Matched Portal Glide #1 -> Citadel Atrium!)
  const archStone = pbrStd("#b7ab96", { roughness: 0.72, roughnessMap: makeRoughnessNoiseTex(419, 150, 0.25, [3, 3]) });
  const bannerRed = pbrStd("#7e1b24", { roughness: 0.75 });
  const brass = pbrBrass("#d6a548", 0.28);
  // Wide twin piers leaving clear `x in [-1.55, +1.55]` camera fly-through portal
  pbrBox(root, 1.15, 4.8, 1.85, archStone, -2.15, 2.4, -7.6);
  pbrBox(root, 1.15, 4.8, 1.85, archStone, 2.15, 2.4, -7.6);
  pbrBox(root, 5.55, 1.25, 1.95, archStone, 0, 4.35, -7.6);
  // Crimson Heraldic Banners & Hanging Portal Lanterns
  pbrBox(root, 0.62, 2.35, 0.06, bannerRed, -2.15, 2.55, -6.64);
  pbrBox(root, 0.62, 2.35, 0.06, bannerRed, 2.15, 2.55, -6.64);
  pbrBox(root, 0.72, 0.14, 0.08, brass, -2.15, 3.72, -6.64);
  pbrBox(root, 0.72, 0.14, 0.08, brass, 2.15, 3.72, -6.64);
  addPendantLamp(root, 0, 3.75, 3.05, -6.95, "#ffd078", 1.9, 8.5);
  // Warm Palace Foyer Glimpsed Through the Gatehouse Tunnel (`Portal Glide #1` zero blank horizon!)
  const foyerWall = pbrStd("#4b121c", { roughness: 0.72 });
  const foyerFloor = pbrStd("#dcd0bc", { roughness: 0.35, metalness: 0.08 });
  pbrBox(root, 12.0, 0.12, 7.5, foyerFloor, 0, 0.06, -12.0, { cast: false });
  pbrBox(root, 12.0, 6.2, 0.45, foyerWall, 0, 3.1, -15.4);
  pbrBox(root, 0.45, 6.2, 7.5, foyerWall, -5.6, 3.1, -12.0);
  pbrBox(root, 0.45, 6.2, 7.5, foyerWall, 5.6, 3.1, -12.0);
  pbrBox(root, 12.0, 0.3, 7.5, pbrStd("#3c2114", { roughness: 0.7 }), 0, 6.1, -12.0, { cast: false });
  pbrBox(root, 2.4, 0.02, 6.8, bannerRed, 0, 0.13, -11.8, { cast: false });
  addPendantLamp(root, 0, 5.9, 4.1, -12.2, "#ffe096", 2.0, 10.0);
  addPbrPointLight(root, "#ffbd66", 2.2, 8.5, 0, 2.2, -9.2);

  // 6. Storytelling Clutter: Debt Contract Table (`x = -2.25, z = 1.6`), Grain Crates & Fences
  addStoryTable(root, -2.25, 1.55, { w: 1.45, d: 0.78, ry: 0.28, coins: true, books: true, lamp: true });
  addLabeledCrate(root, -2.75, 0, 0.25, [0.95, 0.76, 0.85], "SURPLUS", "MANOR GRAIN", 0.18, true);
  addLabeledCrate(root, -2.65, 0.76, 0.20, [0.70, 0.56, 0.66], "SEED LOAN", "100% TAX", -0.15, false);
  addLabeledCrate(root, 2.65, 0, 1.4, [0.88, 0.72, 0.78], "LAND DEED", "MORTGAGE", -0.28, true);
  addLabeledCrate(root, 2.55, 0, 3.1, [0.82, 0.68, 0.74], "HARVEST", "RATION", 0.24, true);
  addBarrel(root, -3.55, 2.65, 0.95);
  addBarrel(root, 3.55, 0.35, 0.9);
  addTimberFence(root, -5.5, 3.5, -2.1, 3.6, 3, 0.92);
  addTimberFence(root, 2.1, 3.6, 5.5, 3.5, 3, 0.92);
  addTimberFence(root, 1.65, -0.4, 3.1, -0.4, 2, 0.84); // Inheritance / land divider rail

  return { id: "w4_farms", root };
}
