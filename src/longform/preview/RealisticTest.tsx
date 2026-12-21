/**
 * Soft-PBR + 2D Shadow-Receiving Cast Showcase (`src/longform/preview/RealisticTest.tsx`).
 * Uses our upgraded `src/longform/pbr_base/` long-form engine directly (`PbrLongformPart` +
 * `pbr_kit` + `PbrCastManager` + `GradeEffect` + `Bloom` + `RoomEnvironment`).
 */
import React from "react";
import * as THREE from "three";
import {
  addCatenaryWire,
  addPbrPointLight,
  makeCanvasTex,
  pbrBox,
  pbrBrass,
  pbrChrome,
  pbrEmissiveSign,
  pbrStd,
  pbrWetGround,
} from "../pbr_base/pbr_kit";
import { LEAD_MINDDOODLER, SIDE_OUTFITS } from "../pbr_base/pbr_actors";
import { PbrLongformPart } from "../pbr_base/PbrLongformComp";
import type { PartSpec, WorldHandle } from "../pbr_base/types";

function buildArcadeWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Dusk Wet-Sheen Asphalt + Safety Line
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), pbrWetGround("#383e54", 42, [3, 3]));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  root.add(floor);
  pbrBox(root, 14, 0.012, 0.085, pbrStd("#cfa230", { roughness: 0.48, metalness: 0.08 }), 0, 0.006, 1.32, { cast: false });

  // 2. Facade Architecture + Utility Unit
  const wallMat = pbrStd("#434668", { roughness: 0.74, metalness: 0.05 });
  const sideDarkMat = pbrStd("#2d314d", { roughness: 0.80, metalness: 0.04 });
  pbrBox(root, 4.5, 6.2, 0.55, wallMat, -3.19, 3.1, -0.30);
  pbrBox(root, 4.5, 6.2, 0.55, wallMat, 3.19, 3.1, -0.30);
  pbrBox(root, 2.0, 3.62, 0.55, wallMat, 0.0, 4.39, -0.30);
  pbrBox(root, 2.2, 6.5, 3.2, sideDarkMat, -4.2, 3.25, 0.9);
  pbrBox(root, 2.2, 6.5, 3.2, sideDarkMat, 4.2, 3.25, 0.9);
  pbrBox(root, 0.42, 0.55, 0.28, pbrStd("#686e86", { roughness: 0.55, metalness: 0.25 }), 2.22, 2.15, -0.02);

  // 3. Brushed Chrome Doorway & Brass Trim Pillars
  const chrome = pbrChrome();
  const brass = pbrBrass();
  pbrBox(root, 0.09, 2.62, 0.36, chrome, -0.96, 1.31, -0.18);
  pbrBox(root, 0.09, 2.62, 0.36, chrome, 0.96, 1.31, -0.18);
  pbrBox(root, 2.02, 0.09, 0.36, chrome, 0.0, 2.61, -0.18);
  pbrBox(root, 0.11, 5.2, 0.16, brass, -1.58, 2.6, -0.02);
  pbrBox(root, 0.11, 5.2, 0.16, brass, 1.58, 2.6, -0.02);

  // 4. Illuminated Graphic Signage
  const mainSignTex = makeCanvasTex(1024, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#4a191b");
    bg.addColorStop(0.55, "#6b2920");
    bg.addColorStop(1, "#3d1618");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    const rad = g.createRadialGradient(w * 0.5, h * 0.32, 30, w * 0.5, h * 0.45, 420);
    rad.addColorStop(0, "rgba(255, 204, 118, 0.28)");
    rad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e3b45a";
    g.lineWidth = 10;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.textAlign = "center";
    g.textBaseline = "middle";
    const tGrad = g.createLinearGradient(0, 120, 0, 290);
    tGrad.addColorStop(0, "#fff2bd");
    tGrad.addColorStop(0.45, "#f0bf54");
    tGrad.addColorStop(1, "#a87424");
    g.font = "bold 118px Georgia, serif";
    g.fillStyle = "rgba(18, 6, 8, 0.65)";
    g.fillText("PRIZE HALL", w / 2 + 4, 214);
    g.fillStyle = tGrad;
    g.fillText("PRIZE HALL", w / 2, 210);
    g.font = "600 32px Arial, sans-serif";
    g.fillStyle = "#f4dec0";
    g.fillText("A R C A D E   •   S L O T S", w / 2, 345);
  });
  pbrBox(root, 3.04, 1.38, 0.14, pbrEmissiveSign(mainSignTex, "#ffdca8", 0.75), 0.0, 3.42, -0.02);

  const topMarqueeTex = makeCanvasTex(1024, 512, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#6e1c4a");
    bg.addColorStop(1, "#3f1436");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#f2c36b";
    g.lineWidth = 10;
    g.strokeRect(16, 16, w - 32, h - 32);
    g.textAlign = "center";
    g.font = "bold 92px sans-serif";
    g.fillStyle = "#ffe680";
    g.fillText("OPEN LATE", w / 2, 210);
    g.font = "bold 46px Arial, sans-serif";
    g.fillStyle = "#ffffff";
    g.fillText("N E W   M A C H I N E S", w / 2, 330);
  });
  pbrBox(root, 3.04, 1.15, 0.14, pbrEmissiveSign(topMarqueeTex, "#ffb6db", 0.85), 0.0, 4.78, -0.02);

  const sideBannerTex = makeCanvasTex(256, 768, (g, w, h) => {
    const bg = g.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, "#8f2242");
    bg.addColorStop(1, "#5c1428");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#e8c47a";
    g.lineWidth = 8;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#ffe28a";
    g.font = "bold 96px Georgia, serif";
    g.textAlign = "center";
    g.fillText("7", w / 2, 230);
    g.font = "bold 28px Arial, sans-serif";
    g.fillStyle = "#f9dce6";
    g.fillText("L U C K Y", w / 2, 410);
    g.fillText("S E V E N", w / 2, 455);
  });
  pbrBox(root, 0.54, 1.85, 0.08, pbrEmissiveSign(sideBannerTex, "#ff99b8", 0.55), 1.28, 1.38, -0.01);
  pbrBox(root, 0.60, 1.92, 0.05, chrome, 1.28, 1.38, -0.03);

  // 5. Interior Arcade Hallway & Cabinets
  pbrBox(root, 3.4, 0.04, 9.5, pbrStd("#9c4b30", { roughness: 0.55 }), 0.0, 0.02, -5.0, { cast: false });
  const hallWall = pbrStd("#e6c696", { roughness: 0.55 });
  pbrBox(root, 3.4, 0.15, 9.5, hallWall, 0.0, 2.85, -5.0, { cast: false, recv: false });
  pbrBox(root, 0.15, 3.0, 9.5, hallWall, -1.65, 1.5, -5.0, { cast: false });
  pbrBox(root, 0.15, 3.0, 9.5, hallWall, 1.65, 1.5, -5.0, { cast: false });
  pbrBox(root, 3.5, 3.0, 0.2, hallWall, 0.0, 1.5, -9.6, { cast: false, recv: false });

  const ceilMat = new THREE.MeshStandardMaterial({ color: "#fff4d8", emissive: new THREE.Color("#ffecb8"), emissiveIntensity: 2.3, roughness: 0.2 });
  for (let i = 0; i < 6; i++) pbrBox(root, 1.35, 0.05, 0.72, ceilMat, 0.0, 2.75, -1.0 - i * 1.4, { cast: false, recv: false });

  const cabMat = pbrStd("#4e5c6e", { roughness: 0.40, metalness: 0.45 });
  const scrCols = ["#ff6448", "#58d4ff", "#ffe058", "#d272ff"];
  const scrMats = scrCols.map((hex) => new THREE.MeshStandardMaterial({ color: hex, emissive: new THREE.Color(hex), emissiveIntensity: 1.5, roughness: 0.25 }));
  const railMat = pbrChrome("#dce2ec", 0.20);
  for (let i = 0; i < 8; i++) {
    const cz = -1.25 - i * 0.96;
    const sm = scrMats[i % scrMats.length];
    for (const sx of [-1.08, 1.08]) {
      pbrBox(root, 0.56, 1.85, 0.82, cabMat, sx, 0.92, cz, { cast: false, recv: false });
      pbrBox(root, 0.12, 0.88, 0.66, sm, sx - Math.sign(sx) * 0.26, 1.25, cz, { cast: false, recv: false });
      pbrBox(root, 0.18, 0.06, 0.86, railMat, sx - Math.sign(sx) * 0.34, 0.68, cz, { cast: false, recv: false });
    }
  }

  // Carried Prize Boxes beside interior hero
  const redBox = pbrStd("#e62424", { roughness: 0.35, metalness: 0.08 });
  const blkBox = pbrStd("#22242c", { roughness: 0.38, metalness: 0.12 });
  for (let bi = 0; bi < 4; bi++) {
    pbrBox(root, 0.30, 0.28, 0.30, bi % 2 === 0 ? blkBox : redBox, 0.42, 0.68 + bi * 0.285, -0.16);
  }

  // 6. Catenary Power Wires & Motivated Colored Bounce Lights
  addCatenaryWire(root, [0.4, 4.25, 0.45], [3.4, 3.65, 0.75], 0.42);
  addCatenaryWire(root, [0.4, 4.45, 0.52], [3.4, 3.88, 0.82], 0.32);

  addPbrPointLight(root, "#3e74ee", 2.4, 8.0, -2.9, 1.7, 1.8, 1.7);
  addPbrPointLight(root, "#ffd28a", 10.5, 10.0, 0.0, 2.35, -1.55, 1.5);
  addPbrPointLight(root, "#ffe2a8", 9.0, 11.0, 0.0, 2.2, -4.8, 1.4);
  addPbrPointLight(root, "#a840ff", 7.5, 9.0, 2.4, 1.15, 2.1, 1.5);

  // Hidden off-screen shadow edge casting clean split across Left Guard
  pbrBox(root, 0.45, 5.2, 3.6, sideDarkMat, 3.87, 2.4, -0.08, { cast: true, recv: false });

  return { id: "w_arcade", root };
}

const SPEC: PartSpec = {
  id: "realistic_test",
  totalFrames: 1,
  initialWorld: "w_arcade",
  whips: [],
  camAt: () => ({ pos: [-0.10, 1.68, 6.45], look: [0.0, 2.25, -0.35], roll: 0, fov: 47 }),
  dofAt: () => ({ focus: [0.0, 1.4, 0.0], cInf: 2.5 }),
  moodAt: () => ({ day: 0, golden: 0, twilight: 1 }),
  keyOverrideAt: () => ({
    keyPos: [6.2, 2.1, 2.2],
    keyTarget: [-1.08, 1.0, 0.72],
    keyColor: "#ffd9a0",
    keyIntensity: 4.4,
    shadowRadius: 6,
    hemiIntensity: 0.42,
    envIntensity: 0.45,
    ambientLift: [0.18, 0.26, 0.48],
  }),
  actorsAt: () => [
    {
      id: "guard",
      world: "w_arcade",
      outfit: SIDE_OUTFITS.guard,
      pos: [-1.08, 0.01, 0.72],
      mode: "stand",
      expr: "curious",
      facing: 1,
      look: 0.35,
      seed: 12,
    },
    {
      id: "lead",
      world: "w_arcade",
      outfit: LEAD_MINDDOODLER,
      pos: [0.18, 0.01, -0.32],
      mode: "carry",
      expr: "determined",
      facing: -1,
      look: -0.35,
      scale: 0.90,
      phase: 0.15,
      seed: 1,
    },
  ],
};

export const RealisticTest: React.FC = () => (
  <PbrLongformPart spec={SPEC} worldBuilders={{ w_arcade: buildArcadeWorld }} />
);
