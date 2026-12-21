/**
 * World 4 — Royal Petition Square & Milo's Evening Barn Farmyard (`w4_square_farm.ts`).
 * Combines two rich adjacent zones:
 *   - Zone A (`x = -12..+8, z = -10..+10`): Cobblestone Palace Square with Royal Petition Dais,
 *     protest carts, animated timid donkey, and outdoor `five_kingdoms` + `wheat_seal` guild boards.
 *   - Zone B (`x = +22..+42, z = -10..+10`): Warm sunset lantern farmyard with timber barn,
 *     Milo's porch + stitched wheat pouch wall exhibit, and Father's rolling oak wheel (`Part 5` climax!).
 */
import * as THREE from "three";
import {
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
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
import { addKingdomWallExhibit } from "../shared/exhibits";
import { addCartWheel, addDonkey, addMiloCart, addPetitionSign, addRoyalDais } from "../shared/hero_props";

export function buildSquareFarmWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Wide Valley Cobbles + Country Farm Dirt Transition (`x = -20 .. +52`)
  const earthMat = pbrWetGround("#584a39", 660, [14, 14]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(130, 110), earthMat);
  ground.position.set(14, 0, 0);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -2;
  root.add(ground);

  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7f786c", "#4d463c", 61, [12, 10]),
    roughness: 0.65,
    roughnessMap: makeRoughnessNoiseTex(661, 138, 0.34, [4, 4]),
  });
  const squarePav = pbrBox(root, 22, 0.06, 18, cobbleMat, -1.5, -0.03, 0, { cast: false, radius: 0.02 });
  squarePav.renderOrder = -2;

  const plankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7e5331", "#57361d", 63, [5, 4]),
    roughness: 0.62,
  });
  const sandstone = pbrStd("#b79e7c", { roughness: 0.80 });
  const brick = pbrStd("#9b4f3a", { roughness: 0.84 });
  const creamStucco = pbrStd("#e2d3b7", { roughness: 0.80 });
  const darkOak = pbrLacquer("#482b18", { roughness: 0.50 });
  const barnWood = pbrStd("#7e3026", { roughness: 0.78, roughnessMap: makeRoughnessNoiseTex(662, 145, 0.34, [4, 4]) });

  // =========================================================================
  // ZONE A: PALACE PETITION SQUARE (`x = -12..+8`)
  // =========================================================================
  // Palace Facade & Steps (`z = -6.8`)
  pbrBox(root, 18.0, 6.2, 3.8, sandstone, -1.5, 3.1, -8.5, { radius: 0.05 });
  pbrBox(root, 18.4, 0.45, 4.2, darkOak, -1.5, 6.3, -8.5, { cast: false });
  addRoyalDais(root, 0.0, 0.0, -4.6, 0);
  addWallSconce(root, -2.5, 2.9, -6.5, 0, "#ffd482", 1.5, 8.0);
  addWallSconce(root, 2.5, 2.9, -6.5, 0, "#ffd482", 1.5, 8.0);

  // Gallery Pavilion Boards flanking the Royal Dais (`five_kingdoms` left, `wheat_seal` right!)
  addKingdomWallExhibit(root, "five_kingdoms", -4.4, 2.55, -6.52, 2.05, 2.56, 0, -0.8);
  addKingdomWallExhibit(root, "wheat_seal", 4.4, 2.55, -6.52, 2.05, 2.56, 0, 0.8);

  // Petition Banner + Crowd Carts around left/back plaza
  addPetitionSign(root, -3.8, 0.0, -2.2, "PETITION: CANCEL", "BRIDGE DEBT & TAX");
  addMiloCart(root, -6.8, 0.0, 1.4, false, 0.42);
  addMiloCart(root, 5.2, 0.0, 2.0, false, -0.48);

  // Enclosing Market Houses left & right of Square
  pbrBox(root, 5.4, 5.4, 6.2, creamStucco, -10.8, 2.7, -1.5, { ry: 0.14, radius: 0.05 });
  pbrBox(root, 5.8, 0.36, 6.6, darkOak, -10.8, 5.5, -1.5, { ry: 0.14, cast: false });
  pbrBox(root, 5.4, 5.2, 6.2, brick, 8.2, 2.6, -2.5, { ry: -0.18, radius: 0.05 });
  addFoliageTree(root, -8.5, 4.4, { height: 4.9, leafColor: "#46753b", crownScale: 1.2, seed: 51 });
  addFoliageTree(root, 7.6, 4.8, { height: 4.9, leafColor: "#3e6c36", crownScale: 1.2, seed: 52 });
  addTimberFence(root, -11.5, 6.8, 6.5, 6.8, 7, 0.95);

  // Hero Crooked Cart & Donkey in Square (`Donkey steps back timidly when Milo shouts KEEP THE TAX!`)
  const squareCart = addMiloCart(root, -2.4, 0.0, 0.95, true, 0.28);
  const squareDonkey = addDonkey(root, -1.35, 0.0, 2.35, 2.75);

  // =========================================================================
  // ZONE B: MILO'S EVENING BARN FARMYARD (`x = +28..+40`)
  // =========================================================================
  const farmX = 32.0;
  const farm = new THREE.Group();
  farm.position.set(farmX, 0, 0);

  // Stone Porch & Red Timber Barn (`z = -4.2`)
  const barnDeck = pbrBox(farm, 8.6, 0.14, 5.4, plankMat, -1.2, 0.07, -3.5, { cast: false, radius: 0.02 });
  barnDeck.renderOrder = -2;
  const barnPaper = pbrStd("#ffffff", {
    map: texWallpaperStripe("#6b4b32", "#523723", "#c9a66b", [4, 2]),
    roughness: 0.78,
  });
  pbrBox(farm, 8.4, 4.8, 0.34, barnPaper, -1.2, 2.45, -6.1, { radius: 0.04 });
  pbrBox(farm, 0.34, 4.8, 5.2, barnWood, -5.25, 2.45, -3.5, { radius: 0.04 });
  pbrBox(farm, 0.34, 4.8, 5.2, barnWood, 2.85, 2.45, -3.5, { radius: 0.04 });
  pbrBox(farm, 8.8, 0.32, 5.8, darkOak, -1.2, 4.95, -3.5, { cast: false });
  // Open Barn Doorway + warm lantern inside!
  addPendantLamp(farm, -1.2, 4.8, 3.25, -3.6, "#ffd27e", 1.8, 9.5);
  addWallSconce(farm, -1.1, 2.85, -5.85, 0, "#ffd27e", 1.1, 7.5);
  // Stitched Three-Wheat-Stalks Pouch Plaque hanging right beside Milo's kitchen door!
  addKingdomWallExhibit(farm, "wheat_seal", 1.15, 2.35, -5.88, 1.85, 2.30, 0, -1.0);

  // Farmyard Farmhouse Cottage beside Barn + Fences & Oak Trees
  pbrBox(farm, 5.8, 4.6, 5.2, creamStucco, 6.4, 2.3, -3.0, { ry: -0.18, radius: 0.05 });
  pbrBox(farm, 6.2, 0.36, 5.6, darkOak, 6.4, 4.7, -3.0, { ry: -0.18, cast: false });
  addTimberFence(farm, -8.8, -1.2, -5.4, -1.2, 3, 0.92);
  addTimberFence(farm, -8.5, 5.8, 7.5, 5.8, 6, 0.92);
  addFoliageTree(farm, -7.2, 2.8, { height: 5.0, leafColor: "#46753b", crownScale: 1.2, seed: 61 });
  addFoliageTree(farm, 6.6, 3.2, { height: 4.8, leafColor: "#3c6936", crownScale: 1.15, seed: 62 });
  addBoulderCluster(farm, -7.8, -4.5, 0.95, "#726a5e", 63);
  addLabeledCrate(farm, 1.9, 0.14, -4.4, [0.76, 0.68, 0.76], "HARVEST", "GRAIN");
  addBarrel(farm, -4.4, -1.8, 0.92);

  // Evening Milo Cart parked in the yard (`x = -2.2, z = 0.8`) + Father's rolling Brand-New Wheel!
  addMiloCart(farm, -2.2, 0.0, 0.8, true, -0.35);
  const newWheel = addCartWheel(farm, 0.4, 0.44, -3.6, 0.44, "#9a5d2e");
  const yardSign = makeCanvasTex(384, 128, (c, w, h) => {
    c.fillStyle = "#462a17";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#f2d688";
    c.font = "bold 34px Georgia, serif";
    c.textAlign = "center";
    c.fillText("MILO'S FARM", w / 2, 54);
    c.font = "bold 22px sans-serif";
    c.fillStyle = "#d9c49e";
    c.fillText("RETIREMENT POUCH", w / 2, 94);
  });
  const signMesh = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 0.08), pbrStd("#ffffff", { map: yardSign, roughness: 0.6 }));
  signMesh.position.set(-1.2, 4.15, -0.95);
  farm.add(signMesh);

  root.add(farm);

  return {
    id: "w4_square_farm",
    root,
    update: (f, _tot, partId) => {
      if (partId === "part_04") {
        // Donkey timidly backs away when Milo yells `"KEEP THE TAX!"` (`f=1725..1820`)
        const backT = f < 1725 ? 0 : Math.min(1, (f - 1725) / 72);
        const smoothB = backT * backT * (3 - 2 * backT);
        squareDonkey.position.set(-1.35 + smoothB * 1.15, 0.0, 2.35 + smoothB * 1.45);
        squareCart.position.set(-2.4, 0.0, 0.95);
      } else if (partId === "part_05") {
        squareDonkey.position.set(-0.2, 0.0, 3.8);
        // Father rolls brand-new cart wheel out of barn toward cart (`f=1445..1560`)
        const rollT = f < 1445 ? 0 : Math.min(1, (f - 1445) / 115);
        const s = rollT * rollT * (3 - 2 * rollT);
        newWheel.position.set(0.6 - s * 1.85, 0.44, -3.8 + s * 4.4);
        newWheel.rotation.x = -s * 5.2;
        newWheel.rotation.y = -0.35;
      }
    },
  };
}
