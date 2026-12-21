/**
 * World 3 (`w3_lab`): Enclosed Psychology Sleep Research Gallery & Clinical Physiology Lab.
 * Hosts all 4 styled real-scientist framed exhibits (Zoccola, Harvey, Derrick/Gabriel/Hugenberg,
 * Northwestern/Zee) along a sunlit walnut gallery wall, plus the Northwestern sleep-light bed bay
 * with live animated Heart Rate & Insulin Sensitivity telemetry (`part_02`, `part_03`, `part_04`, `part_05`).
 */
import * as THREE from "three";
import { beveledPlanksHD, addBookProp, addDeskClutter, KitBatch, createKitMats } from "../../../shared/kit";
import { addPbrPointLight, addPbrSpotLight, deformClothMound, pbrBox, pbrBrass, pbrChrome, pbrEmissiveSign, pbrFabric, pbrGlass, pbrLacquer, pbrStd, tagRenderLayer } from "../../pbr_base/pbr_kit";
import { addResearchExhibit } from "../shared/exhibits";
import type { WorldHandle } from "../../pbr_base/types";

export function buildLabWorld(): WorldHandle {
  const root = new THREE.Group();
  const km = createKitMats((m) => m);
  const kb = new KitBatch();

  // 1. Enclosed Gallery & Sleep Lab Hall (`x: -10..+10`, `z: -6.2..+5.5`, ceiling `y=4.8`)
  const floorTex = beveledPlanksHD("st_lab_floor", { baseHex: "#8d7964", seamHex: "#5d4b3a", repeat: [6, 4] });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(21, 13),
    pbrLacquer("#9b8875", { clearcoat: 0.42, roughness: 0.50, map: floorTex, seed: 25 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.renderOrder = -2;
  root.add(floor);

  const wallMat = pbrStd("#738184", { roughness: 0.78 });
  const darkWalnut = pbrLacquer("#4a3324", { clearcoat: 0.65, roughness: 0.40, seed: 26 });
  const slateTrim = pbrStd("#3b475c", { roughness: 0.58 });

  // Perimeter walls & ceiling
  pbrBox(root, 21.0, 5.0, 0.35, wallMat, 0, 2.5, -5.8);
  pbrBox(root, 0.35, 5.0, 12.6, wallMat, -10.2, 2.5, 0.0);
  pbrBox(root, 0.35, 5.0, 12.6, wallMat, 10.2, 2.5, 0.0);
  pbrBox(root, 21.0, 5.0, 0.35, wallMat, 0, 2.5, 5.6);
  pbrBox(root, 21.0, 0.25, 12.6, pbrStd("#c8c4ba", { roughness: 0.85 }), 0, 4.95, 0.0, { cast: false });

  // Lower walnut gallery wainscoting (`z = -5.58`)
  pbrBox(root, 20.0, 1.15, 0.12, darkWalnut, 0, 0.575, -5.58, { cast: false });
  pbrBox(root, 20.0, 0.08, 0.16, pbrBrass(), 0, 1.17, -5.56, { cast: false });

  // 2. Curved / Staggered Gallery Bays for the 4 Styled Real-Researcher Exhibits
  // Spaced cleanly along X so camera glides smoothly from study to study (`y = 2.02` eye/frame center)
  addResearchExhibit(root, "zoccola", [-6.2, 2.04, -5.25], { yaw: 0.12, width: 1.82, height: 2.26 });
  addResearchExhibit(root, "harvey", [-2.2, 2.04, -5.38], { yaw: 0.04, width: 1.82, height: 2.26 });
  addResearchExhibit(root, "surrogacy", [1.9, 2.04, -5.38], { yaw: -0.04, width: 1.88, height: 2.30 });
  addResearchExhibit(root, "northwestern", [6.0, 2.04, -5.18], { yaw: -0.14, width: 1.82, height: 2.26 });

  // Gallery brass spotlights above each researcher exhibit (calibrated below 0.84 Bloom)
  for (const lx of [-6.2, -2.2, 1.9, 6.0]) {
    pbrBox(root, 0.22, 0.12, 0.32, pbrBrass(), lx, 3.68, -4.65, { rx: 0.45 });
    addPbrPointLight(root, "#ffebc6", 0.52, 5.5, lx, 3.35, -4.2);
  }

  // Lab Study Observation Table (`x = -2.8, z = -1.6`) with notebooks + desk props
  pbrBox(root, 1.95, 0.08, 0.95, darkWalnut, -2.8, 0.84, -1.6);
  for (const [lx, lz] of [[-3.68, -2.0], [-1.92, -2.0], [-3.68, -1.2], [-1.92, -1.2]] as const) {
    pbrBox(root, 0.07, 0.80, 0.07, pbrChrome(), lx, 0.40, lz);
  }
  addBookProp(kb, km, [-3.35, 0.88, -1.55], { open: true, yaw: 0.15, coverHex: "#2e5c78" });
  addDeskClutter(kb, km, [-2.25, 0.88, -1.65]);
  kb.build(root, true);

  // 3. Northwestern Clinical Sleep-Light Observation Bed Bay (`x = 5.4..8.8, z = -1.8..+1.8`)
  // Low open-bay backdrop rail behind bed (`x = 8.4`) so camera has 100% clear view of volunteer & monitor!
  pbrBox(root, 0.14, 2.2, 3.8, slateTrim, 8.4, 1.1, 0.2);
  // Clinical test bed with sculpted Gaussian-mounded cloth blanket, tagged "behind"/"front"
  pbrBox(root, 1.85, 0.32, 2.45, pbrChrome("#b6c0ce", 0.32), 6.2, 0.26, 0.0, { radius: 0.03 });
  const labMatt = pbrBox(root, 1.72, 0.24, 2.32, pbrFabric("#ece9e0", { roughness: 0.86, sheen: 0.72, seed: 27 }), 6.2, 0.44, 0.0, { radius: 0.04 });
  const labPillow = pbrBox(root, 0.72, 0.14, 0.42, pbrFabric("#f7f4ec", { roughness: 0.80, sheen: 0.85, seed: 29 }), 6.2, 0.62, -0.82, { rx: 0.12, radius: 0.035 });
  tagRenderLayer(labMatt, "behind");
  tagRenderLayer(labPillow, "behind");

  const labBlanketGeo = deformClothMound(
    new THREE.BoxGeometry(1.74, 0.08, 1.55, 22, 3, 18),
    [{ x: -0.22, z: -0.28, peak: 0.16, sigma: 0.35 }],
  );
  const labBlanket = new THREE.Mesh(
    labBlanketGeo,
    pbrFabric("#7392b4", { roughness: 0.86, sheen: 0.88, seed: 28 }),
  );
  labBlanket.position.set(6.2, 0.56, 0.35);
  labBlanket.castShadow = labBlanket.receiveShadow = true;
  tagRenderLayer(labBlanket, "front");
  root.add(labBlanket);

  // Overhead lab room light fixture (`dim vs moderate room light`) + shadow-casting SpotLight!
  pbrBox(root, 1.65, 0.10, 0.55, pbrChrome(), 6.2, 3.82, 0.0);
  const labCeilingPanelMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    emissive: new THREE.Color("#fff5d8"),
    emissiveIntensity: 0.2,
    roughness: 0.3,
  });
  pbrBox(root, 1.48, 0.04, 0.42, labCeilingPanelMat, 6.2, 3.75, 0.0, { cast: false });
  const testBedLight = addPbrSpotLight(root, "#fff4dc", 0.55, 8.5, 6.2, 3.65, 0.1, 6.2, 0.4, 0.0, {
    angle: 0.88,
    penumbra: 0.75,
    castShadow: true,
  });

  // Live Animated Heart Rate + Insulin Monitor (`x = 4.65, y = 1.45, z = -1.2`) + glass cover
  pbrBox(root, 0.96, 0.72, 0.10, pbrLacquer("#2c3442", { roughness: 0.36 }), 4.65, 1.48, -1.25, { ry: 0.35, radius: 0.025 });
  pbrBox(root, 0.10, 1.25, 0.10, pbrChrome(), 4.65, 0.62, -1.25);
  pbrBox(root, 0.88, 0.64, 0.015, pbrGlass("#d8f0ec", { transmission: 0.85, roughness: 0.14, seed: 30, opacity: 0.22 }), 4.67, 1.48, -1.18, { ry: 0.35, cast: false });
  const monCv = document.createElement("canvas");
  monCv.width = 512;
  monCv.height = 384;
  const monTex = new THREE.CanvasTexture(monCv);
  monTex.colorSpace = THREE.SRGBColorSpace;
  const monScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.86, 0.62),
    pbrEmissiveSign(monTex, "#aef0d0", 0.85),
  );
  monScreen.position.set(4.67, 1.48, -1.19);
  monScreen.rotation.y = 0.35;
  root.add(monScreen);

  const paintMonitor = (f: number, modLight: boolean) => {
    const g = monCv.getContext("2d")!;
    g.fillStyle = "#16202a";
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = modLight ? "#ff8868" : "#56d89e";
    g.lineWidth = 4;
    g.beginPath();
    const freq = modLight ? 0.24 : 0.14;
    for (let x = 20; x < 492; x += 6) {
      const ph = ((x * 0.08 + f * freq) % 6.28);
      const spike = Math.exp(-Math.pow(ph - 3.1, 2) * 18) * (modLight ? 68 : 42);
      const y = 175 - spike + Math.sin(x * 0.12) * 6;
      if (x === 20) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();

    g.fillStyle = modLight ? "#ffb68a" : "#8cf2be";
    g.font = "bold 36px monospace";
    g.fillText(modLight ? "LIGHT: MODERATE  |  HR 78 BPM" : "LIGHT: VERY DIM  |  HR 58 BPM", 28, 56);
    g.fillStyle = modLight ? "#ff7a68" : "#80d8ff";
    g.font = "bold 28px Arial, sans-serif";
    g.fillText(modLight ? "INSULIN SENSITIVITY: REDUCED ▼" : "SLEEP METABOLISM: STEADY", 28, 336);
    monTex.needsUpdate = true;
  };
  paintMonitor(0, false);

  addPbrPointLight(root, "#fff0d6", 1.25, 13.0, -2.6, 3.8, -0.5);

  return {
    id: "w3_lab",
    root,
    update: (f, _total, partId) => {
      // Moderate light test switches bright at `part_05 f=820` ("moderate room lighting instead of very dim")
      const modLight = partId === "part_05" && f >= 815;
      labCeilingPanelMat.emissiveIntensity = modLight ? 1.35 : 0.18;
      testBedLight.intensity = modLight ? 2.85 : 0.35;
      paintMonitor(f, modLight);
    },
  };
}
