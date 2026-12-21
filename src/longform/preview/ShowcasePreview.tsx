/**
 * Complex Soft-PBR + Living 2D Character Motion Showcase (`src/longform/preview/ShowcasePreview.tsx`).
 * Renders both a `16:9` Long-Form (`LongPbrShowcase`, 1920x1080) and `9:16` Short (`ShortPbrShowcase`, 1080x1920)
 * complex enclosed dusk Clockwork Tavern courtyard with curved-normal 2D actors performing
 * 3-beat `Flying Thunder` / `Astronauts` micro-acting (eye-roll `lookY`, spine `tilt`, `squash`,
 * shock reaction ticks, living `breathe`/`blink`/syllable `talk`, zero `cInf` DoF blur!).
 */
import React from "react";
import * as THREE from "three";
import {
  addCatenaryWire,
  addPbrPointLight,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrChrome,
  pbrCyl,
  pbrEmissiveSign,
  pbrStd,
  pbrWetGround,
} from "../pbr_base/pbr_kit";
import { LEAD_MINDDOODLER, SIDE_OUTFITS } from "../pbr_base/pbr_actors";
import { PbrLongformPart } from "../pbr_base/PbrLongformComp";
import type { ActorFrame, PartSpec, WorldHandle } from "../pbr_base/types";
import {
  addBarrel,
  addBoulderCluster,
  addFoliageTree,
  addFramedArt,
  addLabeledCrate,
  addPendantLamp,
  addStoryTable,
  addTimberFence,
  addWallSconce,
  texCobbleStone,
  texMarbleTile,
  texOrientalRug,
  texPlankFloor,
  texTuftedVelvet,
  texWallpaperStripe,
} from "../rich_vs_poor/shared/ref_props";

function buildComplexShowcaseWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Wet Satin Dusk Cobblestone Street + Checkered Marble Courtyard Apron
  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#4c5166", "#2a2e3e", 88, [7, 7]),
    roughness: 0.42,
    metalness: 0.14,
    roughnessMap: makeRoughnessNoiseTex(801, 112, 0.45, [5, 5]),
    envMapIntensity: 1.05,
  });
  const street = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), cobbleMat);
  street.rotation.x = -Math.PI / 2;
  street.receiveShadow = true;
  root.add(street);

  // Raised Warm Checkered Marble Threshold Terrace (`z = -5.5..+0.4`)
  const terraceMat = pbrStd("#ffffff", {
    map: texMarbleTile("#dfd3bc", "#bfa989", "#7c684b", [5, 3]),
    roughness: 0.34,
    metalness: 0.08,
    roughnessMap: makeRoughnessNoiseTex(802, 110, 0.35, [3, 3]),
  });
  pbrBox(root, 10.2, 0.12, 5.8, terraceMat, 0, 0.06, -2.5, { cast: false });
  pbrBox(root, 2.8, 0.016, 4.2, pbrStd("#ffffff", { map: texOrientalRug("#681822", "#1e374e", "#ddb055"), roughness: 0.85 }), 0, 0.128, -2.2, { cast: false });

  // 2. Two-Story Dusk Clockwork Hall Facade + Warm Open Recessed Foyer (`z = -5.2`)
  const slateWall = pbrStd("#363b54", { roughness: 0.78, metalness: 0.05 });
  const trimStone = pbrStd("#c8baa0", { roughness: 0.72, roughnessMap: makeRoughnessNoiseTex(803, 150, 0.25, [3, 3]) });
  const darkWood = pbrStd("#442816", { roughness: 0.64, map: texPlankFloor("#5c381f", "#3d2312", 83, [3, 2]) });
  const chrome = pbrChrome("#cfd6e2", 0.22);
  const brass = pbrBrass("#d6a54b", 0.26);

  // Left & Right Arcade Wings (`x: ±1.6..±5.2`) + Adjacent Dusk Townhouses (`±6.8`) + Exact Non-Overlapping Center Lintel
  pbrBox(root, 3.6, 5.4, 2.2, slateWall, -3.4, 2.7, -3.8);
  pbrBox(root, 3.6, 5.4, 2.2, slateWall, 3.4, 2.7, -3.8);
  pbrBox(root, 3.2, 2.45, 2.16, slateWall, 0, 4.18, -3.8);
  pbrBox(root, 10.6, 0.24, 2.4, trimStone, 0, 5.52, -3.8);
  // Enclosing Side Dusk Buildings Eliminating Open Side Horizon
  pbrBox(root, 3.8, 6.4, 3.4, pbrStd("#2b3048", { roughness: 0.82 }), -7.1, 3.2, -3.8);
  pbrBox(root, 3.8, 6.4, 3.4, pbrStd("#2b3048", { roughness: 0.82 }), 7.1, 3.2, -3.8);

  // Open Brushed-Brass Doorway Arch (`x in [-1.55, +1.55]`) Looking Into Rich Warm Tufted Interior Foyer!
  pbrBox(root, 0.14, 2.95, 0.36, brass, -1.58, 1.48, -2.72);
  pbrBox(root, 0.14, 2.95, 0.36, brass, 1.58, 1.48, -2.72);
  pbrBox(root, 3.30, 0.14, 0.36, brass, 0, 2.95, -2.72);

  // Warm Interior Foyer (`z = -3.0..-6.4`) — Diamond Velvet + Pinstripe Wallpaper + Hanging Lamp + Framed Art!
  const foyerVelvet = pbrStd("#ffffff", { map: texTuftedVelvet("#4d131d", "#661a28", [3, 2]), roughness: 0.72 });
  const foyerPaper = pbrStd("#ffffff", { map: texWallpaperStripe("#486256", "#3a5046", "#d6b778", [4, 2]), roughness: 0.72 });
  pbrBox(root, 5.2, 4.2, 0.35, foyerPaper, 0, 2.1, -6.3);
  pbrBox(root, 5.2, 1.05, 0.42, foyerVelvet, 0, 0.55, -6.25);
  pbrBox(root, 0.35, 4.2, 3.4, foyerPaper, -2.4, 2.1, -4.65);
  pbrBox(root, 0.35, 4.2, 3.4, foyerPaper, 2.4, 2.1, -4.65);
  pbrBox(root, 5.2, 0.25, 3.8, darkWood, 0, 4.15, -4.5, { cast: false });
  addFramedArt(root, 0, 2.15, -5.98, 1.45, 0.95, 0, (g, w, h) => {
    g.fillStyle = "#482918"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d9a94e"; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#ffe6a6"; g.beginPath(); g.arc(w / 2, h * 0.45, 58, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#3a2112"; g.font = "900 34px Georgia"; g.textAlign = "center";
    g.fillText("GUILD ARCHIVE", w / 2, h * 0.85);
  });
  addPendantLamp(root, 0, 4.0, 2.95, -4.4, "#ffcf78", 2.2, 9.0);

  // Brass Pilasters Placed Strictly BETWEEN Shopfront Signs (`x = ±1.72, ±5.0` — zero Z-fighting!)
  for (const px of [-4.95, -1.75, 1.75, 4.95]) {
    pbrBox(root, 0.16, 5.4, 0.14, brass, px, 2.7, -2.60);
  }

  // Glowing Upper Clock Dial & `"CLOCKWORK HALL"` Emissive Marquee (`z = -2.62`)
  const signTex = makeCanvasTex(1024, 384, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#4e181e"); bg.addColorStop(0.55, "#742820"); bg.addColorStop(1, "#3b1418");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e6b85c"; g.lineWidth = 14; g.strokeRect(16, 16, w - 32, h - 32);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 84px Georgia, serif"; g.fillStyle = "#fff0b5";
    g.fillText("CLOCKWORK HALL", w / 2, h * 0.44);
    g.font = "bold 34px Arial, sans-serif"; g.fillStyle = "#ffe088";
    g.fillText("INVENTIONS  •  LEDGER  •  OPEN LATE", w / 2, h * 0.74);
  });
  pbrBox(root, 3.20, 0.92, 0.14, pbrEmissiveSign(signTex, "#ffd88e", 0.82), 0, 3.48, -2.62);

  // Illuminated Town Clock Face at Gable Peak (`0, 4.55, -2.60`)
  const clockTex = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#2b2016"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ead29b"; g.beginPath(); g.arc(w / 2, h / 2, 210, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "#9c6d24"; g.lineWidth = 20; g.stroke();
    g.strokeStyle = "#1c120b"; g.lineWidth = 14;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(w / 2 + Math.cos(a) * 158, h / 2 + Math.sin(a) * 158);
      g.lineTo(w / 2 + Math.cos(a) * 198, h / 2 + Math.sin(a) * 198);
      g.stroke();
    }
    g.lineWidth = 18;
    g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + 125, h / 2 - 72); g.stroke();
    g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 - 48, h / 2 - 140); g.stroke();
    g.fillStyle = "#1c120b"; g.beginPath(); g.arc(w / 2, h / 2, 18, 0, Math.PI * 2); g.fill();
  });
  pbrCyl(root, 0.50, 0.50, 0.14, brass, 0, 4.55, -2.62, { rx: Math.PI / 2, seg: 24 });
  pbrCyl(root, 0.44, 0.44, 0.16, pbrEmissiveSign(clockTex, "#ffd884", 0.35), 0, 4.55, -2.60, { rx: Math.PI / 2, seg: 24 });

  // Left & Right Glowing Shop Windows + Striped Awnings (`x = ±3.35`)
  const winTex = makeCanvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#fff2c2"); gr.addColorStop(1, "#e69a4a");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2b1a10"; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  });
  const awningTex = makeCanvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? "#8a222e" : "#f5ebd4";
      g.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  for (const sx of [-3.35, 3.35]) {
    pbrBox(root, 2.25, 1.85, 0.10, pbrEmissiveSign(winTex, "#ffd682", 0.90), sx, 1.55, -2.64);
    pbrBox(root, 2.55, 0.09, 1.05, pbrStd("#ffffff", { map: awningTex, roughness: 0.68 }), sx, 2.68, -2.18, { rx: 0.28 });
    addPbrPointLight(root, "#ffcf76", 2.1, 8.5, sx, 2.2, -1.6);
    addWallSconce(root, sx + (sx < 0 ? 1.28 : -1.28), 2.35, -2.62, 0, "#ffcf7a", 1.2, 6.0);
  }

  // Sidewalk Chrome Lamp Posts + Warm Glowing Globes + Overhead Catenary Wires
  for (const [lx, lz] of [[-4.8, 1.5], [4.8, 1.5]] as const) {
    pbrCyl(root, 0.055, 0.08, 4.4, chrome, lx, 2.2, lz, { seg: 12 });
    const g = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: "#fff6dc", emissive: new THREE.Color("#ffd078"), emissiveIntensity: 2.0, roughness: 0.2 }),
    );
    g.position.set(lx, 4.48, lz);
    root.add(g);
    addPbrPointLight(root, "#ffd17c", 1.75, 8.5, lx, 4.1, lz);
  }
  addCatenaryWire(root, [-4.8, 4.35, 1.5], [-1.75, 4.65, -2.62], 0.55, 0.015, "#1b1824");
  addCatenaryWire(root, [4.8, 4.35, 1.5], [1.75, 4.65, -2.62], 0.55, 0.015, "#1b1824");
  addCatenaryWire(root, [-4.8, 4.2, 1.5], [4.8, 4.2, 1.5], 0.72, 0.013, "#1b1824");

  // 3. Center Storytelling Workbench (`x = 0.05, z = 0.25`) + Clutter (Lamp, Cash, Coins, Brass Gears!)
  addStoryTable(root, 0.05, 0.35, { w: 1.85, d: 0.85, h: 0.78, ry: 0.02, coins: true, books: true, bills: true, lamp: true, lampColor: "#ffda88" });
  pbrCyl(root, 0.14, 0.14, 0.08, brass, -0.35, 0.82, 0.42, { seg: 12 });
  pbrCyl(root, 0.09, 0.09, 0.10, chrome, -0.18, 0.83, 0.50, { seg: 12 });

  // 4. Foreground Storytelling Parallax & Enclosing Perimeter Foliage/Boulders
  addLabeledCrate(root, -2.45, 0, 1.65, [0.92, 0.74, 0.80], "CHRONO PARTS", "FRAGILE", 0.32, true);
  addLabeledCrate(root, -2.38, 0.74, 1.60, [0.66, 0.52, 0.62], "PATENT #42", "SEALED", -0.14, false);
  addLabeledCrate(root, 2.55, 0, 1.55, [0.88, 0.72, 0.78], "GOLD VAULT", "ROYAL TAX", -0.28, true);
  addBarrel(root, 3.45, 0.45, 0.95);
  addBarrel(root, -3.55, 0.55, 0.95);
  addTimberFence(root, -5.6, 2.3, -2.9, 2.5, 2, 0.88);
  addTimberFence(root, 2.9, 2.5, 5.6, 2.3, 2, 0.88);

  // Enclosing Dusk Boulders & Canopy Foliage Behind Left/Right Wings (`detail=0` faceted cliffs, zero bare grass!)
  addBoulderCluster(root, -5.8, -1.6, 1.15, "#6b655c", 81);
  addBoulderCluster(root, 5.8, -1.6, 1.15, "#6b655c", 82);
  addFoliageTree(root, -5.7, -0.4, { height: 4.9, leafColor: "#335c3d", crownScale: 1.25, seed: 83 });
  addFoliageTree(root, 5.7, -0.4, { height: 4.9, leafColor: "#335c3d", crownScale: 1.25, seed: 84 });

  return { id: "showcase", root };
}

function showcaseActors(f: number): ActorFrame[] {
  const cyc = (f % 60) / 60;
  // 3-beat dramatic action wave across frames 0..59 matching `Astronauts` + `Flying Thunder` PDF cadence!
  const recoil = Math.sin(cyc * Math.PI); // peaks cleanly around f = 30
  const eyeRollUp = -0.78 * Math.sin(Math.min(1, cyc * 1.4) * Math.PI);
  return [
    {
      id: "lead",
      world: "showcase",
      outfit: LEAD_MINDDOODLER,
      pos: [-1.05, 0.12, -0.52],
      yaw: 0.38,
      mode: recoil > 0.45 ? "shock" : "point",
      expr: recoil > 0.45 ? "gasp" : "curious",
      talk: true,
      tilt: -11 * recoil,
      squash: 0.08 * recoil,
      headTilt: -6 * recoil,
      look: 0.55,
      sweat: recoil > 0.5 ? 0.8 : 0,
      seed: 1,
    },
    {
      id: "innovator",
      world: "showcase",
      outfit: SIDE_OUTFITS.youngInnovator,
      pos: [0.38, 0.12, -0.62],
      yaw: -0.25,
      mode: "offer",
      prop: "blueprint",
      expr: "amazed",
      talk: true,
      tilt: 10 * recoil,
      headTilt: 5 * recoil,
      look: -0.35,
      seed: 12,
    },
    {
      id: "merchant",
      world: "showcase",
      outfit: SIDE_OUTFITS.wealthyMan,
      pos: [1.45, 0.12, -0.45],
      yaw: -0.55,
      mode: "count",
      prop: "coinBag",
      expr: "smug",
      talk: false,
      look: 0.55,
      lookY: eyeRollUp,
      headTilt: -7 * recoil,
      tilt: -4 * recoil,
      seed: 15,
    },
    {
      id: "elder",
      world: "showcase",
      outfit: SIDE_OUTFITS.wiseElder,
      pos: [-0.36, 0.12, -1.95],
      yaw: 0.16,
      mode: "stand",
      prop: "lantern",
      expr: "smile",
      talk: true,
      seed: 18,
    },
  ];
}

const LONG_SPEC: PartSpec = {
  id: "long_showcase",
  totalFrames: 60,
  initialWorld: "showcase",
  whips: [],
  camAt: (f) => ({
    pos: [0.08 + Math.sin((f / 60) * Math.PI) * 0.35, 1.98, 5.45 - (f / 60) * 0.40],
    look: [0.05, 1.82, -1.55],
    roll: 0,
    fov: 44,
  }),
  // Zero Character DoF Blur (`cInf: 0`) so all 4 depth planes stay tack-sharp!
  dofAt: () => ({ focus: [0.15, 1.15, -0.55], cInf: 0 }),
  moodAt: () => ({ day: 0.12, golden: 0.28, twilight: 0.60 }),
  keyOverrideAt: () => ({
    keyColor: "#9cc2ff",
    keyIntensity: 1.12,
    hemiIntensity: 0.72,
    ambientLift: [0.27, 0.27, 0.32],
    envIntensity: 0.92,
  }),
  actorsAt: showcaseActors,
};

const SHORT_SPEC: PartSpec = {
  ...LONG_SPEC,
  id: "short_showcase",
  camAt: (f) => ({
    pos: [0.15 + Math.sin((f / 60) * Math.PI) * 0.28, 2.02, 6.25 - (f / 60) * 0.35],
    // Place cast cleanly inside upper/mid 9:16 band (`no blue floor edge, full street cobbles & crates below!`)
    look: [0.12, 1.38, -1.10],
    roll: 0,
    fov: 54,
  }),
};

const WORLDS = { showcase: buildComplexShowcaseWorld };

export const LongPbrShowcase: React.FC = () => (
  <PbrLongformPart spec={LONG_SPEC} worldBuilders={WORLDS} />
);

export const ShortPbrShowcase: React.FC = () => (
  <PbrLongformPart spec={SHORT_SPEC} worldBuilders={WORLDS} />
);
