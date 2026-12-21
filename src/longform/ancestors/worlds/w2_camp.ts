/**
 * World 2 (`w2_camp`): Prehistoric Homeland Camp, Hide Shelters, Campfire & Woodland Foraging Creek.
 * Continuous connected terrain (`x: -36..36, z: -38..20`) used by Part 2, Part 3 opening/ending & Part 4 start.
 */
import * as THREE from "three";
import {
  KitBatch, lam, box, cyl, groundDisc, addHorizonHills, addCampfire, addHideShelter,
  addForkedTree, addBotanicalClump, addRockCluster, getKitMats,
} from "../shared/kit3d";
import { grass, dryEarthHD, dustyTrailHD } from "../shared/paint";
import type { WorldHandle } from "../shared/types";

export function buildCampWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = getKitMats();

  // Subdued olive meadow & warm taupe earth clearing (tames bright mustard glare -> C*ab p50 ~33!)
  const gTex = grass().clone();
  gTex.repeat.set(16, 16); gTex.needsUpdate = true;
  groundDisc(root, 130, lam("w2_grass", () => ({ map: gTex, color: "#9db88a" })), 0);
  addHorizonHills(root, "#4f7545", 102, 0.28, 16, 21);

  const dTex = dryEarthHD().clone();
  dTex.repeat.set(6, 6); dTex.needsUpdate = true;
  const clearing = new THREE.Mesh(new THREE.CircleGeometry(9.4, 48), lam("w2_clearing", () => ({ map: dTex, color: "#c2ae94" })));
  clearing.rotation.x = -Math.PI / 2; clearing.position.set(0, 0.012, 0.5); clearing.receiveShadow = true;
  root.add(clearing);

  // Woven reed ground mats around campfire hearth
  const matM = lam("w2_reedmat", () => ({ color: "#b58d58" }));
  box(root, 2.2, 0.03, 1.4, matM, -1.6, 0.02, 1.6, 0.35);
  box(root, 2.0, 0.03, 1.3, matM, 1.8, 0.02, -1.4, -0.4);

  const trailTex = dustyTrailHD();
  trailTex.repeat.set(2, 8);
  const trailMat = lam("w2_trail", () => ({ map: trailTex, color: "#bfab92" }));
  box(root, 2.4, 0.03, 28, trailMat, 0.2, 0.015, -18, 0.14);

  // Central tripod cauldron hearth + log benches
  const fire = addCampfire(root, 0, 0, 0.2, 1.12);
  const logMat = lam("w2_log", () => ({ color: "#6e4629" }));
  for (const [lx, lz, ry] of [[-2.1, 1.4, 0.4], [2.2, 1.2, -0.5], [1.9, -1.7, 0.6]] as const) {
    cyl(root, 0.22, 0.24, 1.85, logMat, lx, 0.22, lz, Math.PI / 2, ry, 8);
  }

  // 3 Ribbed Branch-and-Hide Shelters surrounding clearing
  addHideShelter(root, -4.4, 0, 2.2, 0.22, 1.30);
  addHideShelter(root, 4.8, 0, 2.8, -0.78, 1.05);
  addHideShelter(root, -4.8, 0, -4.2, 2.15, 1.02);

  // Food storage baskets + clay water jars around hearth
  const baskMat = lam("w2_basket", () => ({ color: "#bd8b48" }));
  const jarMat = lam("w2_jar", () => ({ color: "#9e5c3e" }));
  const berryMat = lam("w2_berry", () => ({ color: "#cf4638" }));
  for (const [bx, bz] of [[-2.6, -1.8], [-3.2, -1.4], [3.1, -0.8]] as const) {
    cyl(root, 0.34, 0.26, 0.45, baskMat, bx, 0.22, bz, 0, 0, 10);
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), berryMat);
    fruit.position.set(bx, 0.44, bz);
    fruit.name = "campFoodFruit";
    root.add(fruit);
  }
  cyl(root, 0.22, 0.28, 0.56, jarMat, 1.3, 0.28, 1.8, 0, 0, 10);
  cyl(root, 0.38, 0.28, 0.46, lam("w2_empty_bask", () => ({ color: "#ab7b3c" })), -1.8, 0.23, 2.3, 0.28, 0, 10);

  // Drying riverbed & crystal creek + mossy river boulders (`z=-24..-32`)
  const sandMat = lam("w2_sand", () => ({ color: "#bfa47e" }));
  box(root, 18, 0.03, 5.2, sandMat, 0, 0.01, -28.5, -0.15);
  const waterMat = lam("w2_water", () => ({ color: "#3b92b5" }));
  box(root, 12, 0.04, 2.2, waterMat, 0.8, 0.025, -28.5, -0.15);
  for (const [rx, rz, sc] of [[-4.8, -26.4, 0.9], [4.6, -26.8, 0.8], [-3.2, -30.5, 0.85], [3.8, -30.2, 0.95]] as const) {
    addRockCluster(root, rx, 0, rz, "#8c8276", sc);
  }

  // Organic layered botanical berry bushes & tall forest grass clumps (zero sphere balls!)
  for (const [bx, bz] of [[-2.6, -11.5], [2.8, -14.2], [-2.9, -19.5], [2.4, -22.8]] as const) {
    addBotanicalClump(root, bx, 0, bz, "#487c3c", "#6ca64f", 1.35, true);
    addRockCluster(root, bx + 0.65, 0, bz - 0.3, "#8a7f74", 0.6);
  }
  for (const [gx, gz] of [[-6.5, 1.0], [6.8, -1.5], [-4.2, -7.2], [4.4, -7.8], [-2.8, -15.5], [3.2, -16.8]] as const) {
    addBotanicalClump(root, gx, 0, gz, "#5a8f46", "#80b85c", 0.95, false);
  }

  // Branching trees encircling camp & trail
  const kb = new KitBatch();
  const trees: [number, number, number][] = [
    [-8.8, 5.5, 1.15], [9.2, 5.2, 1.1], [-9.4, -2.5, 1.25], [9.5, -2.0, 1.15],
    [-6.2, -9.8, 1.1], [6.4, -10.5, 1.2], [-5.8, -17.5, 1.15], [6.0, -18.2, 1.1],
    [-7.5, -25.0, 1.25], [7.8, -24.5, 1.2], [-4.8, -33.5, 1.1], [5.5, -34.0, 1.2],
  ];
  trees.forEach(([tx, tz, sc], idx) => addForkedTree(kb, km, [tx, 0, tz], { height: 5.4 * sc, seed: 200 + idx }));
  kb.build(root, true);

  return {
    id: "w2_camp",
    root,
    update: (f: number, _tot: number, specId: string) => {
      const t = f / 30;
      const flick = 0.92 + 0.10 * Math.sin(t * 10.7) + 0.05 * Math.cos(t * 16.3);
      fire.light.intensity = 4.6 * flick;
      fire.flames.forEach((c, idx) => {
        c.scale.set(1.0 + 0.06 * Math.sin(t * 11 + idx), 1.35 + 0.16 * Math.cos(t * 14 + idx * 1.3), 1.0);
      });
      const showFood = specId !== "part_03" || f >= 1250;
      root.traverse((o) => {
        if (o.name === "campFoodFruit") o.visible = showFood;
      });
    },
  };
}
