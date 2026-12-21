/**
 * World 3 — Grand Royal Treasury Courtyard & Vaulted Gallery Hall (`w3_treasury.ts`).
 * Features:
 *   - Exterior Courtyard: Table 1 (`"NEW BONDS FOR GOLD"`) & Table 2 (`"OLD BONDS -> GOLD"`)
 *     with gold coin stacks, parchment stacks, and animated gold transfer bags (`f=1095..1230`, Part 3).
 *   - Interior Gallery & Bond Ledger Corner: Arched sandstone walls displaying realistic
 *     curiosity exhibits (`two_tables`, `rich_vs_poor`, `wheat_seal` beside the 50-Bond Ledger!).
 */
import * as THREE from "three";
import {
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrFabric,
  pbrGold,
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
import { addPetitionSign } from "../shared/hero_props";

export function buildTreasuryWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Stone Courtyard (`z = -1..+10`) + Elevated Treasury Colonnade Floor (`z = -10..0`, `y = 0.14`)
  const groundMat = pbrWetGround("#5e5346", 640, [8, 8]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(95, 95), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -2;
  root.add(ground);

  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#827a6d", "#514a40", 47, [10, 8]),
    roughness: 0.64,
    roughnessMap: makeRoughnessNoiseTex(641, 138, 0.34, [4, 4]),
  });
  const yard = pbrBox(root, 24, 0.08, 13, cobbleMat, 0, -0.04, 5.2, { cast: false, radius: 0.02 });
  yard.renderOrder = -2;

  const hallFloorMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7d5736", "#583b22", 52, [6, 6]),
    roughness: 0.56,
  });
  const hallDeck = pbrBox(root, 18.0, 0.14, 11.2, hallFloorMat, 0, 0.07, -6.2, { cast: false, radius: 0.02 });
  hallDeck.renderOrder = -2;

  const sandstone = pbrStd("#9b805c", { roughness: 0.84, roughnessMap: makeRoughnessNoiseTex(642, 150, 0.34, [4, 4]) });
  const warmStone = pbrStd("#7e6649", { roughness: 0.85 });
  const galleryWallMat = pbrStd("#ffffff", {
    map: texWallpaperStripe("#5b412e", "#463122", "#bfa05e", [6, 2]),
    roughness: 0.78,
  });
  const darkOak = pbrLacquer("#4a2d1b", { roughness: 0.50 });
  const goldMat = pbrGold("#f2c246", 0.24);
  const velvetRed = pbrFabric("#8c242c", { sheenColor: "#5e151b", roughness: 0.90 });
  const velvetTeal = pbrFabric("#1f6e72", { sheenColor: "#14494c", roughness: 0.90 });

  // 2. Treasury Colonnade Hall (`x: -8.6..+8.6, z: -11.6..-1.0`, open courtyard archway front!)
  pbrBox(root, 17.6, 5.8, 0.40, galleryWallMat, 0, 2.95, -11.6, { radius: 0.04 });
  pbrBox(root, 17.6, 1.05, 0.46, darkOak, 0, 0.65, -11.55, { radius: 0.03 });
  pbrBox(root, 0.40, 5.8, 11.0, galleryWallMat, -8.6, 2.95, -6.2, { radius: 0.04 });
  pbrBox(root, 0.40, 5.8, 11.0, galleryWallMat, 8.6, 2.95, -6.2, { radius: 0.04 });
  pbrBox(root, 18.0, 0.34, 11.6, darkOak, 0, 5.92, -6.2, { cast: false });
  // Open front arcade pillars (`z = -1.1`, `6.8 m` wide open center portal!)
  for (const px of [-6.8, -3.6, 3.6, 6.8]) {
    pbrBox(root, 0.62, 5.8, 0.62, warmStone, px, 2.95, -1.1, { radius: 0.04 });
  }
  pbrBox(root, 17.6, 1.35, 0.56, warmStone, 0, 5.18, -1.1, { radius: 0.04 });

  // Grand Sign: `"ROYAL TREASURY"` above front archway
  const trSignTex = makeCanvasTex(512, 144, (c, w, h) => {
    c.fillStyle = "#26333d";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#e0b34f";
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = "#f2d688";
    c.font = "900 46px Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("ROYAL TREASURY", w / 2, h / 2 - 8);
    c.fillStyle = "#bbd0dc";
    c.font = "700 20px sans-serif";
    c.fillText("BONDS & INTEREST HALL", w / 2, h / 2 + 38);
  });
  const trSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 1.05, 0.12),
    pbrStd("#ffffff", { map: trSignTex, roughness: 0.48 }),
  );
  trSign.position.set(0, 5.18, -0.76);
  root.add(trSign);

  // 3. Courtyard Tables Outside (`z = +2.8`): Table 1 (Left: NEW BONDS) & Table 2 (Right: OLD BONDS)
  // Table 1 (`x = -2.85, z = +2.8`)
  addOutfittersCounter(root, -2.85, 0.0, 2.8, 0);
  pbrBox(root, 2.35, 0.06, 0.95, velvetTeal, -2.85, 1.03, 2.8, { radius: 0.01 });
  addPetitionSign(root, -2.85, 0.0, 1.65, "TABLE 1: NEW BONDS", "HAND IN GOLD -> NEW PAPER");
  for (let i = 0; i < 4; i++) {
    const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18 + i * 0.05, 16), goldMat);
    pile.position.set(-3.35 + i * 0.30, 1.15 + i * 0.025, 2.85);
    pile.castShadow = true;
    root.add(pile);
  }

  // Table 2 (`x = +2.85, z = +2.8`)
  addOutfittersCounter(root, 2.85, 0.0, 2.8, 0);
  pbrBox(root, 2.35, 0.06, 0.95, velvetRed, 2.85, 1.03, 2.8, { radius: 0.01 });
  addPetitionSign(root, 2.85, 0.0, 1.65, "TABLE 2: PAYOUTS", "OLD BONDS -> GET GOLD");

  // Animated gold pouch resting / moving across courtyard (`Part 3 f=1095..1235`)
  const carriedSack = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 12, 10),
    pbrFabric("#c9a568", { sheenColor: "#e8cc92", roughness: 0.85 }),
  );
  carriedSack.scale.set(0.95, 1.15, 0.95);
  carriedSack.position.set(-2.2, 1.18, 2.85);
  carriedSack.castShadow = true;
  root.add(carriedSack);

  // 4. Vaulted Treasury Gallery Interior (`z = -11.35` wall + oak clerk podium for Part 4 reveal!)
  addPendantLamp(root, -3.5, 5.75, 4.1, -6.2, "#ffd586", 1.5, 9.5);
  addPendantLamp(root, 0.0, 5.75, 4.1, -6.2, "#ffd88e", 1.6, 10.0);
  addPendantLamp(root, 3.5, 5.75, 4.1, -6.2, "#ffd586", 1.5, 9.5);
  addWallSconce(root, -2.35, 3.4, -11.3, 0, "#ffd484", 1.2, 7.5);
  addWallSconce(root, 2.35, 3.4, -11.3, 0, "#ffd484", 1.2, 7.5);
  addWallSconce(root, 6.75, 3.4, -11.3, 0, "#ffd484", 1.2, 7.5);

  // Realistic Curiosity Gallery Wall Exhibits inside the Treasury Hall!
  addKingdomWallExhibit(root, "two_tables", -4.65, 2.65, -11.32, 2.20, 2.75, 0, -0.8);
  addKingdomWallExhibit(root, "rich_vs_poor", 0.0, 2.68, -11.32, 2.25, 2.80, 0, 0.6);
  addKingdomWallExhibit(root, "wheat_seal", 4.65, 2.65, -11.32, 2.20, 2.75, 0, -1.0);

  // Treasury Bond Ledger Podium at Right Hall (`x = +4.2, z = -7.6`) for Part 4 (`50 BONDS — THREE STALKS OF WHEAT`)
  addOutfittersCounter(root, 4.2, 0.14, -7.6, -0.25);
  const openBook = new THREE.Mesh(
    new THREE.BoxGeometry(1.10, 0.07, 0.72),
    pbrStd("#ffffff", {
      map: makeCanvasTex(512, 320, (c, w, h) => {
        c.fillStyle = "#e6d8ba";
        c.fillRect(0, 0, w, h);
        c.strokeStyle = "#7a532d";
        c.lineWidth = 6;
        c.strokeRect(12, 12, w - 24, h - 24);
        c.beginPath();
        c.moveTo(w / 2, 16);
        c.lineTo(w / 2, h - 16);
        c.stroke();
        c.fillStyle = "#2c1e16";
        c.font = "bold 26px Georgia, serif";
        c.textAlign = "center";
        c.fillText("BRIDGE BONDS", w * 0.25, 58);
        c.fillText("50 BONDS", w * 0.75, 58);
        c.fillStyle = "#8a221d";
        c.font = "bold 20px sans-serif";
        c.fillText("MERCHANTS ..... 12", w * 0.25, 125);
        c.fillText("ROYAL BANK .... 20", w * 0.25, 168);
        c.fillText("FARMERS' FUND:", w * 0.75, 125);
        c.fillText("(3 WHEAT STALKS)", w * 0.75, 168);
      }),
      roughness: 0.72,
    }),
  );
  openBook.position.set(4.2, 1.18, -7.6);
  openBook.rotation.y = -0.25;
  root.add(openBook);

  // Brass stanchions, crates, foliage & neighboring city walls enclosing all courtyard sides
  const brass = pbrBrass("#cfa046", 0.30);
  for (const bx of [-4.8, -1.6, 1.6, 4.8]) {
    pbrBox(root, 0.14, 1.05, 0.14, brass, bx, 0.56, 5.8);
  }
  addLabeledCrate(root, -6.4, 0.14, -7.8, [0.85, 0.75, 0.85], "GOLD", "RESERVE");
  addBarrel(root, -6.8, -5.2, 0.95);
  addFoliageTree(root, -8.8, 4.8, { height: 5.0, leafColor: "#46753b", crownScale: 1.2, seed: 31 });
  addFoliageTree(root, 8.8, 4.6, { height: 5.0, leafColor: "#3d6a36", crownScale: 1.2, seed: 32 });
  addTimberFence(root, -11.5, 8.5, 11.5, 8.5, 8, 0.95);
  pbrBox(root, 6.2, 5.6, 5.0, warmStone, -12.5, 2.8, 3.2, { ry: 0.2, radius: 0.05 });
  pbrBox(root, 6.2, 5.6, 5.0, warmStone, 12.5, 2.8, 3.2, { ry: -0.2, radius: 0.05 });

  return {
    id: "w3_treasury",
    root,
    update: (f, _tot, partId) => {
      if (partId === "part_03") {
        // Sack moves across courtyard from Table 1 (-2.2) to Table 2 (+2.2) right as clerk carries gold!
        if (f < 1090) {
          carriedSack.position.set(-2.3, 1.16, 2.85);
        } else if (f <= 1225) {
          const u = (f - 1090) / 135;
          const s = u * u * (3 - 2 * u);
          carriedSack.position.set(-2.3 + s * 4.6, 1.18 + Math.sin(u * Math.PI) * 0.16, 3.55);
        } else {
          carriedSack.position.set(2.3, 1.16, 2.85);
        }
      } else {
        carriedSack.position.set(2.3, 1.16, 2.85);
      }
    },
  };
}
