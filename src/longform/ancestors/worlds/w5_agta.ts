/**
 * World 5 (`w5_agta`): Upland Agta Terraced Farm Slopes vs Quiet Forest Edge.
 * Highlights the irony of agricultural labor (`"tended to have less leisure time, especially women"`).
 */
import * as THREE from "three";
import {
  KitBatch, lam, box, cyl, groundDisc, addHorizonHills, addForkedTree,
  addRivetedCrate, addBotanicalClump, addRockCluster, getKitMats,
} from "../shared/kit3d";
import { grass, dryEarthHD } from "../shared/paint";
import type { WorldHandle } from "../shared/types";

export function buildAgtaWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = getKitMats();

  const gTex = grass().clone();
  gTex.repeat.set(16, 16); gTex.needsUpdate = true;
  groundDisc(root, 130, lam("w5_grass", () => ({ map: gTex, color: "#9ab485" })), 0);
  addHorizonHills(root, "#5b7c54", 104, 0.34, 14, 62);

  // Three stepped dark-tilled agricultural terraces (`z=-2..-14`) on right/center vs calm forest edge on left (`x < -6`)
  const soilTex = dryEarthHD().clone();
  soilTex.repeat.set(4, 2); soilTex.needsUpdate = true;
  const soilMat = lam("w5_soil", () => ({ map: soilTex, color: "#8c7860" }));
  const bermMat = lam("w5_berm", () => ({ color: "#73573b" }));
  const fenceMat = lam("w5_fence", () => ({ color: "#a18848" }));

  for (let row = 0; row < 3; row++) {
    const y = row * 0.45;
    const z = -2.5 - row * 5.0;
    box(root, 16.5, 0.45 + y, 4.4, bermMat, 1.5, (0.45 + y) * 0.5, z);
    box(root, 16.1, 0.06, 4.1, soilMat, 1.5, 0.46 + y, z);
    // Low woven bamboo terrace border rail along front retention edge
    box(root, 16.1, 0.06, 0.06, fenceMat, 1.5, 0.62 + y, z + 2.02);
    for (let px = -5.8; px <= 9.0; px += 3.6) {
      cyl(root, 0.04, 0.045, 0.34, fenceMat, px, 0.56 + y, z + 2.02, 0, 0, 6);
    }
    // Organic botanical rice/taro crop clumps along each terrace (zero plastic cones!)
    let ci = 0;
    for (let cx = -5.2; cx <= 8.2; cx += 1.9) {
      for (const czOff of [-0.95, 0.75]) {
        const sc = 0.62 + ((ci + row) % 3) * 0.09;
        addBotanicalClump(root, cx, 0.48 + y, z + czOff, "#5d8c42", "#7fb354", sc, false);
        ci++;
      }
    }
  }

  // Bamboo irrigation trough along right terrace edge + wooden farm hoe leaning by crates
  const bamMat = lam("w5_bamboo", () => ({ color: "#a8914b" }));
  cyl(root, 0.14, 0.14, 12.0, bamMat, 7.6, 1.45, -7.5, Math.PI / 2 - 0.1, 0, 8);
  cyl(root, 0.032, 0.032, 1.55, lam("w5_hoe_handle", () => ({ color: "#6e4728" })), -2.5, 1.12, -2.55, 0.18, 0, 6);
  box(root, 0.36, 0.12, 0.08, lam("w5_hoe_blade", () => ({ color: "#5d6068" })), -2.5, 0.54, -2.42);

  // Stacked heavy harvest crates & woven grain sacks
  const kb = new KitBatch();
  addRivetedCrate(kb, km, [-3.2, 0.48, -2.5], { yaw: 0.22, size: 0.95, label: "HARVEST" });
  addRivetedCrate(kb, km, [-4.1, 0.48, -3.4], { yaw: -0.3, size: 0.82, label: "GRAIN" });

  // Natural mossy boulders and wild forest undergrowth along shaded forest edge (`x=-8..-12`)
  addRockCluster(root, -7.6, 0, 0.4, "#857a6c", 1.1);
  addRockCluster(root, -8.2, 0, -7.6, "#7a7062", 1.25);
  addBotanicalClump(root, -8.5, 0, -1.8, "#527d3b", "#75a351", 1.25, true);
  addBotanicalClump(root, -9.2, 0, -9.2, "#4f7839", "#729e4f", 1.15, true);
  addRockCluster(root, 10.6, 0, -8.2, "#877a6a", 1.15);

  // Lush shady forest boundary on the left (`x=-8..-13`)
  [[-8.2, 2.5, 1.2], [-9.4, -4.5, 1.25], [-10.0, -11.5, 1.15], [10.8, -5.0, 1.15]].forEach(([tx, tz, sc], idx) => {
    addForkedTree(kb, km, [tx, 0, tz], { height: 5.4 * sc, seed: 500 + idx });
  });
  kb.build(root, true);

  return { id: "w5_agta", root };
}
