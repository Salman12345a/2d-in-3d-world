/**
 * World 1 (`w1_cemetery`): Enclosed Sunlit Archaeological Vault & Heritage Gallery.
 * Competes directly with reference interiors: checkered travertine marble + Oriental runner,
 * deep sage paneled gallery walls with arched windows, velvet-roped Rich Gold Grave Pit vs.
 * Simple Stone Grave, hanging brass Edison lamps, foreground study desk & Artifact crates,
 * and the hero brass-framed `"OUR ANCESTORS"` painting on the north alcove for Part 8's Portal Glide.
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
  texPlankFloor,
  texWallpaperStripe,
} from "../shared/ref_props";

export function drawOurAncestorsArt(g: CanvasRenderingContext2D, w: number, h: number): void {
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, "#5c3b24");
  bg.addColorStop(0.6, "#8c5c34");
  bg.addColorStop(1, "#3d2514");
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Warm hearth halo behind painted ancestors
  const halo = g.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, w * 0.48);
  halo.addColorStop(0, "rgba(255,214,132,0.55)");
  halo.addColorStop(1, "rgba(255,214,132,0)");
  g.fillStyle = halo;
  g.fillRect(0, 0, w, h);

  // Silhouette doodles of Prehistoric Ancestor + Wise Elder on warm sepia canvas
  const drawFigure = (cx: number, cy: number, sc: number, robeCol: string, hatCol: string | null) => {
    g.fillStyle = robeCol;
    g.strokeStyle = "#261510";
    g.lineWidth = 6 * sc;
    g.beginPath();
    g.ellipse(cx, cy + 58 * sc, 36 * sc, 52 * sc, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = "#f2c6a0";
    g.beginPath();
    g.ellipse(cx, cy - 22 * sc, 42 * sc, 36 * sc, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (hatCol) {
      g.fillStyle = hatCol;
      g.beginPath();
      g.arc(cx, cy - 36 * sc, 42 * sc, Math.PI, 0);
      g.fill();
      g.stroke();
    }
    g.fillStyle = "#261510";
    g.beginPath();
    g.arc(cx - 12 * sc, cy - 22 * sc, 4 * sc, 0, Math.PI * 2);
    g.arc(cx + 12 * sc, cy - 22 * sc, 4 * sc, 0, Math.PI * 2);
    g.fill();
  };
  drawFigure(w * 0.36, h * 0.48, 0.95, "#a66d3e", "#4b2d1c");
  drawFigure(w * 0.64, h * 0.50, 0.90, "#6d7888", "#e5dfd5");

  // Brass placard along bottom of painting
  g.fillStyle = "#c9963e";
  g.fillRect(w * 0.18, h * 0.80, w * 0.64, h * 0.13);
  g.strokeStyle = "#4d3112";
  g.lineWidth = 4;
  g.strokeRect(w * 0.18, h * 0.80, w * 0.64, h * 0.13);
  g.fillStyle = "#241309";
  g.font = "900 34px Georgia, serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("OUR ANCESTORS", w * 0.5, h * 0.865);
}

export function buildW1Cemetery(): WorldHandle {
  const root = new THREE.Group();

  // 1. Checkered Travertine Marble Floor + Woven Persian Hall Runner
  const marbleTex = texMarbleTile("#e4dac6", "#cbbca0", "#95846a", [7, 7]);
  const floorMat = pbrStd("#ffffff", {
    map: marbleTex,
    roughness: 0.36,
    metalness: 0.08,
    roughnessMap: makeRoughnessNoiseTex(101, 118, 0.35, [4, 4]),
    envMapIntensity: 0.95,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);

  const rugMat = pbrStd("#ffffff", { map: texOrientalRug("#6f1b24", "#1b3348", "#d7ab54"), roughness: 0.86 });
  pbrBox(root, 2.35, 0.016, 10.2, rugMat, 0, 0.008, 1.0, { cast: false });

  // 2. Enclosed Museum Hall Architecture (zero flat empty exterior gaps)
  const wallMat = pbrStd("#ffffff", { map: texWallpaperStripe("#445b51", "#364941", "#cfa868", [5, 2]), roughness: 0.72 });
  const stoneMat = pbrStd("#c8bba2", { roughness: 0.78, metalness: 0.04, roughnessMap: makeRoughnessNoiseTex(102, 160, 0.25, [3, 3]) });
  const woodDark = pbrStd("#4a2d1a", { roughness: 0.64, map: texPlankFloor("#5a371f", "#3e2412", 14, [3, 2]) });
  const brass = pbrBrass("#d2a148", 0.28);

  // Back North Wall (`z = -4.8`) + Lower Wainscot + Crown Molding
  pbrBox(root, 14.0, 6.4, 0.45, wallMat, 0, 3.2, -4.85);
  pbrBox(root, 14.0, 1.15, 0.52, woodDark, 0, 0.575, -4.80);
  pbrBox(root, 14.0, 0.22, 0.60, stoneMat, 0, 5.95, -4.74);

  // Left & Right Enclosed Side Walls (`x = -5.6` and `x = +5.6`) + Pilasters
  pbrBox(root, 0.45, 6.4, 15.0, wallMat, -5.65, 3.2, 1.5);
  pbrBox(root, 0.45, 6.4, 15.0, wallMat, 5.65, 3.2, 1.5);
  pbrBox(root, 0.52, 1.15, 15.0, woodDark, -5.58, 0.575, 1.5);
  pbrBox(root, 0.52, 1.15, 15.0, woodDark, 5.58, 0.575, 1.5);
  for (const x of [-5.28, 5.28]) {
    for (const z of [-3.4, 0.2, 3.8]) {
      pbrBox(root, 0.36, 6.2, 0.48, stoneMat, x, 3.1, z);
    }
  }
  // Ceiling & Heavy Timber Rafters (tight framing so camera up-tilt shows architecture!)
  pbrBox(root, 14.0, 0.35, 15.5, stoneMat, 0, 6.25, 1.5, { cast: false });
  for (const z of [-3.4, -0.6, 2.2, 5.0]) {
    pbrBox(root, 12.2, 0.32, 0.34, woodDark, 0, 5.92, z);
  }

  // Sunlit Backlit Arched Windows on Left Wall (`x = -5.38`) throwing warm glow
  const winGlowTex = makeCanvasTex(256, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#fff2c6");
    gr.addColorStop(1, "#f2b768");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#3e2718";
    g.lineWidth = 14;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.beginPath();
    g.moveTo(w / 2, 0); g.lineTo(w / 2, h);
    g.moveTo(0, h * 0.35); g.lineTo(w, h * 0.35);
    g.moveTo(0, h * 0.68); g.lineTo(w, h * 0.68);
    g.stroke();
  });
  for (const wz of [-1.6, 2.0]) {
    pbrBox(root, 0.08, 2.95, 1.55, pbrEmissiveSign(winGlowTex, "#ffd88a", 0.92), -5.38, 3.15, wz);
    addPbrPointLight(root, "#ffcf7c", 1.3, 7.5, -4.4, 3.0, wz);
  }

  // 3. Centerpiece Focal Point (`z = -4.55`): Carved Stone Arch & Hero `"OUR ANCESTORS"` Portrait (Portal #2 Target!)
  pbrBox(root, 0.42, 3.65, 0.45, stoneMat, -1.62, 1.825, -4.48);
  pbrBox(root, 0.42, 3.65, 0.45, stoneMat, 1.62, 1.825, -4.48);
  pbrBox(root, 3.72, 0.42, 0.52, stoneMat, 0, 3.72, -4.46);
  addFramedArt(root, 0, 2.02, -4.54, 2.18, 1.52, 0, drawOurAncestorsArt, "#d8a84b");
  // Gallery plaque + warm brass picture spotlight above portrait
  addWallSconce(root, -1.95, 2.45, -4.56, 0, "#ffc76c", 1.4, 6.0);
  addWallSconce(root, 1.95, 2.45, -4.56, 0, "#ffc76c", 1.4, 6.0);
  addPbrPointLight(root, "#ffe2a6", 1.7, 5.5, 0, 3.1, -3.7);

  // Secondary Gallery Paintings along back & right walls
  addFramedArt(root, -3.55, 2.35, -4.58, 1.15, 0.92, 0, (g, w, h) => {
    g.fillStyle = "#d9c49e"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#483322"; g.font = "bold 46px Georgia"; g.textAlign = "center";
    g.fillText("9,000 BCE", w / 2, h * 0.35);
    g.fillStyle = "#7a522b"; g.fillRect(w * 0.16, h * 0.55, w * 0.68, h * 0.25);
  });
  addFramedArt(root, 3.55, 2.35, -4.58, 1.15, 0.92, 0, (g, w, h) => {
    g.fillStyle = "#2b4254"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#e8bc5c"; g.beginPath(); g.arc(w / 2, h * 0.46, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#192632"; g.font = "bold 36px Georgia"; g.textAlign = "center";
    g.fillText("STATUS", w / 2, h * 0.86);
  });

  // 4. Contrasting Ancient Burials on Left (`x = -2.2, z = 0.0`) vs. Right (`x = +2.2, z = 0.0`)
  // Left: Velvet-Roped Illuminated Rich Gold Grave Showcase
  pbrBox(root, 2.35, 0.22, 1.85, stoneMat, -2.2, 0.11, 0.0);
  pbrBox(root, 2.02, 0.05, 1.52, pbrStd("#5a4028", { roughness: 0.92 }), -2.2, 0.21, 0.0);
  const graveSteleTex = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#5c4a35"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#cfa14e"; g.lineWidth = 18; g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#ffebb8"; g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "900 54px Georgia"; g.fillText("RICH GRAVE", w / 2, h * 0.38);
    g.fillStyle = "#e6c37a"; g.font = "bold 36px Arial"; g.fillText("GOLD & IVORY", w / 2, h * 0.62);
  });
  pbrBox(root, 1.15, 0.92, 0.14, pbrStd("#ffffff", { map: graveSteleTex, roughness: 0.62 }), -2.2, 0.68, -0.78);
  // Gold chalices, torcs & jewels gleaming inside grave pit
  for (const [gx, gz, r] of [[-2.55, 0.12, 0.09], [-2.18, -0.15, 0.11], [-1.85, 0.18, 0.08], [-2.32, 0.35, 0.07]] as const) {
    pbrCyl(root, r, r * 0.65, 0.24, brass, gx, 0.33, gz, { seg: 12 });
  }
  addPbrPointLight(root, "#ffcc58", 1.3, 4.5, -2.2, 1.25, 0.05);
  // Museum brass stanchions & crimson velvet rope
  for (const [sx, sz] of [[-3.32, -0.95], [-1.08, -0.95], [-3.32, 0.98], [-1.08, 0.98]] as const) {
    pbrCyl(root, 0.032, 0.04, 0.82, brass, sx, 0.41, sz, { seg: 10 });
    pbrCyl(root, 0.11, 0.12, 0.04, brass, sx, 0.02, sz, { seg: 12 });
  }
  const ropeMat = pbrStd("#7e1824", { roughness: 0.68 });
  pbrBox(root, 2.24, 0.045, 0.045, ropeMat, -2.2, 0.72, 0.98);
  pbrBox(root, 0.045, 0.045, 1.92, ropeMat, -1.08, 0.72, 0.0);

  // Right (`x = +2.2, z = 0.0`): Modest Plain Earthen Grave Plot for direct visual contrast
  pbrBox(root, 2.05, 0.14, 1.55, pbrStd("#8c7f6c", { roughness: 0.86 }), 2.2, 0.07, 0.0);
  pbrBox(root, 1.72, 0.05, 1.24, pbrStd("#6a5136", { roughness: 0.94 }), 2.2, 0.14, 0.0);
  pbrBox(root, 0.56, 0.68, 0.11, pbrStd("#80786c", { roughness: 0.88 }), 2.2, 0.45, -0.68);
  pbrCyl(root, 0.14, 0.10, 0.15, pbrStd("#9b6a46", { roughness: 0.84 }), 2.15, 0.22, 0.14, { seg: 12 });

  // 5. Overhead Hanging Brass Edison Pendant Lamps along Hall Axis
  addPendantLamp(root, -2.1, 5.9, 3.85, -1.4, "#ffd482", 1.5, 8.5);
  addPendantLamp(root, 2.1, 5.9, 3.85, -1.4, "#ffd482", 1.4, 8.5);
  addPendantLamp(root, 0.0, 5.9, 4.15, 1.6, "#ffda92", 1.8, 9.5);

  // 6. Foreground Depth & Story Clutter (`z = +2.8..+4.8`)
  addStoryTable(root, 3.15, 3.1, { w: 1.55, d: 0.86, ry: -0.24, coins: true, books: true, lamp: true });
  addLabeledCrate(root, -3.55, 0, 2.8, [0.95, 0.85, 0.88], "9,000 BCE", "SITE A-1", 0.18, true);
  addLabeledCrate(root, -3.45, 0.85, 2.75, [0.68, 0.56, 0.65], "ARTIFACTS", "FRAGILE", -0.14, false);
  addLabeledCrate(root, -4.15, 0, 4.1, [0.85, 0.78, 0.82], "EXCAVATION", "SURVEY", 0.34, true);
  addBarrel(root, 4.35, 3.8, 1.0);
  addBarrel(root, 4.45, 1.2, 0.9);
  pbrCyl(root, 0.34, 0.36, 1.08, pbrChrome("#7e8794", 0.34), -4.5, 0.54, 0.35, { seg: 14 });

  return { id: "w1_cemetery", root };
}
