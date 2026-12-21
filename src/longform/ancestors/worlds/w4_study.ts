/**
 * World 4 (`w4_study`): Anthropologist Richard Lee's Observation Porch + Sunny Ju'hoansi Settlement.
 * Features open field journal, brass stopwatch, and crisp "12-19 HRS / WK" comparison monolith.
 */
import * as THREE from "three";
import {
  KitBatch, lam, lamPhong, box, cyl, groundDisc, addHorizonHills, addCampfire,
  addHideShelter, addForkedTree, addRivetedCrate, addBookProp, addDeskClutter,
  addBotanicalClump, addRockCluster, beveledPlanksHD, getKitMats,
} from "../shared/kit3d";
import { ctex, grass, dryEarthHD } from "../shared/paint";
import type { WorldHandle } from "../shared/types";

const makeChartTex = () =>
  ctex("w4_lee_chart", 512, 384, (g) => {
    g.fillStyle = "#f4ead4"; g.fillRect(0, 0, 512, 384);
    g.strokeStyle = "#6b482c"; g.lineWidth = 14; g.strokeRect(10, 10, 492, 364);
    g.fillStyle = "#3a2c24"; g.font = "bold 36px sans-serif";
    g.fillText("FOOD HOURS / WEEK", 64, 62);
    // Ju'hoansi short turquoise bar vs modern towering brick bar
    g.fillStyle = "#3f9c92"; g.fillRect(104, 210, 110, 118);
    g.fillStyle = "#b8503c"; g.fillRect(298, 104, 110, 224);
    g.fillStyle = "#ffffff"; g.font = "bold 30px sans-serif";
    g.fillText("12-19", 116, 276);
    g.fillText("40+", 324, 220);
    g.fillStyle = "#48362a"; g.font = "bold 24px sans-serif";
    g.fillText("JU'HOANSI", 90, 358);
    g.fillText("MODERN", 302, 358);
  });

export function buildStudyWorld(): WorldHandle & { watchHand: THREE.Object3D } {
  const root = new THREE.Group();
  const km = getKitMats();

  // Warm sunlit Kalahari grass + acacia hills (muted ochre-sage earth, matches reference palette)
  const gTex = grass().clone();
  gTex.repeat.set(14, 14); gTex.needsUpdate = true;
  groundDisc(root, 130, lam("w4_grass", () => ({ map: gTex, color: "#9cb88a" })), 0);
  addHorizonHills(root, "#b8905e", 100, 0.24, 14, 44);

  // Foreground raised expedition timber porch (`z: 2.5..9.5, y=0.55`) overlooking sunny clearing
  const deckTex = beveledPlanksHD("w4_deck", { baseHex: "#a87849", seamHex: "#7b502b", repeat: [3, 2] });
  box(root, 9.6, 0.56, 6.2, lam("w4_deck", () => ({ map: deckTex })), 0, 0.28, 6.0);
  // Broad stepped walkway descending smoothly into village clearing (`z=1.5..2.9`)
  box(root, 3.6, 0.28, 1.5, lam("w4_step", () => ({ map: deckTex })), 0, 0.14, 2.3);

  // Observation canopy poles + railings + Field Desk (`x=-0.9, z=5.2`)
  const kb = new KitBatch();
  const poleMat = lam("w4_pole", () => ({ color: "#6e4728" }));
  const railMat = lam("w4_rail", () => ({ color: "#845834" }));
  for (const [px, pz] of [[-4.4, 3.2], [4.4, 3.2], [-4.4, 8.8], [4.4, 8.8]] as const) {
    cyl(root, 0.09, 0.10, 3.4, poleMat, px, 2.25, pz, 0, 0, 8);
  }
  box(root, 9.8, 0.10, 6.6, lam("w4_tarp", () => ({ color: "#dfd0b0" })), 0, 3.95, 6.0);

  // Veranda timber perimeter railings (leaving central stair aperture x=-1.9..1.9 open)
  for (const [rx, rw] of [[-3.3, 2.5], [3.3, 2.5]] as const) {
    box(root, rw, 0.07, 0.09, railMat, rx, 1.38, 3.05);
    for (let bx = rx - 0.9; bx <= rx + 0.95; bx += 0.6) {
      cyl(root, 0.032, 0.035, 0.80, railMat, bx, 0.96, 3.05, 0, 0, 6);
    }
  }
  for (const sx of [-4.65, 4.65]) {
    box(root, 0.09, 0.07, 5.8, railMat, sx, 1.38, 6.0);
    for (let bz = 3.6; bz <= 8.5; bz += 0.82) {
      cyl(root, 0.032, 0.035, 0.80, railMat, sx, 0.96, bz, 0, 0, 6);
    }
  }
  box(root, 9.4, 0.07, 0.09, railMat, 0, 1.38, 8.95);

  box(root, 2.2, 0.10, 1.05, poleMat, -0.8, 1.44, 5.2);
  for (const lx of [-1.75, 0.15]) for (const lz of [4.8, 5.6]) cyl(root, 0.045, 0.04, 0.88, poleMat, lx, 1.0, lz);
  // Expedition camp stool behind field desk + rolled map scroll
  cyl(root, 0.24, 0.22, 0.06, railMat, -0.8, 1.06, 6.1, 0, 0, 10);
  cyl(root, 0.04, 0.045, 0.50, poleMat, -0.8, 0.81, 6.1, 0, 0, 8);
  cyl(root, 0.06, 0.06, 0.58, lam("w4_scroll", () => ({ color: "#efe3c4" })), -1.45, 1.54, 4.95, 0, 0.35, 10);
  addBookProp(kb, km, [-1.2, 1.50, 5.2], { open: true, yaw: 0.2, title: "JU'HOANSI", coverHex: "#8f3f36" });
  addDeskClutter(kb, km, [-0.2, 1.50, 5.2]);
  addRivetedCrate(kb, km, [2.8, 0.56, 6.8], { yaw: 0.35, size: 0.9, label: "SUPPLIES" });
  addRivetedCrate(kb, km, [-3.3, 0.56, 7.2], { yaw: -0.22, size: 0.78, label: "NOTES" });

  // Brass Stopwatch on Desk + hanging brass hurricane lantern overhead
  const brassM = lamPhong("w4_brass", () => ({ color: "#ebb846", shininess: 65 }));
  cyl(root, 0.18, 0.18, 0.06, brassM, -0.65, 1.54, 4.95, Math.PI / 2 - 0.3, 0, 16);
  const watchHand = new THREE.Group();
  watchHand.position.set(-0.65, 1.54, 4.91);
  box(watchHand, 0.025, 0.13, 0.02, lam("w4_whand", () => ({ color: "#3e2f38" })), 0, 0.05, 0);
  root.add(watchHand);
  cyl(root, 0.015, 0.015, 0.52, poleMat, -0.8, 3.66, 5.2, 0, 0, 6);
  cyl(root, 0.14, 0.10, 0.24, brassM, -0.8, 3.36, 5.2, 0, 0, 10);

  // Sunny Ju'hoansi Settlement Clearing (`z=-2..-20, y=0`)
  const dTex = dryEarthHD().clone();
  dTex.repeat.set(4, 4); dTex.needsUpdate = true;
  const clear = new THREE.Mesh(new THREE.CircleGeometry(10.5, 48), lam("w4_clear", () => ({ map: dTex, color: "#bda88c" })));
  clear.rotation.x = -Math.PI / 2; clear.position.set(0, 0.012, -10.5); clear.receiveShadow = true;
  root.add(clear);

  addCampfire(root, -0.5, 0, -10.5, 1.05);
  addHideShelter(root, -6.0, 0, -12.0, 0.9, 1.0);
  addHideShelter(root, 5.8, 0, -14.2, -1.1, 1.0);
  addHideShelter(root, -1.2, 0, -17.5, 0.1, 0.95);
  // Natural acacia scrub, savanna grasses, and sandstone boulders framing village
  for (const [bx, bz, bsc, ber] of [[-8.2, -7.2, 1.15, true], [7.8, -8.8, 1.05, false], [-7.5, -16.8, 1.2, false], [7.4, -18.0, 1.1, true]] as const) {
    addBotanicalClump(root, bx, 0, bz, "#758f48", "#9cb462", bsc, ber);
  }
  addRockCluster(root, -7.6, 0, -5.2, "#9a8268", 1.1);
  addRockCluster(root, 7.6, 0, -11.4, "#947c62", 1.05);

  // Carved Wooden Ethnography Comparison Chart Board (`x=3.8, z=-9.2`)
  box(root, 0.24, 3.2, 0.24, poleMat, 3.0, 1.6, -9.2);
  box(root, 0.24, 3.2, 0.24, poleMat, 5.4, 1.6, -9.2);
  box(root, 2.7, 2.0, 0.12, lam("w4_board_bg", () => ({ color: "#784d2c" })), 4.2, 2.1, -9.2);
  box(root, 2.45, 1.80, 0.04, lam("w4_board_face", () => ({ map: makeChartTex() })), 4.2, 2.1, -9.12);

  [[-9.5, -5.0, 1.15], [9.5, -4.5, 1.2], [-10.5, -18.0, 1.25], [9.8, -19.5, 1.15]].forEach(([tx, tz, sc], idx) => {
    addForkedTree(kb, km, [tx, 0, tz], { height: 5.4 * sc, seed: 400 + idx });
  });
  kb.build(root, true);

  return {
    id: "w4_study",
    root,
    watchHand,
    update: (f: number) => {
      watchHand.rotation.z = -(f / 30) * 0.85;
    },
  };
}
