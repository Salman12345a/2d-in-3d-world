/**
 * World 6 (`w6_modern`): Warm Modern Loft Room (with matched `"OUR ANCESTORS"` wall frame)
 * seamlessly opening onto a `PRIZE HALL`-grade Rain-Slicked Dusk Neon Boulevard.
 * Features sage pinstripe loft wallpaper, hardwood parquet + Persian study rug, cluttered
 * bill/book study desk with warm table lamp, armchair, potted plant, chrome balcony doors
 * opening onto `x > +4` wet-asphalt street, glowing `"BAKERY"` & `"CORNER CAFE / OPEN LATE"`
 * shopfronts, striped awnings, overhead catenary wires, and warm sidewalk lamp pools.
 */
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
} from "../../pbr_base/pbr_kit";
import type { WorldHandle } from "../shared/types";
import {
  addFramedArt,
  addLabeledCrate,
  addPendantLamp,
  addStoryTable,
  addWallSconce,
  texOrientalRug,
  texPlankFloor,
  texWallpaperStripe,
} from "../shared/ref_props";
import { drawOurAncestorsArt } from "./w1_cemetery";

export function buildW6Modern(): WorldHandle {
  const root = new THREE.Group();

  // ================= PART A: WARM MODERN LOFT STUDY ROOM (`x: -3.8..+3.5, z: -3.8..+3.6`) =================
  const parquetMat = pbrStd("#ffffff", {
    map: texPlankFloor("#875c36", "#664120", 61, [4, 4]),
    roughness: 0.48,
    metalness: 0.06,
    roughnessMap: makeRoughnessNoiseTex(601, 132, 0.25, [3, 3]),
  });
  pbrBox(root, 7.6, 0.14, 7.6, parquetMat, -0.1, 0.07, -0.1, { cast: false });
  pbrBox(root, 3.4, 0.018, 2.7, pbrStd("#ffffff", { map: texOrientalRug("#203a52", "#75222c", "#e0b158"), roughness: 0.85 }), 0.2, 0.148, -0.4, { cast: false });

  const sageWall = pbrStd("#ffffff", { map: texWallpaperStripe("#4d695c", "#3e574c", "#d8be82", [4, 2]), roughness: 0.72 });
  const darkWood = pbrStd("#442917", { roughness: 0.62 });
  const creamPlaster = pbrStd("#e4dac6", { roughness: 0.78 });
  const chrome = pbrChrome("#cfd6e2", 0.22);
  const brass = pbrBrass("#d4a44a", 0.26);

  // North Wall (`z = -3.72`) with matching hero `"OUR ANCESTORS"` Portrait (Portal Glide #2 exit!)
  pbrBox(root, 7.6, 4.4, 0.28, sageWall, -0.1, 2.25, -3.72);
  pbrBox(root, 7.6, 0.92, 0.34, darkWood, -0.1, 0.46, -3.68);
  pbrBox(root, 7.6, 0.20, 0.38, creamPlaster, -0.1, 4.32, -3.66);
  addFramedArt(root, 0, 2.02, -3.54, 2.18, 1.52, 0, drawOurAncestorsArt, "#d8a84b");
  addWallSconce(root, -1.65, 2.35, -3.55, 0, "#ffd484", 1.25, 5.5);
  addWallSconce(root, 1.65, 2.35, -3.55, 0, "#ffd484", 1.25, 5.5);

  // West Wall (`x = -3.75`) + Cozy Bookshelf & Sofa/Armchair + Ceiling
  pbrBox(root, 0.28, 4.4, 7.6, sageWall, -3.75, 2.25, -0.1);
  pbrBox(root, 0.34, 0.92, 7.6, darkWood, -3.70, 0.46, -0.1);
  pbrBox(root, 7.8, 0.24, 7.8, creamPlaster, -0.1, 4.45, -0.1, { cast: false });
  addPendantLamp(root, 0, 4.35, 3.35, -0.6, "#ffda92", 1.75, 8.5);

  // Bookshelf along West Wall (`x = -3.28, z = -2.2`)
  pbrBox(root, 0.56, 2.6, 1.75, darkWood, -3.28, 1.38, -2.2);
  const bookColors = ["#8e262e", "#2b5575", "#c7963e", "#3d6b47", "#7d4b32"];
  for (let sh = 0; sh < 3; sh++) {
    const sy = 0.72 + sh * 0.68;
    pbrBox(root, 0.50, 0.05, 1.65, darkWood, -3.26, sy, -2.2);
    for (let b = 0; b < 7; b++) {
      pbrBox(root, 0.28, 0.34 + ((b * 3 + sh) % 3) * 0.06, 0.14, pbrStd(bookColors[(b + sh) % bookColors.length], { roughness: 0.72 }), -3.22, sy + 0.20, -2.85 + b * 0.21);
    }
  }
  // Potted Indoor Plant (`x = -2.75, z = -3.15`)
  pbrCyl(root, 0.24, 0.18, 0.44, pbrStd("#9e5a3b", { roughness: 0.78 }), -2.75, 0.32, -3.15);
  for (let i = 0; i < 4; i++) {
    const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.28, 1), pbrStd("#3e703f", { roughness: 0.76 }));
    leaf.position.set(-2.75 + Math.cos(i * 1.57) * 0.18, 0.85 + (i % 2) * 0.18, -3.15 + Math.sin(i * 1.57) * 0.18);
    leaf.castShadow = true;
    root.add(leaf);
  }
  // Upholstered Cozy Reading Armchair (`x = -2.45, z = +0.4`)
  const chairMat = pbrStd("#7e2c36", { roughness: 0.78 });
  pbrBox(root, 0.92, 0.42, 0.88, chairMat, -2.45, 0.35, 0.45, { ry: 0.42 });
  pbrBox(root, 0.92, 0.78, 0.24, chairMat, -2.68, 0.78, 0.25, { ry: 0.42 });

  // Cozy Study Desk (`x = -0.95, z = -1.85`) with glowing lamp, stacked cash/bills, laptop/phone, books
  addStoryTable(root, -1.1, -1.95, { w: 1.55, d: 0.82, ry: 0.08, coins: true, books: true, bills: true, lamp: true, lampColor: "#ffd884" });

  // Open Chrome-Framed Balcony Archway (`x = +3.55`, WIDE `z = -2.4..+2.8` clear walk/fly-through!)
  pbrBox(root, 0.42, 4.4, 1.4, slateWallMat(), 3.55, 2.25, -3.1);
  pbrBox(root, 0.42, 4.4, 1.2, slateWallMat(), 3.55, 2.25, 3.15);
  pbrBox(root, 0.42, 1.15, 5.2, slateWallMat(), 3.55, 3.92, 0.05);
  // Chrome doorframe mullions + short exterior transition step down to wet boulevard
  pbrBox(root, 0.12, 3.35, 0.12, chrome, 3.55, 1.75, -2.35);
  pbrBox(root, 0.12, 3.35, 0.12, chrome, 3.55, 1.75, 2.50);
  pbrBox(root, 0.12, 0.12, 4.95, chrome, 3.55, 3.36, 0.08);
  pbrBox(root, 1.25, 0.12, 5.4, pbrStd("#494e5f", { roughness: 0.58 }), 4.15, 0.06, 0.1);

  function slateWallMat() {
    return pbrStd("#343952", { roughness: 0.76, metalness: 0.05 });
  }

  // ================= PART B: `PRIZE HALL`-GRADE WET DUSK NEON BOULEVARD (`x: +4.5..+18.0`) =================
  const wetStreetMat = pbrWetGround("#363b52", 609, [5, 5]);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), wetStreetMat);
  street.rotation.x = -Math.PI / 2;
  street.position.set(11.5, -0.02, 0.0);
  street.receiveShadow = true;
  root.add(street);

  // Yellow Traffic Centerline + Curbs
  pbrBox(root, 0.12, 0.015, 18.0, pbrStd("#cfa230", { roughness: 0.48 }), 8.2, -0.01, 0.0, { cast: false });
  const sidewalkMat = pbrStd("#4e5368", { roughness: 0.58, metalness: 0.08, roughnessMap: makeRoughnessNoiseTex(612, 140, 0.3, [4, 4]) });
  pbrBox(root, 3.8, 0.14, 18.0, sidewalkMat, 12.6, 0.05, 0.0);
  pbrBox(root, 2.2, 0.14, 18.0, sidewalkMat, 4.8, 0.05, 0.0);

  // Shopfront Building Row along `x = +14.2` (`z = -7..+7`) facing `-X` toward the Loft!
  const brickWall = slateWallMat();
  const trimWall = pbrStd("#262a3e", { roughness: 0.82 });
  pbrBox(root, 2.8, 6.8, 16.0, brickWall, 15.2, 3.4, 0.0);
  pbrBox(root, 0.35, 6.8, 1.2, trimWall, 13.7, 3.4, -4.4);
  pbrBox(root, 0.35, 6.8, 1.2, trimWall, 13.7, 3.4, 0.0);
  pbrBox(root, 0.35, 6.8, 1.2, trimWall, 13.7, 3.4, 4.4);
  for (const bz of [-4.4, 0.0, 4.4]) {
    pbrBox(root, 0.16, 5.4, 0.16, brass, 13.70, 2.7, bz);
  }
  // Distant North & West Dusk Townhouse Skyline (zero flat blank wall!)
  const duskWinTex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#ffd984"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#262b40"; g.lineWidth = 14; g.strokeRect(8, 8, w - 16, h - 16);
    g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  });
  const duskWinMat = pbrEmissiveSign(duskWinTex, "#ffd884", 0.65);
  for (const [bx, bz, bw, bh] of [
    [6.5, -10.5, 4.8, 7.2],
    [11.8, -10.2, 5.2, 8.4],
    [1.8, -9.2, 4.4, 6.4],
  ] as const) {
    pbrBox(root, bw, bh, 2.6, brickWall, bx, bh * 0.5, bz);
    pbrBox(root, 0.9, 1.15, 0.10, duskWinMat, bx - 0.9, 3.8, bz + 1.32);
    pbrBox(root, 0.9, 1.15, 0.10, duskWinMat, bx + 0.9, 3.8, bz + 1.32);
    pbrBox(root, 0.9, 1.15, 0.10, duskWinMat, bx - 0.9, 2.1, bz + 1.32);
  }
  // Upper-story Loft Facade flanking Balcony along x = +3.55
  pbrBox(root, 1.4, 7.2, 4.6, brickWall, 2.8, 3.6, -6.2);
  pbrBox(root, 1.4, 7.2, 4.6, brickWall, 2.8, 3.6, 5.9);
  pbrBox(root, 0.10, 1.15, 0.9, duskWinMat, 3.52, 2.2, -5.5);
  pbrBox(root, 0.10, 1.15, 0.9, duskWinMat, 3.52, 2.2, 5.2);

  // Shopfront 1 (`z = -2.2`): Glowing `"CORNER CAFE • OPEN LATE"` Backlit Signage & Warm Window Showcase
  const cafeSignTex = makeCanvasTex(1024, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#4c181d");
    bg.addColorStop(0.55, "#6f2920");
    bg.addColorStop(1, "#3d1518");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e6b85a"; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 96px Georgia, serif"; g.fillStyle = "#ffebb0";
    g.fillText("CORNER CAFE", w / 2, 200);
    g.font = "bold 40px Arial, sans-serif"; g.fillStyle = "#ffe680";
    g.fillText("OPEN LATE  •  FRESH BREW", w / 2, 335);
  });
  pbrBox(root, 0.18, 1.32, 3.2, pbrEmissiveSign(cafeSignTex, "#ffda96", 0.85), 13.68, 3.55, -2.2);

  // Shopfront 2 (`z = +2.2`): Glowing `"BAKERY & GOODS"` Magenta/Gold Marquee
  const bakerySignTex = makeCanvasTex(1024, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#681b48"); bg.addColorStop(1, "#3c1334");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f2c36b"; g.lineWidth = 14; g.strokeRect(18, 18, w - 36, h - 36);
    g.textAlign = "center"; g.textBaseline = "middle";
    g.font = "bold 104px Georgia, serif"; g.fillStyle = "#ffe888";
    g.fillText("CITY BAKERY", w / 2, 200);
    g.font = "bold 42px Arial, sans-serif"; g.fillStyle = "#ffffff";
    g.fillText("ARTISAN LOAVES & PASTRY", w / 2, 335);
  });
  pbrBox(root, 0.18, 1.32, 3.2, pbrEmissiveSign(bakerySignTex, "#ffbae0", 0.85), 13.68, 3.55, 2.2);

  // Glowing Interior Shop Display Windows + Striped Awnings + Sidewalk Point Lights
  const shopWinTex = makeCanvasTex(512, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#fff0bd");
    gr.addColorStop(1, "#e69a4a");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = "rgba(45,22,12,0.55)";
    for (let y = 130; y < h; y += 130) g.fillRect(0, y, w, 16);
    g.strokeStyle = "#2b1b12"; g.lineWidth = 16; g.strokeRect(8, 8, w - 16, h - 16);
  });
  const awningStripe = makeCanvasTex(512, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 === 0 ? "#8e212e" : "#f2e7d0";
      g.fillRect((i * w) / 8, 0, w / 8, h);
    }
  });
  for (const [wz, lCol] of [[-2.2, "#ffd178"], [2.2, "#ffb8d8"]] as const) {
    pbrBox(root, 0.12, 2.15, 2.75, pbrEmissiveSign(shopWinTex, lCol, 0.88), 13.72, 1.38, wz);
    pbrBox(root, 1.05, 0.10, 3.05, pbrStd("#ffffff", { map: awningStripe, roughness: 0.68 }), 13.18, 2.68, wz, { rz: 0.28 });
    addPbrPointLight(root, lCol, 2.4, 9.5, 11.8, 2.4, wz);
  }

  // Sidewalk Chrome Lamp Posts + Warm Glowing Globes + Overhead Catenary Street Wires
  for (const lz of [-4.8, 0.0, 4.8]) {
    pbrCyl(root, 0.06, 0.09, 4.6, chrome, 11.15, 2.3, lz, { seg: 12 });
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 12, 10),
      new THREE.MeshStandardMaterial({ color: "#fff6da", emissive: new THREE.Color("#ffd078"), emissiveIntensity: 2.2, roughness: 0.2 }),
    );
    globe.position.set(11.15, 4.68, lz);
    root.add(globe);
    addPbrPointLight(root, "#ffcf76", 1.8, 9.0, 10.6, 4.2, lz);
  }
  addCatenaryWire(root, [11.15, 4.5, -4.8], [3.6, 4.1, -3.0], 0.55, 0.014, "#1b1824");
  addCatenaryWire(root, [11.15, 4.5, 0.0], [3.6, 4.1, 2.9], 0.58, 0.014, "#1b1824");
  addCatenaryWire(root, [11.15, 4.5, 4.8], [13.7, 5.2, 4.2], 0.35, 0.012, "#1b1824");

  // Street Furniture: Sidewalk Bistro Table (`x = 12.1, z = -1.6`), Produce Crates, Foreground Bollards
  addStoryTable(root, 12.15, -1.65, { w: 1.05, d: 0.72, ry: 0.15, coins: false, books: false, bills: true, lamp: true });
  addLabeledCrate(root, 12.25, 0.12, 2.45, [0.85, 0.65, 0.75], "DELIVERY", "FRESH GOODS", -0.2, true);
  for (const [bx, bz] of [[5.3, -3.2], [5.3, 3.2], [11.1, -2.5], [11.1, 2.5]] as const) {
    pbrCyl(root, 0.08, 0.09, 0.86, chrome, bx, 0.45, bz, { seg: 10 });
  }

  return { id: "w6_modern", root };
}
