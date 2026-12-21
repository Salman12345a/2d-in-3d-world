/**
 * World 1 (`w1_modern`): Modern Stressed Bedroom / Kitchen Fridge / Desk & Time-Tally Wall.
 * Built for `ancestors` Part 1 (`f=0..1563`): alarm -> fridge empty & power out -> stone-to-AI time bargain.
 */
import * as THREE from "three";
import {
  KitBatch, lam, lamPhong, box, cyl, groundDisc, addHorizonHills,
  addWindow3D, addRoomInteriorTrim, addDetailedBed, addBookProp, addDeskClutter,
  beveledPlanksHD, getKitMats,
} from "../shared/kit3d";
import { ctex } from "../shared/paint";
import type { WorldHandle } from "../shared/types";

export type ModernRefs = {
  fridgeDoor: THREE.Group;
  ceilingLight: THREE.PointLight;
  bulbMat: THREE.MeshBasicMaterial;
  alarmGlow: THREE.Mesh;
  aiPrism: THREE.Mesh;
};

const makeAlarmTex = () =>
  ctex("modern_alarm", 256, 128, (g) => {
    g.fillStyle = "#222936"; g.fillRect(0, 0, 256, 128);
    g.strokeStyle = "#4c5a72"; g.lineWidth = 8; g.strokeRect(8, 8, 240, 112);
    g.fillStyle = "#ff6652"; g.font = "bold 70px monospace"; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText("07:00", 128, 66);
  });

const makeTallyTex = () =>
  ctex("modern_tally_wall", 512, 320, (g) => {
    g.fillStyle = "#efe6d2"; g.fillRect(0, 0, 512, 320);
    g.strokeStyle = "#5c402c"; g.lineWidth = 14; g.strokeRect(10, 10, 492, 300);
    g.fillStyle = "#3b2c2a"; g.font = "bold 46px sans-serif"; g.fillText("DAILY HOURS?", 46, 72);
    g.fillStyle = "#486b99"; g.fillRect(52, 114, 150, 38);
    g.fillStyle = "#c98b38"; g.fillRect(52, 174, 260, 38);
    g.fillStyle = "#b84438"; g.fillRect(52, 234, 390, 38);
    g.fillStyle = "#fff8eb"; g.font = "bold 28px sans-serif";
    g.fillText("8 HRS", 68, 142); g.fillText("12 HRS", 68, 202); g.fillText("16+ HRS!", 68, 262);
  });

const makeSpearPosterTex = () =>
  ctex("modern_spear_poster", 384, 280, (g) => {
    g.fillStyle = "#e8d8ba"; g.fillRect(0, 0, 384, 280);
    g.strokeStyle = "#6e4b2c"; g.lineWidth = 12; g.strokeRect(8, 8, 368, 264);
    g.strokeStyle = "#4f3222"; g.lineWidth = 8;
    g.beginPath(); g.moveTo(64, 210); g.lineTo(295, 76); g.stroke();
    g.fillStyle = "#6f7b8a";
    g.beginPath(); g.moveTo(286, 62); g.lineTo(334, 52); g.lineTo(304, 92); g.closePath(); g.fill();
    g.fillStyle = "#4a332a"; g.font = "bold 26px sans-serif"; g.fillText("THEN  ->  NOW", 84, 246);
  });

export function buildModernWorld(): WorldHandle & { refs: ModernRefs } {
  const root = new THREE.Group();
  const km = getKitMats();
  const kb = new KitBatch();

  // Exterior ground & city silhouettes beyond right window
  const extGround = lam("w1_ext", () => ({ color: "#6e8770" }));
  groundDisc(root, 120, extGround, -0.05);
  addHorizonHills(root, "#5c7088", 95, 0.25, 12, 5);
  const cityMat = lam("w1_city", () => ({ color: "#52627a" }));
  for (let i = 0; i < 8; i++) {
    box(root, 4.5 + (i % 3), 10 + (i % 4) * 4, 4.5, cityMat, 18 + (i % 2) * 5, 5, -24 + i * 6.5);
  }

  // Hardwood floor (`beveledPlanksHD` tiled) & subtle woven rug
  const plankTex = beveledPlanksHD("w1_flr", { baseHex: "#a87a4e", seamHex: "#6e4928", repeat: [4, 4] });
  const floorMat = lam("w1_floor", () => ({ map: plankTex }));
  box(root, 12.2, 0.22, 11.4, floorMat, 0, -0.11, 0, 0, 0, 0, false, true);

  const rugMat = lam("w1_rug", () => ({ color: "#68829a" }));
  box(root, 5.4, 0.04, 3.8, rugMat, -1.2, 0.02, -0.4);

  // Cream warm apartment walls (open on +Z camera approach side)
  const wallMat = lam("w1_wall", () => ({ color: "#efe1c6", side: THREE.DoubleSide }));
  box(root, 12.2, 4.8, 0.28, wallMat, 0, 2.4, -5.2);   // back wall
  box(root, 0.28, 4.8, 11.2, wallMat, -5.9, 2.4, 0.2); // left wall
  // Right wall with big unglazed window gap (`z: -2.0 .. 1.6`) + pastel curtains framing glass!
  box(root, 0.28, 4.8, 3.4, wallMat, 5.9, 2.4, -3.7);
  box(root, 0.28, 4.8, 4.0, wallMat, 5.9, 2.4, 3.6);
  box(root, 0.28, 1.3, 4.2, wallMat, 5.9, 0.65, -0.1);
  box(root, 0.28, 1.1, 4.2, wallMat, 5.9, 4.25, -0.1);
  addWindow3D(kb, km, [5.9, 2.55, -0.1], { yaw: Math.PI / 2, w: 3.5, h: 2.5 });
  const curtMat = lam("w1_curt", () => ({ color: "#c9746b" }));
  box(root, 0.16, 2.75, 0.55, curtMat, 5.68, 2.45, -1.75);
  box(root, 0.16, 2.75, 0.55, curtMat, 5.68, 2.45, 1.55);

  // Interior wainscoting & rafters (`src/shared/kit`)
  addRoomInteriorTrim(kb, km, { x0: -5.7, x1: 5.7, yFloor: 0, yEave: 4.7, z0: -5.0, z1: 5.0 });
  const beamMat = lam("w1_beam", () => ({ color: "#68462c" }));
  for (const bz of [-3.8, -0.5, 2.8]) box(root, 11.6, 0.22, 0.24, beamMat, 0, 4.55, bz);

  // Tall Open-Front Oak Bookcase (`x=2.25, z=-4.65`) with visible colorful books
  const woodMat = lam("w1_oak", () => ({ color: "#96663d" }));
  box(root, 1.18, 2.55, 0.10, woodMat, 2.25, 1.28, -4.82); // back panel
  box(root, 0.10, 2.55, 0.46, woodMat, 1.70, 1.28, -4.60); // left cheek
  box(root, 0.10, 2.55, 0.46, woodMat, 2.80, 1.28, -4.60); // right cheek
  box(root, 1.20, 0.10, 0.48, woodMat, 2.25, 2.52, -4.60); // top cap
  const shelfCols = ["#b84a39", "#3c6898", "#508556", "#d49838", "#7a4e82"];
  for (let sy = 0; sy < 3; sy++) {
    const yBase = 0.55 + sy * 0.68;
    box(root, 1.06, 0.06, 0.44, lam("w1_shelf_w", () => ({ color: "#734b2a" })), 2.25, yBase, -4.60);
    for (let bi = 0; bi < 6; bi++) {
      box(root, 0.11, 0.36 + ((bi + sy) % 2) * 0.08, 0.28, lam(`bk_${shelfCols[(bi + sy) % 5]}`, () => ({ color: shelfCols[(bi + sy) % 5] })), 1.85 + bi * 0.16, yBase + 0.22, -4.56);
    }
  }

  // Left-wall coat rack & cozy oak wall mirror/shelf (`x=-5.65, z=-1.8`)
  box(root, 0.14, 0.22, 1.8, woodMat, -5.68, 2.1, -1.8);
  for (const cz of [-2.3, -1.8, -1.3]) cyl(root, 0.035, 0.035, 0.16, lam("w1_peg", () => ({ color: "#523a2c" })), -5.58, 2.1, cz, 0, Math.PI / 2, 6);

  // 1. Cozy Bed + Nightstand + Glowing Digital Alarm (`x=-3.4, z=-3.3`)
  addDetailedBed(kb, km, [-3.4, 0, -3.3], { yaw: Math.PI / 2 });
  box(root, 0.9, 0.72, 0.85, woodMat, -1.65, 0.36, -4.35);
  box(root, 0.42, 0.24, 0.22, lam("w1_clock_case", () => ({ color: "#363d4a" })), -1.65, 0.84, -4.3);
  const alarmGlow = box(root, 0.36, 0.18, 0.04, new THREE.MeshBasicMaterial({ map: makeAlarmTex() }), -1.65, 0.84, -4.18, 0, 0, 0, false, false);

  // 2. Hollow Open Refrigerator (`x=3.8, z=-4.1`) + small kitchen counter (`x=5.0, z=-4.1`)
  const fridgeMat = lamPhong("w1_fridge", () => ({ color: "#eef2f4", shininess: 40 }));
  const insideMat = lam("w1_fridge_in", () => ({ color: "#8fa8bc" }));
  box(root, 1.35, 2.35, 0.14, fridgeMat, 3.8, 1.18, -4.60);
  box(root, 0.12, 2.35, 1.02, fridgeMat, 3.18, 1.18, -4.12);
  box(root, 0.12, 2.35, 1.02, fridgeMat, 4.42, 1.18, -4.12);
  box(root, 1.35, 0.16, 1.02, fridgeMat, 3.8, 2.28, -4.12);
  box(root, 1.35, 0.20, 1.02, fridgeMat, 3.8, 0.10, -4.12);
  box(root, 1.12, 1.98, 0.04, insideMat, 3.8, 1.18, -4.51);
  for (const sy of [0.65, 1.18, 1.72]) box(root, 1.10, 0.05, 0.84, lam("w1_shelf", () => ({ color: "#d5e4ee" })), 3.8, sy, -4.10);
  const fridgeDoor = new THREE.Group();
  fridgeDoor.position.set(4.46, 1.18, -3.58);
  box(fridgeDoor, 1.30, 2.28, 0.12, fridgeMat, -0.65, 0, 0);
  box(fridgeDoor, 0.07, 0.55, 0.09, lam("w1_handle", () => ({ color: "#96a2ae" })), -1.18, 0.18, 0.09);
  root.add(fridgeDoor);

  box(root, 1.0, 0.92, 0.95, woodMat, 5.15, 0.46, -4.25);
  cyl(root, 0.11, 0.09, 0.22, lam("w1_kettle", () => ({ color: "#c95b48" })), 5.10, 1.03, -4.20, 0, 0, 10);

  // 3. Modern Oak Study Desk + Chair + AI Thinking Machine Prism + Books (`x=0.65, z=-4.25`)
  box(root, 2.2, 0.10, 1.0, woodMat, 0.65, 0.88, -4.25);
  for (const lx of [-0.35, 1.65]) for (const lz of [-4.65, -3.85]) cyl(root, 0.045, 0.04, 0.88, woodMat, lx, 0.44, lz);
  // Desk chair tucked slightly sideways (`x=0.65, z=-3.25`)
  box(root, 0.58, 0.08, 0.56, lam("w1_chair_pad", () => ({ color: "#4e6b8c" })), 0.65, 0.48, -3.15);
  box(root, 0.54, 0.56, 0.08, lam("w1_chair_pad", () => ({ color: "#4e6b8c" })), 0.65, 0.78, -2.88);
  for (const cx of [0.42, 0.88]) for (const cz of [-3.36, -2.92]) cyl(root, 0.03, 0.03, 0.46, woodMat, cx, 0.23, cz);
  addBookProp(kb, km, [0.05, 0.94, -4.2], { yaw: 0.25, coverHex: "#386898" });
  addBookProp(kb, km, [0.08, 1.12, -4.22], { open: true, yaw: -0.15, coverHex: "#b84a39", title: "TIME BARGAIN" });
  addDeskClutter(kb, km, [1.35, 0.94, -4.3]);
  // Thinking machine holographic monitor + rotating cyan crystal
  box(root, 0.92, 0.62, 0.08, lam("w1_mon", () => ({ color: "#3d4656" })), 0.72, 1.36, -4.45);
  box(root, 0.80, 0.50, 0.03, new THREE.MeshBasicMaterial({ color: "#72d8ff" }), 0.72, 1.36, -4.40, 0, 0, 0, false, false);
  const aiPrism = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.18, 0),
    new THREE.MeshBasicMaterial({ color: "#8ae8ff" })
  );
  aiPrism.position.set(0.72, 1.48, -4.12);
  root.add(aiPrism);

  // Wall posters ("DAILY HOURS 8/12/16" & "SPEAR THEN->NOW")
  box(root, 1.9, 1.25, 0.06, lam("w1_tally_board", () => ({ map: makeTallyTex() })), 0.65, 2.85, -5.02);
  box(root, 1.5, 1.12, 0.06, lam("w1_spear_board", () => ({ map: makeSpearPosterTex() })), -2.4, 2.8, -5.02);

  // Foreground blurred mug/book pedestal (`f=0..45` Cold Hook depth wipe)
  box(root, 1.1, 0.75, 0.75, woodMat, -1.3, 0.37, 2.3, 0.2);
  addBookProp(kb, km, [-1.45, 0.76, 2.25], { yaw: 0.4, coverHex: "#c95b3c" });
  cyl(root, 0.09, 0.08, 0.20, lam("w1_mug_fg", () => ({ color: "#faf2e2" })), -1.05, 0.85, 2.38);

  kb.build(root, true);

  // Warm overhead pendant bulb (flickers off cleanly at f=310..440 on "electricity is gone")
  cyl(root, 0.02, 0.02, 1.0, lam("w1_cord", () => ({ color: "#3b353e" })), 0.2, 4.1, -1.2);
  const bulbMat = new THREE.MeshBasicMaterial({ color: "#fff1c2" });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), bulbMat);
  bulb.position.set(0.2, 3.55, -1.2);
  root.add(bulb);
  const ceilingLight = new THREE.PointLight("#ffdf9c", 3.6, 16, 1.3);
  ceilingLight.position.set(0.2, 3.4, -1.2);
  root.add(ceilingLight);

  return {
    id: "w1_modern",
    root,
    refs: { fridgeDoor, ceilingLight, bulbMat, alarmGlow, aiPrism },
    update: (f: number) => {
      // Swing empty fridge open f=250..320; flicker power out f=305..450 then gently back in twilight glow
      const openT = Math.max(0, Math.min(1, (f - 255) / 36));
      fridgeDoor.rotation.y = openT * 1.55;
      aiPrism.rotation.y = f * 0.05;
      aiPrism.position.y = 1.48 + Math.sin(f * 0.12) * 0.04;

      const powerOff = f >= 305 && f < 460;
      const flicker = f >= 295 && f < 312 ? (f % 4 < 2 ? 0.15 : 1.0) : powerOff ? 0.0 : f >= 460 && f < 980 ? 0.75 : 1.0;
      ceilingLight.intensity = 3.6 * flicker;
      bulbMat.color.set(flicker > 0.2 ? "#fff1c2" : "#565a66");
      alarmGlow.visible = !(f >= 135 && f < 225); // "No alarm" blinks off at f=135..225!
    },
  };
}
