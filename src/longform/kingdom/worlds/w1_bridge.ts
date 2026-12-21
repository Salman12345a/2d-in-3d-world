/**
 * World 1 — The Stone Arch Bridge, River Rapids & Tollhouse Gallery (`w1_bridge.ts`).
 * Features Milo's leaning cart + donkey, tollkeeper's ledger desk, river ferry ruins view,
 * waiting cart jam, and realistic curiosity wall frames (`five_kingdoms`, `ferry_disaster`, `wheat_seal`).
 */
import * as THREE from "three";
import {
  makeRoughnessNoiseTex,
  pbrBox,
  pbrGlass,
  pbrLacquer,
  pbrStd,
  pbrWetGround,
} from "../../pbr_base/pbr_kit";
import type { WorldHandle } from "../../pbr_base/types";
import {
  addBarrel,
  addBoulderCluster,
  addFoliageTree,
  addLabeledCrate,
  addPendantLamp,
  addTimberFence,
  addWallSconce,
  texCobbleStone,
  texPlankFloor,
  texWallpaperStripe,
} from "../../rich_vs_poor/shared/ref_props";
import { addOutfittersCounter } from "../../../shorts_pbr/short_props";
import { addKingdomWallExhibit } from "../shared/exhibits";
import { addDonkey, addMiloCart, addPetitionSign } from "../shared/hero_props";

export function buildBridgeWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Winding emerald river below (`y = -2.2`) flanked by steep terraced riverbanks
  const meadowMat = pbrWetGround("#4b6638", 601, [10, 10]);
  const valley = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), meadowMat);
  valley.position.set(0, -2.25, 0);
  valley.rotation.x = -Math.PI / 2;
  valley.receiveShadow = true;
  valley.renderOrder = -2;
  root.add(valley);

  const riverMat = pbrGlass("#3a7c8c", { opacity: 0.72, roughness: 0.08, ior: 1.33, seed: 602 });
  const river = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.25, 90), riverMat);
  river.position.set(0, -2.05, 0);
  river.receiveShadow = true;
  root.add(river);

  // Stone river embankments & approach roads (`y = 0`, road deck top `y = 0.14`)
  const roadMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7b7468", "#4d463e", 21, [10, 4]),
    roughness: 0.66,
    roughnessMap: makeRoughnessNoiseTex(603, 140, 0.34, [4, 4]),
  });
  const cliffStone = pbrStd("#6a6258", { roughness: 0.86, roughnessMap: makeRoughnessNoiseTex(604, 152, 0.36, [3, 3]) });
  const earthMat = pbrWetGround("#5c4a38", 605, [6, 6]);

  // West bank (`x <= -5.2`) & East bank (`x >= +5.2`) up to `y = 0`
  pbrBox(root, 26, 2.5, 42, earthMat, -18.2, -1.25, 0, { cast: false, radius: 0.12 });
  pbrBox(root, 26, 2.5, 42, earthMat, 18.2, -1.25, 0, { cast: false, radius: 0.12 });
  const westRoad = pbrBox(root, 18, 0.28, 5.2, roadMat, -14.2, 0.0, 0, { cast: false, radius: 0.02 });
  const eastRoad = pbrBox(root, 18, 0.28, 5.2, roadMat, 14.2, 0.0, 0, { cast: false, radius: 0.02 });
  const plazaApron = pbrBox(root, 9.5, 0.28, 9.5, roadMat, 5.5, 0.0, -3.5, { cast: false, radius: 0.02 });
  westRoad.renderOrder = -2;
  eastRoad.renderOrder = -2;
  plazaApron.renderOrder = -2;

  // 2. Main Stone Arch Bridge spanning the river (`x: -5.5..+5.5`, deck `y = 0.14`)
  const bridgeDeck = pbrBox(root, 11.4, 0.34, 4.9, roadMat, 0, -0.03, 0, { cast: false, radius: 0.02 });
  bridgeDeck.renderOrder = -2;
  // Low stone parapets (`y = 0.14..0.76`) keeping characters cleanly clear
  for (const pz of [-2.30, 2.30]) {
    pbrBox(root, 11.2, 0.62, 0.32, cliffStone, 0, 0.45, pz, { radius: 0.03 });
    for (const px of [-5.2, -2.6, 0.0, 2.6, 5.2]) {
      pbrBox(root, 0.46, 0.84, 0.46, cliffStone, px, 0.54, pz, { radius: 0.03 });
    }
  }
  // Bridge piers down into river + middle-arch structural cracks visible when Milo looks down!
  for (const px of [-4.8, 0.0, 4.8]) {
    pbrBox(root, 1.35, 3.2, 5.2, cliffStone, px, -1.65, 0, { radius: 0.06 });
  }
  const crackMat = pbrStd("#221d1a", { roughness: 0.94 });
  pbrBox(root, 0.14, 1.05, 0.14, crackMat, 0.16, -0.68, 2.62, { rz: 0.34 });
  pbrBox(root, 0.10, 0.82, 0.14, crackMat, -0.22, -0.82, 2.62, { rz: -0.25 });

  // 3. Open-Front Stone Tollhouse & Curiosity Exhibit Gallery on East Bank (`x = +6.6, z = -4.8`)
  const plankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7d5230", "#55351c", 23, [5, 4]),
    roughness: 0.62,
  });
  const tollPaper = pbrStd("#ffffff", {
    map: texWallpaperStripe("#4d626e", "#3b4d57", "#d1b87d", [4, 2]),
    roughness: 0.74,
  });
  const darkTimber = pbrLacquer("#462a17", { roughness: 0.52 });

  const tollhouse = new THREE.Group();
  tollhouse.position.set(6.4, 0, -4.6);
  const tDeck = pbrBox(tollhouse, 7.6, 0.14, 4.8, plankMat, 0, 0.07, 0, { cast: false, radius: 0.02 });
  tDeck.renderOrder = -2;
  // Back & side stone/timber walls (`z = -2.2`)
  pbrBox(tollhouse, 7.5, 4.2, 0.32, tollPaper, 0, 2.2, -2.22, { radius: 0.04 });
  pbrBox(tollhouse, 0.32, 4.2, 4.6, cliffStone, -3.65, 2.2, 0, { radius: 0.04 });
  pbrBox(tollhouse, 0.32, 4.2, 4.6, cliffStone, 3.65, 2.2, 0, { radius: 0.04 });
  pbrBox(tollhouse, 7.9, 0.28, 5.0, darkTimber, 0, 4.38, 0, { cast: false, radius: 0.03 });
  // Toll desk inside doorway
  addOutfittersCounter(tollhouse, -0.1, 0.14, -0.55, 0);
  addPendantLamp(tollhouse, 0, 4.25, 3.15, -0.45, "#ffd484", 1.5, 8.5);
  addWallSconce(tollhouse, -3.25, 2.95, -1.98, 0, "#ffd484", 1.1, 7.0);
  addWallSconce(tollhouse, 3.25, 2.95, -1.98, 0, "#ffd484", 1.1, 7.0);

  // Realism Wall Exhibits inside the Tollhouse Gallery (`five_kingdoms`, `ferry_disaster`, `wheat_seal` teaser!)
  addKingdomWallExhibit(tollhouse, "five_kingdoms", -2.10, 2.25, -2.02, 1.85, 2.30, 0, -1.2);
  addKingdomWallExhibit(tollhouse, "ferry_disaster", 0.15, 2.28, -2.02, 1.85, 2.30, 0, 1.1);
  addKingdomWallExhibit(tollhouse, "wheat_seal", 2.35, 2.22, -2.02, 1.65, 2.05, 0, -0.8);
  root.add(tollhouse);

  // Secondary Roadside Inn Pavilion facing bridge on East Bank (`x = +12.5, z = 4.2`) closing the horizon
  const stucco = pbrStd("#dfd0b4", { roughness: 0.80 });
  const brick = pbrStd("#9b4f3a", { roughness: 0.84 });
  pbrBox(root, 6.2, 5.6, 5.4, stucco, 14.5, 2.7, -3.5, { ry: -0.15, radius: 0.05 });
  pbrBox(root, 6.6, 0.38, 5.8, darkTimber, 14.5, 5.6, -3.5, { ry: -0.15, cast: false });
  pbrBox(root, 6.4, 5.4, 5.4, brick, 12.2, 2.6, 5.4, { ry: 0.18, radius: 0.05 });
  pbrBox(root, 6.8, 0.38, 5.8, darkTimber, 12.2, 5.4, 5.4, { ry: 0.18, cast: false });
  pbrBox(root, 7.2, 6.0, 5.2, stucco, -14.8, 2.9, -4.6, { ry: 0.22, radius: 0.05 });
  pbrBox(root, 7.6, 0.38, 5.6, darkTimber, -14.8, 6.0, -4.6, { ry: 0.22, cast: false });
  pbrBox(root, 6.8, 5.2, 5.2, brick, -14.2, 2.5, 5.2, { ry: -0.18, radius: 0.05 });

  // Framed River Valley Cliffs & Trees blocking blank horizon cleanly in all directions
  for (const [cx, cy, cz, sc] of [
    [-19, 3.5, -18, 6.2],
    [-8, 2.8, -22, 5.4],
    [8, 3.4, -22, 6.0],
    [19, 3.8, -16, 6.5],
    [-18, 2.4, 18, 5.5],
    [18, 2.6, 18, 5.6],
  ] as const) {
    addBoulderCluster(root, cx, cz, sc * 0.45, "#6f685e", Math.abs(cx + cz));
    const ridge = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), cliffStone);
    ridge.position.set(cx, cy - 1.2, cz);
    ridge.scale.set(1.3, 0.9, 1.1);
    ridge.castShadow = true;
    root.add(ridge);
  }
  addFoliageTree(root, -7.8, -4.2, { height: 5.2, leafColor: "#46753b", crownScale: 1.25, seed: 11 });
  addFoliageTree(root, 10.2, -7.5, { height: 5.0, leafColor: "#3e6c36", crownScale: 1.2, seed: 12 });
  addFoliageTree(root, -9.5, 4.6, { height: 4.8, leafColor: "#4c7a40", crownScale: 1.15, seed: 13 });
  addFoliageTree(root, 7.6, 4.5, { height: 4.9, leafColor: "#3a6534", crownScale: 1.15, seed: 14 });
  addTimberFence(root, -12.5, -2.75, -5.6, -2.75, 5, 0.92);
  addTimberFence(root, -12.5, 2.75, -5.6, 2.75, 5, 0.92);
  addTimberFence(root, 5.6, 2.75, 11.5, 2.75, 5, 0.92);

  addBarrel(root, 3.3, -1.65, 0.90);
  addLabeledCrate(root, 4.2, 0.14, -1.60, [0.72, 0.64, 0.72], "TOLL", "LEDGER");

  // 4. Dynamic Hero Cart + Donkey (`Milo's leaning cart` + `sideways blockade` + waiting traffic jam!)
  const miloCart = addMiloCart(root, -3.4, 0.14, 0.15, true, Math.PI / 2);
  const donkey = addDonkey(root, -1.1, 0.14, 0.25, Math.PI / 2);

  const jamGroup = new THREE.Group();
  addMiloCart(jamGroup, -5.4, 0.14, -0.55, false, Math.PI / 2);
  addMiloCart(jamGroup, -8.3, 0.14, 0.45, false, Math.PI / 2);
  addMiloCart(jamGroup, -11.4, 0.14, -0.25, false, Math.PI / 2);
  addPetitionSign(jamGroup, -2.4, 0.14, -1.55, "CANCEL DEBT!", "NO BRIDGE TAX");
  root.add(jamGroup);

  return {
    id: "w1_bridge",
    root,
    update: (f, _tot, partId) => {
      if (partId === "part_01") {
        // Phase A (0..870): Cart enters along bridge road from west bank up to toll keeper (`x=-3.4 -> -1.4`)
        const driveT = f < 630 ? 0.35 : Math.min(1, 0.35 + ((f - 630) / 240) * 0.65);
        // Phase B (`f=1633..1695`): Milo parks cart sideways across bridge (`ry: PI/2 -> 0.08`)
        const parkT = f < 1633 ? 0 : Math.min(1, (f - 1633) / 56);
        const smoothPark = parkT * parkT * (3 - 2 * parkT);

        miloCart.position.set(-4.2 + driveT * 2.55, 0.14, 0.15 - smoothPark * 0.25);
        miloCart.rotation.y = Math.PI / 2 - smoothPark * (Math.PI / 2 - 0.10);

        // Donkey walks ahead/slightly right, then pauses sideways by parapet (`f=1633+`)
        donkey.position.set(-1.95 + driveT * 2.45 + smoothPark * 0.8, 0.14, 0.35 + smoothPark * 0.95);
        donkey.rotation.y = Math.PI / 2 - smoothPark * 0.4;

        // Traffic jam carts + petition sign appear from `f >= 1745` onward!
        jamGroup.visible = f >= 1745;
      } else {
        miloCart.position.set(-1.65, 0.14, -0.10);
        miloCart.rotation.y = 0.10;
        donkey.position.set(1.30, 0.14, 1.30);
        jamGroup.visible = true;
      }
    },
  };
}
