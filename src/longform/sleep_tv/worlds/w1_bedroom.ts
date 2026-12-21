/**
 * World 1 (`w1_bedroom`): Enclosed Bedroom, Nightstand TV, Empty-Pillow Bed & Lonely Kitchenette.
 * Uses `RoundedBoxGeometry` (`pbrBox`), `MeshPhysicalMaterial` (`pbrFabric` sheen pillows/wrinkled duvet,
 * `pbrLacquer` oak/walnut, `pbrGlass` smudged TV screen & window), shadow-casting `SpotLight`s on lamp & TV,
 * volumetric passing-car headlight cone, and lived-in apartment imperfections.
 */
import * as THREE from "three";
import { beveledPlanksHD, addBookProp, addDeskClutter, KitBatch, createKitMats } from "../../../shared/kit";
import {
  addPbrPointLight, addPbrSpotLight, pbrBox, pbrBrass,
  pbrEmissiveSign, pbrFabric, pbrGlass, pbrLacquer, pbrStd,
} from "../../pbr_base/pbr_kit";
import {
  addImperfectApartmentClutter, addSculptedBed, addSculptedDiningSet,
  addSculptedLamp, addSculptedTVSet,
} from "../shared/hero_props";
import type { WorldHandle } from "../../pbr_base/types";

export function buildBedroomWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = createKitMats((m) => m);
  const kb = new KitBatch();

  // 1. Enclosed Bedroom + Apartment Flooring (beveled planks + fabric woven rug)
  const floorTex = beveledPlanksHD("st_bed_floor", { baseHex: "#6f533e", seamHex: "#4b3526", repeat: [4, 4] });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 14),
    pbrLacquer("#967a62", { clearcoat: 0.38, roughness: 0.54, map: floorTex, seed: 5 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  root.add(floor);

  const rugMat = pbrFabric("#49556c", { roughness: 0.94, sheen: 0.78, seed: 6 });
  pbrBox(root, 4.4, 0.024, 3.6, rugMat, 2.0, 0.012, -1.8, { cast: false, radius: 0.012 });

  // 2. Enclosed Room Perimeter Walls + Wainscoting
  const wallMat = pbrStd("#374059", { roughness: 0.80, metalness: 0.04 });
  const wainscotMat = pbrStd("#4a536d", { roughness: 0.72, metalness: 0.05 });
  const trimMat = pbrLacquer("#d8d0c2", { clearcoat: 0.45, roughness: 0.52, seed: 8 });

  pbrBox(root, 3.4, 4.5, 0.35, wallMat, -5.85, 2.25, -5.4, { sharp: true });
  pbrBox(root, 9.8, 4.5, 0.35, wallMat, 2.6, 2.25, -5.4, { sharp: true });
  pbrBox(root, 2.1, 1.25, 0.35, wallMat, -3.2, 0.62, -5.4, { sharp: true });
  pbrBox(root, 2.1, 1.70, 0.35, wallMat, -3.2, 3.65, -5.4, { sharp: true });

  // Window frame + transmissive smudged glass (`pbrGlass`)
  pbrBox(root, 2.0, 0.09, 0.14, trimMat, -3.2, 1.24, -5.32);
  pbrBox(root, 2.0, 0.09, 0.14, trimMat, -3.2, 2.80, -5.32);
  pbrBox(root, 0.09, 1.62, 0.14, trimMat, -4.15, 2.02, -5.32);
  pbrBox(root, 0.09, 1.62, 0.14, trimMat, -2.25, 2.02, -5.32);
  pbrBox(root, 1.82, 1.48, 0.03, pbrGlass("#3a5a8c", { transmission: 0.72, roughness: 0.20, seed: 9, opacity: 0.55 }), -3.2, 2.02, -5.45, { cast: false, sharp: true });
  pbrBox(root, 12.0, 6.0, 0.4, pbrStd("#1d263d", { roughness: 0.85 }), -3.0, 2.4, -7.8, { cast: false, sharp: true });

  pbrBox(root, 0.35, 4.5, 11.2, wallMat, 7.3, 2.25, -0.1, { sharp: true });
  pbrBox(root, 15.0, 4.5, 0.35, wallMat, 0, 2.25, 5.2, { sharp: true });
  pbrBox(root, 0.35, 4.5, 11.2, wallMat, -7.3, 2.25, -0.1, { sharp: true });
  pbrBox(root, 15.2, 0.25, 11.2, pbrStd("#2b3248", { roughness: 0.88 }), 0, 4.48, -0.1, { cast: false, sharp: true });

  pbrBox(root, 9.6, 1.05, 0.08, wainscotMat, 2.5, 0.52, -5.20, { cast: false, sharp: true });
  pbrBox(root, 14.4, 1.05, 0.08, wainscotMat, 0, 0.52, 5.00, { cast: false, sharp: true });
  pbrBox(root, 9.6, 0.06, 0.11, trimMat, 2.5, 1.06, -5.18, { cast: false });
  pbrBox(root, 14.4, 0.06, 0.11, trimMat, 0, 1.06, 4.98, { cast: false });

  // 3. Sculpted Bed, Dented vs Empty Pillow & Wrinkled Vertex-Folded Blanket
  const { blanketGroup } = addSculptedBed(root, 2.0, -2.2);

  // Nightstand (`x = 0.22, z = -3.05`) + Digital Clock + Audio Speaker + Bedside Glasses
  const oak = pbrLacquer("#6a462f", { clearcoat: 0.72, roughness: 0.38, seed: 10 });
  pbrBox(root, 0.72, 0.66, 0.62, oak, 0.22, 0.33, -3.05);
  pbrBox(root, 0.78, 0.06, 0.68, oak, 0.22, 0.68, -3.05);

  const clockCv = document.createElement("canvas");
  clockCv.width = 512;
  clockCv.height = 256;
  const clockTex = new THREE.CanvasTexture(clockCv);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  const drawClock = (timeStr: string, col = "#6fe8ff") => {
    const g = clockCv.getContext("2d")!;
    g.fillStyle = "#19202e";
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#485878";
    g.lineWidth = 8;
    g.strokeRect(8, 8, 496, 240);
    g.fillStyle = col;
    g.font = "bold 104px monospace";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(timeStr, 256, 132);
    clockTex.needsUpdate = true;
  };
  drawClock("11:42");
  pbrBox(root, 0.28, 0.15, 0.12, pbrLacquer("#262b38", { roughness: 0.36 }), 0.12, 0.78, -3.02, { ry: 0.14 });
  const clkFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.11),
    pbrEmissiveSign(clockTex, "#8cf0ff", 0.9),
  );
  clkFace.position.set(0.13, 0.78, -2.956);
  clkFace.rotation.y = 0.14;
  root.add(clkFace);

  pbrBox(root, 0.18, 0.22, 0.16, pbrLacquer("#2c3240", { roughness: 0.42 }), 0.44, 0.81, -2.96, { ry: -0.18 });
  const speakerRingMat = new THREE.MeshStandardMaterial({
    color: "#384052",
    emissive: new THREE.Color("#ffb454"),
    emissiveIntensity: 0.0,
    roughness: 0.35,
  });
  pbrBox(root, 0.14, 0.04, 0.02, speakerRingMat, 0.43, 0.86, -2.875, { ry: -0.18, cast: false });
  const speakerLight = addPbrPointLight(root, "#ffbe68", 0.0, 3.2, 0.44, 0.96, -2.8);

  // Right nightstand + Sculpted Ceramic/Shade Lamp w/ Real Shadow-Casting SpotLight!
  pbrBox(root, 0.70, 0.66, 0.62, oak, 3.78, 0.33, -3.05);
  const { shadeMat: lampShadeMat, lampSpot, lampHalo } = addSculptedLamp(root, 3.78, 0.66, -3.05);

  // 4. Sculpted Television Console + Smudged Glass TV Screen + Real SpotLight Spill
  const { tvScreenMat, tvCv, tvTex, tvSpot, tvFill, tvLedMat } = addSculptedTVSet(root, 2.0, 2.65);

  let lastTvMode = "";
  const paintTv = (mode: "comedy" | "off" | "thriller", pulse = 0) => {
    const key = `${mode}_${Math.round(pulse * 4)}`;
    if (key === lastTvMode) return;
    lastTvMode = key;
    const g = tvCv.getContext("2d")!;
    if (mode === "off") {
      g.fillStyle = "#161a24";
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = "#222836";
      g.fillRect(16, 16, 480, 288);
    } else if (mode === "thriller") {
      const bg = g.createLinearGradient(0, 0, 512, 320);
      bg.addColorStop(0, "#1d263a");
      bg.addColorStop(1, "#4a1c28");
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = "#8c3040";
      g.fillRect(195, 52, 122, 224);
      g.fillStyle = "#ffd6a0";
      g.font = "bold 30px Georgia, serif";
      g.textAlign = "center";
      g.fillText("MIDNIGHT DOOR", 256, 42);
    } else {
      const bg = g.createLinearGradient(0, 0, 512, 320);
      bg.addColorStop(0, "#f5d796");
      bg.addColorStop(1, "#e2a458");
      g.fillStyle = bg;
      g.fillRect(0, 0, 512, 320);
      g.fillStyle = "#c97432";
      g.fillRect(108, 178, 296, 84);
      g.fillStyle = "#3f5b78";
      g.beginPath();
      g.arc(198, 134 - pulse * 5, 34, 0, Math.PI * 2);
      g.arc(314, 134 + pulse * 4, 34, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#352620";
      g.font = "bold 28px Arial, sans-serif";
      g.textAlign = "center";
      g.fillText("FRIDAY NIGHT COMEDY", 256, 46);
    }
    tvTex.needsUpdate = true;
  };
  paintTv("comedy", 0);

  // 5. Left Apartment Entryway, Sculpted Solo Dining Chair/Table & Kitchenette
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-5.6, 0, 1.8);
  const doorMat = pbrLacquer("#5c4434", { clearcoat: 0.45, roughness: 0.56 });
  pbrBox(doorPivot, 0.08, 2.24, 1.05, doorMat, 0, 1.12, -0.525, { radius: 0.015 });
  pbrBox(doorPivot, 0.14, 0.08, 0.12, pbrBrass(), 0, 1.05, -0.92, { radius: 0.015 });
  root.add(doorPivot);
  pbrBox(root, 0.16, 2.32, 0.12, trimMat, -5.6, 1.16, 1.88);
  pbrBox(root, 0.16, 2.32, 0.12, trimMat, -5.6, 1.16, 0.68);

  // Fridge + Counter + Sculpted Solo Dining Set (`[-2.8, 0, -0.4]`)
  pbrBox(root, 0.92, 2.15, 0.90, pbrLacquer("#cfd8e2", { clearcoat: 0.85, roughness: 0.28 }), -5.05, 1.075, -3.55, { radius: 0.035 });
  pbrBox(root, 1.85, 0.92, 0.78, oak, -3.45, 0.46, -3.72);
  pbrBox(root, 1.92, 0.08, 0.84, pbrLacquer("#e2dcd0", { clearcoat: 0.65, roughness: 0.34 }), -3.45, 0.94, -3.72);
  addSculptedDiningSet(root, -2.8, -0.4);

  // Books, desk clutter, crooked paintings, curtains & floor scuffs
  addBookProp(kb, km, [1.0, 0.65, 2.62], { open: true, yaw: 0.28, coverHex: "#466894" });
  addDeskClutter(kb, km, [2.95, 0.65, 2.62]);
  addBookProp(kb, km, [5.1, 1.30, -4.82], { yaw: 0.15, coverHex: "#a84c3c" });
  addBookProp(kb, km, [5.6, 1.90, -4.82], { yaw: -0.12, coverHex: "#466e8e" });
  kb.build(root, true);
  addImperfectApartmentClutter(root);

  // Real shadow-casting SpotLight shining through back frosted window (`part_04` "A passing car")!
  const windowSpot = addPbrSpotLight(root, "#ffe7a8", 0.0, 12.0, -3.2, 2.55, -6.8, -3.2, 0.6, -2.5, {
    angle: 0.58,
    penumbra: 0.75,
    castShadow: true,
  });
  const ambientRoomFill = addPbrPointLight(root, "#b8c8e8", 0.60, 11.0, -1.8, 3.2, -0.5);

  return {
    id: "w1_bedroom",
    root,
    update: (f, _total, partId) => {
      let blanketZ = -1.70;
      let blanketY = 0.67;
      if (partId === "part_01" && f >= 665 && f <= 835) {
        const u = f < 715 ? Math.min(1, (f - 665) / 38) : f > 790 ? Math.max(0, 1 - (f - 790) / 45) : 1;
        blanketZ = -1.70 - 0.52 * u;
        blanketY = 0.67 + 0.04 * u;
      }
      blanketGroup.position.set(2.0, blanketY, blanketZ);

      if (partId === "part_04") {
        const openT = f < 112 ? 0 : f < 175 ? (f - 112) / 63 : 1;
        doorPivot.rotation.y = -1.18 * (openT * openT * (3 - 2 * openT));
      } else {
        doorPivot.rotation.y = 0;
      }

      if (partId === "part_01") {
        drawClock(f >= 742 ? "12:12" : "11:42", f >= 346 && f < 1140 ? "#4a9ec4" : "#6fe8ff");
      } else if (partId === "part_06") {
        drawClock(f >= 1315 ? "TIMER" : "11:55", f >= 1315 ? "#ffbe68" : "#6fe8ff");
      } else {
        drawClock("11:18", "#6fe8ff");
      }

      const blackout = partId === "part_01" && f >= 346 && f < 1140;
      const roomStillLonelySilent = partId === "part_04" && f < 720;
      const peacefulDarkTv = partId === "part_06" && f >= 1300;
      const thrillerOnTv = partId === "part_03";

      if (blackout) {
        paintTv("off");
        tvScreenMat.emissiveIntensity = 0.0;
        tvLedMat.color.set("#302828");
        tvSpot.intensity = 0.0;
        tvFill.intensity = 0.0;
        lampShadeMat.emissiveIntensity = 0.04;
        lampSpot.intensity = 0.0;
        lampHalo.intensity = 0.05;
        ambientRoomFill.intensity = 0.28;
      } else if (roomStillLonelySilent || peacefulDarkTv) {
        paintTv("off");
        tvScreenMat.emissiveIntensity = 0.0;
        tvLedMat.color.set("#ff4848");
        tvSpot.intensity = 0.0;
        tvFill.intensity = 0.0;
        lampShadeMat.emissiveIntensity = peacefulDarkTv ? 0.16 : 0.62;
        lampSpot.intensity = peacefulDarkTv ? 0.85 : 3.2;
        lampHalo.intensity = peacefulDarkTv ? 0.25 : 0.72;
        ambientRoomFill.intensity = peacefulDarkTv ? 0.42 : 0.60;
      } else {
        paintTv(thrillerOnTv ? "thriller" : "comedy", Math.sin(f * 0.14));
        tvScreenMat.emissiveIntensity = 0.92;
        tvLedMat.color.set("#4eff8c");
        tvSpot.color.set(thrillerOnTv ? "#ff8878" : "#98c8ff");
        tvSpot.intensity = 3.6 + 0.25 * Math.sin(f * 0.18);
        tvFill.color.set(thrillerOnTv ? "#ff8878" : "#98c8ff");
        tvFill.intensity = 1.15;
        lampShadeMat.emissiveIntensity = 0.62;
        lampSpot.intensity = 3.2;
        lampHalo.intensity = 0.72;
        ambientRoomFill.intensity = 0.62;
      }

      if (partId === "part_06" && f >= 1340) {
        const spFade = f < 1410 ? (f - 1340) / 70 : f < 1680 ? 1 - (f - 1410) / 360 : 0.05;
        speakerRingMat.emissiveIntensity = Math.max(0.04, spFade * 1.15);
        speakerLight.intensity = Math.max(0, spFade * 0.85);
      } else {
        speakerRingMat.emissiveIntensity = 0;
        speakerLight.intensity = 0;
      }

      // Passing car headlights sweeping a real SpotLight beam through the window frame (`part_04 f=465..540`)
      if (partId === "part_04" && f >= 465 && f <= 540) {
        const u = (f - 465) / 75;
        const s = Math.sin(u * Math.PI);
        windowSpot.position.set(-6.2 + u * 6.0, 2.55, -6.8);
        windowSpot.target.position.set(-1.5 - u * 3.4, 0.65, -2.2);
        windowSpot.intensity = s * 8.5;
        windowSpot.castShadow = true;
      } else {
        windowSpot.intensity = 0;
        windowSpot.castShadow = false;
      }
    },
  };
}
