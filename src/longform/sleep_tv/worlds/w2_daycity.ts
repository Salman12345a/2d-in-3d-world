/**
 * World 2 (`w2_daycity`): Daytime Rush-Hour Avenue, Glass Office Bay & Unanswered Desk Phone.
 * Shows traffic passing, coworkers talking ("embarrassing conversation"), laptop mistake alert,
 * and glowing unread phone (`part_01 f=1215..1816` & `part_02 f=0..335`).
 */
import * as THREE from "three";
import { beveledPlanksHD, addBookProp, addDeskClutter, addForkedTree, KitBatch, createKitMats } from "../../../shared/kit";
import {
  addPbrPointLight, addPbrSpotLight, makeCanvasTex, pbrBox, pbrChrome, pbrCyl,
  pbrEmissiveSign, pbrFabric, pbrGlass, pbrLacquer, pbrStd, pbrWetGround,
} from "../../pbr_base/pbr_kit";
import { addDetailedCar } from "../shared/hero_props";
import type { WorldHandle } from "../../pbr_base/types";

export function buildDayCityWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = createKitMats((m) => m);
  const kb = new KitBatch();

  // 1. Exterior Street Asphalt (`z: -8.5..-2.2`) + Sidewalk (`z: -2.2..0.0`) + Office Floor (`z: 0..6.5`)
  const road = new THREE.Mesh(new THREE.PlaneGeometry(24, 7.0), pbrWetGround("#363d4d", 24, [4, 2]));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, -5.6);
  road.receiveShadow = true;
  root.add(road);
  pbrBox(root, 24, 0.012, 0.14, pbrStd("#d4a438", { roughness: 0.46 }), 0, 0.008, -5.6, { cast: false });

  // Sidewalk curb + lacquered timber office flooring
  pbrBox(root, 22, 0.14, 2.6, pbrStd("#9ea4af", { roughness: 0.72 }), 0, 0.07, -1.1, { sharp: true });
  const officeFloorTex = beveledPlanksHD("st_office_floor", { baseHex: "#9c7e62", seamHex: "#705740", repeat: [4, 3] });
  pbrBox(root, 18, 0.14, 7.2, pbrLacquer("#a88b70", { clearcoat: 0.45, roughness: 0.50, map: officeFloorTex }), 0, 0.07, 3.6, { sharp: true });

  // Enclosed Office Studio Backdrop (`z = +6.4` + wood acoustic slats + framed board + subtle desk glass screen)
  const officeWall = pbrStd("#dcd6ca", { roughness: 0.76 });
  const accentSlat = pbrLacquer("#6a4a33", { clearcoat: 0.58, roughness: 0.42 });
  pbrBox(root, 18.2, 4.8, 0.35, officeWall, 0, 2.4, 6.4, { sharp: true });
  pbrBox(root, 0.35, 4.8, 7.5, officeWall, -7.8, 2.4, 3.0, { sharp: true });
  pbrBox(root, 0.35, 4.8, 7.5, officeWall, 7.8, 2.4, 3.0, { sharp: true });
  pbrBox(root, 18.2, 0.25, 7.6, pbrStd("#d0cbc0", { roughness: 0.85 }), 0, 4.75, 3.0, { cast: false, sharp: true });

  for (let x = -5.6; x <= -2.8; x += 0.28) {
    pbrBox(root, 0.08, 3.2, 0.08, accentSlat, x, 1.75, 6.18, { cast: false });
  }
  // Far urban building blocks across street (`z = -10.5`) so zero open horizon gaps appear
  pbrBox(root, 7.5, 9.0, 2.2, pbrStd("#5a657c", { roughness: 0.72 }), -5.8, 4.5, -10.4, { cast: false });
  pbrBox(root, 8.2, 11.0, 2.2, pbrStd("#6d778d", { roughness: 0.72 }), 2.8, 5.5, -10.6, { cast: false });

  // 2. Office Mullion Columns (wide open central aisle `x = -5.4..+5.4` so foreground beams never block camera!)
  const chrome = pbrChrome("#7e8796", 0.34);
  pbrBox(root, 0.14, 3.8, 0.14, chrome, -5.6, 1.95, 0.25);
  pbrBox(root, 0.14, 3.8, 0.14, chrome, 5.6, 1.95, 0.25);
  pbrBox(root, 12.0, 0.18, 0.18, chrome, 0, 3.82, 0.25);

  // 3. Work Desk (`x = 2.1, z = 2.6`) + Lacquer Oak + Glass Cubicle Partition + Alert Laptop
  const oak = pbrLacquer("#7e5638", { clearcoat: 0.72, roughness: 0.36 });
  pbrBox(root, 2.25, 0.08, 1.05, oak, 2.1, 0.88, 2.65);
  // Subtle smudged glass divider screen on far side of desk (`z = 3.2`) + padded desk mat (`pbrFabric`)
  pbrBox(root, 2.1, 0.55, 0.03, pbrGlass("#d6e6f4", { transmission: 0.7, roughness: 0.22, seed: 35, opacity: 0.55 }), 2.1, 1.20, 3.16, { cast: false });
  pbrBox(root, 1.15, 0.015, 0.58, pbrFabric("#3e4656", { roughness: 0.88, seed: 36 }), 2.0, 0.928, 2.62, { ry: 0.03, cast: false, radius: 0.004 });
  for (const [lx, lz] of [[1.08, 2.22], [3.12, 2.22], [1.08, 3.08], [3.12, 3.08]] as const) {
    pbrBox(root, 0.07, 0.76, 0.07, oak, lx, 0.50, lz);
  }
  // Laptop (`x = 2.1, z = 2.65`)
  pbrBox(root, 0.56, 0.03, 0.38, pbrChrome(), 2.1, 0.935, 2.65);
  const laptopTex = makeCanvasTex(512, 320, (g, w, h) => {
    g.fillStyle = "#eef2f8";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#b83834";
    g.fillRect(0, 0, w, 64);
    g.fillStyle = "#ffffff";
    g.font = "bold 28px Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("⚠  CLIENT REPORT ERROR", w / 2, 42);
    g.fillStyle = "#3a4252";
    g.font = "bold 26px Arial, sans-serif";
    g.fillText("CORRECTION NEEDED IMMEDIATELY", w / 2, 165);
  });
  pbrBox(root, 0.56, 0.36, 0.03, pbrChrome(), 2.1, 1.12, 2.83, { rx: -0.18 });
  pbrBox(root, 0.52, 0.31, 0.015, pbrEmissiveSign(laptopTex, "#ffd8d2", 0.65), 2.1, 1.12, 2.81, { rx: -0.18, cast: false });

  // Unread phone screen on desk corner (`x = 1.32, z = 2.42`)
  const phoneTex = makeCanvasTex(256, 384, (g, w, h) => {
    g.fillStyle = "#242c3e";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#3c4b68";
    g.fillRect(20, 68, w - 40, 128);
    g.fillStyle = "#ffd66b";
    g.font = "bold 24px Arial, sans-serif";
    g.textAlign = "center";
    g.fillText("SENT: 4:15 PM", w / 2, 112);
    g.fillStyle = "#d8e2f0";
    g.fillText("No reply yet...", w / 2, 162);
  });
  pbrBox(root, 0.16, 0.025, 0.26, pbrStd("#222630", { roughness: 0.35 }), 1.32, 0.935, 2.42);
  pbrBox(root, 0.13, 0.01, 0.22, pbrEmissiveSign(phoneTex, "#a8d2ff", 0.8), 1.32, 0.95, 2.42, { cast: false });

  // 4. Coffee Corner Table (`x = -2.6, z = 2.5`) + Streetlamp + Trees + Moving Cars
  pbrCyl(root, 0.52, 0.52, 0.06, oak, -2.6, 0.90, 2.5, { seg: 16 });
  pbrCyl(root, 0.06, 0.08, 0.78, chrome, -2.6, 0.50, 2.5, { seg: 10 });
  addDeskClutter(kb, km, [2.78, 0.92, 2.75]);
  addBookProp(kb, km, [1.55, 0.92, 2.95], { yaw: -0.2, coverHex: "#7b3f36" });
  addForkedTree(kb, km, [-6.4, 0.14, -1.2], { height: 4.8, seed: 201 });
  addForkedTree(kb, km, [6.4, 0.14, -1.2], { height: 4.9, seed: 202 });
  kb.build(root, true);

  // Detailed Sculpted Cars (`carA` + `carB`) with headlights & volumetric cones!
  const carA = addDetailedCar(root, "#3b648f", 1);
  const carB = addDetailedCar(root, "#b85842", -1);

  addPbrSpotLight(root, "#ffe7c2", 2.8, 10.0, 2.1, 3.8, 2.1, 2.1, 0.9, 2.6, { angle: 0.75, penumbra: 0.7, castShadow: true });
  addPbrPointLight(root, "#ffd8a4", 1.25, 8.5, -2.6, 3.0, 2.5);

  return {
    id: "w2_daycity",
    root,
    update: (f, _total, partId) => {
      const gf = partId === "part_01" ? f : f + 1817;
      // Smooth continuous car pass along exterior avenue (`z=-4.2` & `z=-6.8`)
      const ax = -12 + ((gf * 0.085) % 24);
      const bx = 12 - ((gf * 0.072 + 8) % 24);
      carA.position.set(ax, 0, -4.1);
      carB.position.set(bx, 0, -6.7);
    },
  };
}
