/**
 * World 3 (`w3_hunt`): Sun-Baked Savanna Hunting Canyon, Grazing Herd & Rocky Ankle-Slip Slope.
 * Built for `ancestors` Part 3 (`f=236..1258`): stalk boulders -> startled fleeing gazelles -> ankle slip -> dusk limp.
 */
import * as THREE from "three";
import {
  KitBatch, lam, box, cyl, groundDisc, addHorizonHills, addForkedTree,
  addRockCluster, addBotanicalClump, getKitMats,
} from "../shared/kit3d";
import { dryEarthHD } from "../shared/paint";
import type { WorldHandle } from "../shared/types";

const buildGazelle = (bodyMat: THREE.Material, hornMat: THREE.Material): THREE.Group => {
  const g = new THREE.Group();
  box(g, 0.36, 0.34, 0.86, bodyMat, 0, 0.72, 0);
  box(g, 0.16, 0.42, 0.18, bodyMat, 0, 0.96, 0.34, 0, -0.35);
  box(g, 0.18, 0.16, 0.30, bodyMat, 0, 1.18, 0.48);
  cyl(g, 0.02, 0.025, 0.24, hornMat, -0.05, 1.34, 0.42, -0.3, 0.15, 6);
  cyl(g, 0.02, 0.025, 0.24, hornMat, 0.05, 1.34, 0.42, -0.3, -0.15, 6);
  for (const [lx, lz] of [[-0.11, 0.30], [0.11, 0.30], [-0.11, -0.32], [0.11, -0.32]] as const) {
    cyl(g, 0.035, 0.025, 0.58, bodyMat, lx, 0.30, lz, 0, 0, 6);
  }
  return g;
};

export function buildHuntWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = getKitMats();

  // Warm muted sandstone canyon ground + terraced mesa cliffs framing horizon
  const earthTex = dryEarthHD().clone();
  earthTex.repeat.set(32, 32); earthTex.needsUpdate = true;
  groundDisc(root, 140, lam("w3_ground", () => ({ map: earthTex, color: "#bda488" })), 0);
  addHorizonHills(root, "#b87a48", 96, 0.36, 14, 37);

  // Organic sandstone boulder cliff outcrops flanking left & right canyon walls (`x = +-13.5`)
  for (let i = 0; i < 6; i++) {
    const cz = -2 - i * 5.2;
    addRockCluster(root, -12.8 - (i % 2) * 0.9, 0, cz, "#9f6f50", 2.8 + (i % 2) * 0.5);
    addRockCluster(root, -14.8, 1.4, cz + 0.8, "#8c6148", 3.1 + (i % 3) * 0.4);
    addRockCluster(root, 13.0 + (i % 2) * 0.8, 0, cz - 0.6, "#9f6f50", 2.7 + (i % 2) * 0.5);
  }

  // Multi-rock ambush outcrops, dry savanna grass clumps & slip stones beside Hero (`z=-14.25`)
  for (const [rx, rz, sc] of [[-2.4, -1.6, 1.25], [2.7, -2.4, 1.4], [-1.7, -7.8, 1.1], [2.0, -9.2, 1.3], [1.05, -14.3, 0.92]] as const) {
    addRockCluster(root, rx, 0, rz, "#997c62", sc);
    addBotanicalClump(root, rx - 0.6 * sc, 0, rz + 0.5 * sc, "#8c8242", "#b8a65a", 0.9);
  }
  for (const [gx, gz] of [[-3.8, -5.0], [3.5, -6.2], [-3.2, -12.4], [3.8, -13.8], [-4.5, -16.2], [4.2, -17.5]] as const) {
    addBotanicalClump(root, gx, 0, gz, "#877c3e", "#baa85e", 1.15);
  }

  // Savanna acacia trees
  const kb = new KitBatch();
  [[-9.5, -5.0, 1.2], [9.8, -11.0, 1.15], [-10.2, -22.0, 1.25]].forEach(([tx, tz, sc], idx) => {
    addForkedTree(kb, km, [tx, 0, tz], { height: 5.4 * sc, seed: 300 + idx });
  });
  kb.build(root, true);

  // 4 Animated Gazelle silhouettes grazing peacefully -> bolting east on fright
  const gMat = lam("w3_gazelle", () => ({ color: "#c99252" }));
  const hMat = lam("w3_horn", () => ({ color: "#4c382c" }));
  const herd: { mesh: THREE.Group; baseX: number; baseZ: number; phase: number }[] = [];
  for (const [gx, gz, ph] of [[-1.6, -18.5, 0], [0.8, -19.2, 1.4], [2.9, -18.0, 2.7], [-3.8, -19.8, 3.8]] as const) {
    const g = buildGazelle(gMat, hMat);
    g.position.set(gx, 0, gz);
    g.rotation.y = Math.PI * 0.42;
    root.add(g);
    herd.push({ mesh: g, baseX: gx, baseZ: gz, phase: ph });
  }

  return {
    id: "w3_hunt",
    root,
    update: (f: number) => {
      const spook = Math.max(0, Math.min(1, (f - 492) / 95));
      for (const h of herd) {
        if (spook <= 0) {
          h.mesh.position.set(h.baseX, 0, h.baseZ);
          h.mesh.rotation.y = Math.PI * 0.45 + 0.1 * Math.sin(f * 0.04 + h.phase);
          h.mesh.position.y = 0;
        } else {
          const runDist = spook * spook * 38;
          h.mesh.position.set(h.baseX + runDist, Math.abs(Math.sin(f * 0.45 + h.phase)) * 0.55, h.baseZ - runDist * 0.25);
          h.mesh.rotation.y = Math.PI * 0.55;
        }
      }
    },
  };
}
