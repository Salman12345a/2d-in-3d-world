/**
 * World 2 — Master Bridge Mason's Stone Workshop & Bank Next Door (`w2_workshop.ts`).
 * Enclosed cobblestone street connecting the open-front Stone Workshop (with `builder_mother`
 * portrait & stone chisels on the wall) seamlessly to the brick Royal Bank next door (`five_kingdoms`).
 */
import * as THREE from "three";
import {
  addCatenaryWire,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrLacquer,
  pbrStd,
  pbrWetGround,
} from "../../pbr_base/pbr_kit";
import type { WorldHandle } from "../../pbr_base/types";
import {
  addBarrel,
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

export function buildWorkshopWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Cobblestone Village Lane & Courtyard
  const groundMat = pbrWetGround("#584c3e", 620, [8, 8]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -2;
  root.add(ground);

  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7b7367", "#4a433a", 33, [8, 6]),
    roughness: 0.65,
    roughnessMap: makeRoughnessNoiseTex(621, 138, 0.34, [4, 4]),
  });
  const lane = pbrBox(root, 22, 0.08, 16, cobbleMat, 0.5, -0.04, 1.5, { cast: false, radius: 0.02 });
  lane.renderOrder = -2;

  const plankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7d5432", "#57371d", 42, [5, 4]),
    roughness: 0.62,
  });
  const stoneWall = pbrStd("#7e7467", { roughness: 0.84, roughnessMap: makeRoughnessNoiseTex(622, 148, 0.36, [4, 4]) });
  const stucco = pbrStd("#e2d3b7", { roughness: 0.80 });
  const brick = pbrStd("#964a38", { roughness: 0.82, roughnessMap: makeRoughnessNoiseTex(623, 152, 0.32, [4, 4]) });
  const darkTimber = pbrLacquer("#462a17", { roughness: 0.52 });
  const brass = pbrBrass("#cfa046", 0.30);

  // 2. Left/Center: Stone Mason's Open-Front Workshop (`x = -2.2, z = -2.2`, porch `y = 0.14`)
  const shop = new THREE.Group();
  shop.position.set(-2.2, 0, -2.2);
  const deck = pbrBox(shop, 8.2, 0.14, 6.2, plankMat, 0, 0.07, 0.2, { cast: false, radius: 0.02 });
  deck.renderOrder = -2;
  const shopPaper = pbrStd("#ffffff", {
    map: texWallpaperStripe("#5b5044", "#473e34", "#c5a972", [4, 2]),
    roughness: 0.78,
  });
  pbrBox(shop, 8.1, 4.6, 0.32, shopPaper, 0, 2.35, -2.85, { radius: 0.04 });
  pbrBox(shop, 0.32, 4.6, 6.0, stoneWall, -3.95, 2.35, 0.0, { radius: 0.04 });
  pbrBox(shop, 0.32, 4.6, 6.0, stoneWall, 3.95, 2.35, 0.0, { radius: 0.04 });
  pbrBox(shop, 8.5, 0.28, 6.4, darkTimber, 0, 4.75, 0.0, { cast: false, radius: 0.03 });
  // Back workshop doorway alcove (`x = -2.4, z = -2.72`) where Mother steps out in Part 3!
  pbrBox(shop, 1.55, 2.75, 0.14, darkTimber, -2.55, 1.48, -2.68, { radius: 0.02 });
  pbrBox(shop, 1.25, 2.55, 0.16, pbrStd("#261b15", { roughness: 0.92 }), -2.55, 1.42, -2.65);

  // Mason's stone workbench & display bond parchment (`100 COINS`)
  addOutfittersCounter(shop, 0.45, 0.14, -0.85, 0);
  const bondTex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#e3d3b1";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#8a5a2b";
    c.lineWidth = 8;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = "#7e1f1c";
    c.font = "bold 40px Georgia, serif";
    c.textAlign = "center";
    c.fillText("ROYAL BRIDGE BOND", w / 2, 74);
    c.fillStyle = "#2b1f19";
    c.font = "bold 28px sans-serif";
    c.fillText("100 COINS + 5 / HARVEST", w / 2, 145);
    c.fillStyle = "#6c4b2c";
    c.fillText("REPAYABLE IN 10 HARVESTS", w / 2, 198);
  });
  const bondDoc = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.03, 0.44), pbrStd("#ffffff", { map: bondTex, roughness: 0.7 }));
  bondDoc.position.set(0.55, 1.16, -0.78);
  bondDoc.rotation.y = 0.25;
  shop.add(bondDoc);

  // Hanging lights & Workshop Wall Exhibits (`builder_mother` portrait right above workbench!)
  addPendantLamp(shop, 0.35, 4.6, 3.25, -0.7, "#ffd382", 1.5, 8.5);
  addWallSconce(shop, -1.05, 3.15, -2.58, 0, "#ffd280", 1.1, 7.5);
  addWallSconce(shop, 1.45, 3.15, -2.58, 0, "#ffd280", 1.1, 7.0);
  addKingdomWallExhibit(shop, "builder_mother", 0.25, 2.45, -2.62, 1.95, 2.44, 0, -1.0);
  addKingdomWallExhibit(shop, "ferry_disaster", 2.65, 2.42, -2.62, 1.75, 2.18, 0, 1.2);
  addLabeledCrate(shop, 2.85, 0.14, -1.95, [0.76, 0.68, 0.76], "ARCH", "STONES");
  addBarrel(shop, -3.15, 0.85, 0.92);
  root.add(shop);

  // 3. Right Side: Brick "ROYAL BANK" Next Door (`x = +5.6, z = -1.8`)
  const bank = new THREE.Group();
  bank.position.set(5.6, 0, -1.8);
  bank.rotation.y = -0.26;
  const bDeck = pbrBox(bank, 5.2, 0.14, 4.4, plankMat, 0, 0.07, 0, { cast: false, radius: 0.02 });
  bDeck.renderOrder = -2;
  pbrBox(bank, 5.1, 4.8, 4.1, brick, 0, 2.48, -0.1, { radius: 0.04 });
  pbrBox(bank, 5.4, 0.30, 4.4, darkTimber, 0, 4.98, -0.1, { cast: false });
  // Brass teller bars & `"ROYAL BANK"` sign
  const bankSignTex = makeCanvasTex(512, 160, (c, w, h) => {
    c.fillStyle = "#22303c";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d9a944";
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = "#f2d282";
    c.font = "900 54px Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("ROYAL BANK", w / 2, h / 2 - 8);
    c.font = "700 22px sans-serif";
    c.fillStyle = "#bfd0dc";
    c.fillText("BONDS & LOANS NEXT DOOR", w / 2, h / 2 + 40);
  });
  const bankSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.84, 0.10),
    pbrStd("#ffffff", { map: bankSignTex, roughness: 0.50 }),
  );
  bankSign.position.set(0, 3.92, 2.02);
  bank.add(bankSign);
  // Brass window grille & mounted Five Kingdoms Debt Map outside Bank wall!
  for (let bx = -0.8; bx <= 0.8; bx += 0.32) {
    pbrBox(bank, 0.05, 1.35, 0.06, brass, bx, 2.05, 2.00);
  }
  addKingdomWallExhibit(bank, "five_kingdoms", -1.45, 2.15, 2.00, 1.35, 1.68, 0, 0.8);
  addWallSconce(bank, 1.65, 2.65, 2.02, 0, "#ffd484", 1.3, 7.0);
  root.add(bank);

  // 4. Enclosing Village Houses, Foliage & Catenary Lanterns
  pbrBox(root, 6.0, 5.4, 5.0, stucco, -9.8, 2.7, -1.6, { ry: 0.18, radius: 0.05 });
  pbrBox(root, 6.4, 0.36, 5.4, darkTimber, -9.8, 5.5, -1.6, { ry: 0.18, cast: false });
  pbrBox(root, 6.5, 5.8, 4.8, brick, 1.8, 2.9, -7.2, { radius: 0.05 });
  pbrBox(root, 6.5, 5.2, 4.8, stucco, 9.8, 2.6, 2.2, { ry: -0.32, radius: 0.05 });
  addFoliageTree(root, -7.8, 3.6, { height: 4.9, leafColor: "#46753b", crownScale: 1.2, seed: 21 });
  addFoliageTree(root, 8.6, 5.4, { height: 4.7, leafColor: "#3e6c36", crownScale: 1.15, seed: 22 });
  addTimberFence(root, -10.5, 5.2, -3.5, 5.2, 4, 0.95);
  addCatenaryWire(root, [-6.0, 4.2, 0.8], [3.4, 4.4, 0.2], 0.38);

  return {
    id: "w2_workshop",
    root,
    update: () => {},
  };
}
