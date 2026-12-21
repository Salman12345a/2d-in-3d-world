/**
 * World 5 (`w5_citadel`): Vaulted Crimson Tufted & Travertine Royal Atrium + Child Sanctuary.
 * Directly evokes reference suites (`short02` tufted crimson + hanging brass lamps, `short05`
 * gleaming marble + tall arched palace windows): includes matching South Entry Arch (`z = +7.6`)
 * for seamless Portal Glide #1 arrival from `w4_farms`, grand Royal Throne Dais + Tribute Vault,
 * `"TAXES"` ledger desk, and the East Ivory Child Burial Sanctuary alcove (`x = +3.4, z = -2.8`).
 */
import * as THREE from "three";
import {
  addPbrPointLight,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrChrome,
  pbrCyl,
  pbrEmissiveSign,
  pbrStd,
} from "../../pbr_base/pbr_kit";
import type { WorldHandle } from "../shared/types";
import {
  addBarrel,
  addFramedArt,
  addLabeledCrate,
  addPendantLamp,
  addStoryTable,
  addWallSconce,
  texMarbleTile,
  texOrientalRug,
  texTuftedVelvet,
} from "../shared/ref_props";

export function buildW5Citadel(): WorldHandle {
  const root = new THREE.Group();

  // 1. Gleaming Checkered Travertine Marble Floor + Royal Crimson Carpet Runner
  const marbleTex = texMarbleTile("#ede4d2", "#cbb898", "#8f7958", [8, 8]);
  const floorMat = pbrStd("#ffffff", {
    map: marbleTex,
    roughness: 0.28,
    metalness: 0.10,
    roughnessMap: makeRoughnessNoiseTex(501, 108, 0.35, [5, 5]),
    envMapIntensity: 1.05,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const rugMat = pbrStd("#ffffff", { map: texOrientalRug("#741722", "#1c2d45", "#e2b254"), roughness: 0.82 });
  pbrBox(root, 2.55, 0.018, 11.4, rugMat, 0, 0.009, 1.4, { cast: false });

  // 2. Enclosed Tufted Velvet & Carved Limestone Palace Hall
  const velvetMat = pbrStd("#ffffff", { map: texTuftedVelvet("#631824", "#8a2334", [4, 2]), roughness: 0.68 });
  const limestone = pbrStd("#cbbba0", { roughness: 0.72, roughnessMap: makeRoughnessNoiseTex(502, 150, 0.22, [3, 3]) });
  const darkWood = pbrStd("#3c2114", { roughness: 0.62 });
  const brass = pbrBrass("#deb052", 0.24);
  const chrome = pbrChrome("#d4dae4", 0.22);

  // Back Throne Wall (`z = -5.6`) & Side Colonnade Walls (`x = ±6.2`)
  pbrBox(root, 14.5, 6.4, 0.45, velvetMat, 0, 3.2, -5.65);
  pbrBox(root, 14.5, 1.05, 0.55, darkWood, 0, 0.525, -5.58);
  pbrBox(root, 0.45, 6.4, 15.5, velvetMat, -6.2, 3.2, 1.6);
  pbrBox(root, 0.45, 6.4, 15.5, velvetMat, 6.2, 3.2, 1.6);
  // Vaulted Ceiling & Mahogany Beams
  pbrBox(root, 14.8, 0.35, 17.5, darkWood, 0, 6.35, 1.8, { cast: false });
  for (const z of [-4.2, -1.4, 1.4, 4.2, 6.8]) {
    pbrBox(root, 13.0, 0.35, 0.38, darkWood, 0, 6.02, z);
  }
  // Fluted Palace Columns (`x = ±5.65` and gallery pairs)
  for (const x of [-5.72, 5.72]) {
    for (const z of [-4.4, -1.5, 1.5, 4.5]) {
      pbrCyl(root, 0.24, 0.28, 5.9, limestone, x, 2.95, z, { seg: 14 });
      pbrCyl(root, 0.34, 0.26, 0.24, brass, x, 5.82, z, { seg: 14 });
      pbrBox(root, 0.68, 0.26, 0.68, limestone, x, 0.13, z);
    }
  }

  // Tall Sunlit Stained-Glass / Amber Arched Windows along West Wall (`x = -5.92`)
  const archWinTex = makeCanvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#fff2c2");
    gr.addColorStop(0.6, "#f7c268");
    gr.addColorStop(1, "#cc7a38");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2b160d";
    g.lineWidth = 14;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  });
  for (const wz of [-2.9, 0.0, 3.0]) {
    pbrBox(root, 0.08, 3.3, 1.55, pbrEmissiveSign(archWinTex, "#ffd884", 0.90), -5.92, 3.35, wz);
    addPbrPointLight(root, "#ffd480", 1.35, 8.0, -4.8, 3.2, wz);
  }

  // South Entry Gatehouse Portal Arch (`z = +7.6`) matching `w4_farms` for Portal Glide #1
  pbrBox(root, 1.15, 4.8, 1.85, limestone, -2.15, 2.4, 7.6);
  pbrBox(root, 1.15, 4.8, 1.85, limestone, 2.15, 2.4, 7.6);
  pbrBox(root, 5.55, 1.25, 1.95, limestone, 0, 4.35, 7.6);
  pbrBox(root, 4.2, 6.4, 0.45, velvetMat, -4.5, 3.2, 7.6);
  pbrBox(root, 4.2, 6.4, 0.45, velvetMat, 4.5, 3.2, 7.6);

  // 3. Centerpiece Royal Throne Dais (`x = 0, z = -4.0`) + Gold Crown Crest
  pbrBox(root, 4.4, 0.24, 2.8, limestone, 0, 0.12, -4.1);
  pbrBox(root, 3.4, 0.24, 2.1, limestone, 0, 0.36, -4.2);
  pbrBox(root, 2.9, 0.02, 1.8, rugMat, 0, 0.48, -4.2, { cast: false });
  // Carved Mahogany & Brass Throne Seat
  pbrBox(root, 1.05, 0.52, 0.85, darkWood, 0, 0.74, -4.35);
  pbrBox(root, 0.96, 1.48, 0.18, velvetMat, 0, 1.58, -4.72);
  pbrBox(root, 1.12, 1.56, 0.12, brass, 0, 1.62, -4.82);
  pbrBox(root, 0.14, 0.45, 0.82, brass, -0.48, 1.08, -4.35);
  pbrBox(root, 0.14, 0.45, 0.82, brass, 0.48, 1.08, -4.35);

  addFramedArt(root, 0, 3.65, -5.36, 2.25, 1.15, 0, (g, w, h) => {
    g.fillStyle = "#3f0d15"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e6b856"; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#ffe394"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 44px Georgia"; g.fillText("CROWN TRIBUTE", w / 2, h * 0.43);
    g.font = "bold 28px Arial"; g.fillText("BY ROYAL DECREE", w / 2, h * 0.72);
  });

  // 4. Right Sanctuary Alcove: Ivory Child Burial Shrine (`x = +3.5, z = -2.4`, Part 6 Emotional Core!)
  const alabaster = pbrStd("#efe9dd", { roughness: 0.42, metalness: 0.08 });
  pbrBox(root, 2.65, 0.22, 2.25, alabaster, 3.5, 0.11, -2.4);
  pbrBox(root, 1.55, 0.62, 1.15, alabaster, 3.5, 0.52, -2.4);
  pbrBox(root, 1.65, 0.06, 1.25, brass, 3.5, 0.84, -2.4);
  // Carved ivory beads, chalice, gilded miniature amulet gleaming under sanctuary light
  for (const [ix, iz, r] of [[3.2, -2.35, 0.08], [3.5, -2.45, 0.11], [3.8, -2.3, 0.07]] as const) {
    pbrCyl(root, r, r * 0.7, 0.22, brass, ix, 0.98, iz, { seg: 12 });
  }
  const shrineTitle = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#3d2618"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d9a84e"; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#ffe49c"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 40px Georgia"; g.fillText("INHERITED STATUS", w / 2, h * 0.40);
    g.fillStyle = "#f2c872"; g.font = "bold 28px Arial"; g.fillText("IVORY & GOLD • AGE 10", w / 2, h * 0.70);
  });
  pbrBox(root, 1.45, 0.68, 0.08, pbrStd("#ffffff", { map: shrineTitle, roughness: 0.45 }), 3.5, 1.85, -3.55);
  addWallSconce(root, 2.35, 2.25, -3.58, 0, "#ffe09a", 1.45, 5.5);
  addWallSconce(root, 4.65, 2.25, -3.58, 0, "#ffe09a", 1.45, 5.5);
  // Velvet sanctuary stanchions
  for (const [sx, sz] of [[2.22, -1.32], [4.78, -1.32]] as const) {
    pbrCyl(root, 0.032, 0.04, 0.82, brass, sx, 0.41, sz, { seg: 10 });
  }
  pbrBox(root, 2.56, 0.045, 0.045, pbrStd("#7e1824", { roughness: 0.65 }), 3.5, 0.72, -1.32);

  // 5. Overhead Hanging Brass Chandeliers + Vault Chests + Tax Ledger Desk
  addPendantLamp(root, 0, 6.0, 4.15, -2.5, "#ffe096", 2.0, 10.5);
  addPendantLamp(root, 0, 6.0, 4.25, 1.6, "#ffe096", 1.85, 10.5);
  addPendantLamp(root, -3.2, 6.0, 3.85, -0.5, "#ffd484", 1.5, 8.5);
  addPendantLamp(root, 3.5, 6.0, 3.55, -2.3, "#ffe4a8", 1.6, 7.0);

  // Royal Tax Desk (`x = -2.45, z = 0.35`) + Vault Chests & `"TRIBUTE"` Crates
  addStoryTable(root, -2.45, 0.35, { w: 1.65, d: 0.88, ry: 0.28, coins: true, books: true, lamp: true });
  // Brass-bound Royal Tribute Vault Chest (`x = -3.6, z = -3.3`)
  pbrBox(root, 1.25, 0.72, 0.78, darkWood, -3.5, 0.36, -3.2, { ry: 0.32 });
  pbrBox(root, 1.28, 0.08, 0.82, brass, -3.5, 0.72, -3.2, { ry: 0.32 });
  addLabeledCrate(root, -4.15, 0, 2.35, [0.95, 0.76, 0.85], "ROYAL TAX", "TREASURY", 0.25, true);
  addLabeledCrate(root, -4.05, 0.76, 2.30, [0.70, 0.56, 0.65], "BULLION", "SEALED", -0.14, false);
  addLabeledCrate(root, 3.95, 0, 2.45, [0.92, 0.72, 0.82], "TRIBUTE", "GRAIN & GOLD", -0.32, true);
  addBarrel(root, 4.55, 0.45, 0.95);
  addBarrel(root, -4.55, -1.65, 1.0);
  return { id: "w5_citadel", root };
}
