/**
 * Sculpted Hero Props, Cloth Wrinkles, Glassware & Lived-In Imperfections (`src/longform/sleep_tv/shared/hero_props.ts`).
 * Replaces plain boxy slabs on key storytelling items (bed, pillows, wrinkled duvet, TV, lamp, dining chair,
 * apartment clutter, and vehicles) while reusing `pbrFabric`, `pbrLacquer`, `pbrGlass`, and `addPbrSpotLight`.
 */
import * as THREE from "three";
import {
  addLightCone, addPbrPointLight, addPbrSpotLight, deformClothMound, pbrBox, pbrBrass, pbrChrome,
  pbrFabric, pbrGlass, pbrLacquer, pbrStd, tagRenderLayer,
} from "../../pbr_base/pbr_kit";

function makeSculptedPillow(w: number, h: number, d: number, dented: boolean): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 14, 4, 10);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const nx = x / (w * 0.5);
    const nz = z / (d * 0.5);
    const r2 = nx * nx + nz * nz;
    // Pinched sewn corners + plump crown + natural head indent if slept on
    const edgePinch = Math.max(0.18, 1.0 - 0.65 * Math.min(1.0, r2 * 0.72));
    y *= edgePinch;
    if (dented && y > 0) {
      const dent = Math.exp(-r2 * 2.2) * 0.042;
      y -= dent;
    } else if (!dented && y > 0) {
      y += Math.exp(-r2 * 1.6) * 0.018;
    }
    x *= 1.0 - 0.06 * (nz * nz);
    z *= 1.0 - 0.06 * (nx * nx);
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

function makeWrinkledBlanket(w: number, h: number, d: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 26, 3, 20);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    let y = pos.getY(i);
    const z = pos.getZ(i);
    const u = x / (w * 0.5); // -1..1
    const v = z / (d * 0.5); // -1..1
    // Diagonal fabric folds, sleeping-person body mound on left (`u < 0`), and gentle edge drape
    const folds =
      Math.sin(u * 4.8 + v * 3.1) * 0.022 +
      Math.cos(u * 8.2 - v * 5.6) * 0.011 +
      Math.sin(v * 7.0) * 0.008;
    const bodyMound = Math.exp(-((u + 0.34) * (u + 0.34) * 3.8 + v * v * 1.4)) * 0.068;
    const edgeDrape = (Math.abs(u) > 0.88 || v > 0.88) ? -0.055 * Math.pow(Math.max(Math.abs(u) - 0.88, v - 0.88, 0) / 0.12, 1.6) : 0;
    const cuffRoll = v < -0.82 && y > 0 ? Math.sin(((v + 0.82) / -0.18) * Math.PI) * 0.032 : 0;
    if (y > 0) y += folds + bodyMound + cuffRoll;
    y += edgeDrape;
    pos.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals();
  return g;
}

export function addSculptedBed(
  parent: THREE.Object3D,
  x: number,
  z: number,
): { blanketGroup: THREE.Group } {
  const bg = new THREE.Group();
  bg.position.set(x, 0, z);

  const oak = pbrLacquer("#6a452e", { clearcoat: 0.72, roughness: 0.38, seed: 11 });
  const oakDark = pbrLacquer("#533420", { clearcoat: 0.65, roughness: 0.42, seed: 12 });
  const mattressMat = pbrFabric("#ded8cc", { roughness: 0.86, sheen: 0.65, seed: 13 });
  const sheetMat = pbrFabric("#8fa3bc", { roughness: 0.84, sheen: 0.82, sheenColor: "#dce8f6", seed: 14 });
  const pillowMat = pbrFabric("#f2ede3", { roughness: 0.78, sheen: 0.90, seed: 15 });
  const blanketMat = pbrFabric("#466284", { roughness: 0.86, sheen: 0.92, sheenColor: "#9cc0ea", seed: 16 });

  // Headboard corner posts, top molded cap rail, and recessed vertical slats
  pbrBox(bg, 0.14, 1.48, 0.14, oakDark, -1.16, 0.74, -1.36, { radius: 0.025 });
  pbrBox(bg, 0.14, 1.48, 0.14, oakDark, 1.16, 0.74, -1.36, { radius: 0.025 });
  pbrBox(bg, 2.52, 0.11, 0.18, oakDark, 0, 1.44, -1.36, { radius: 0.03 });
  pbrBox(bg, 2.26, 0.72, 0.08, oak, 0, 0.96, -1.36, { radius: 0.02 });
  for (let sx = -0.90; sx <= 0.91; sx += 0.30) {
    pbrBox(bg, 0.18, 0.62, 0.11, oakDark, sx, 0.98, -1.34, { radius: 0.015 });
  }
  // Bed base rails + 4 short chamfered legs
  for (const [lx, lz] of [[-1.12, 1.30], [1.12, 1.30], [-1.12, -1.30], [1.12, -1.30]] as const) {
    pbrBox(bg, 0.11, 0.16, 0.11, oakDark, lx, 0.08, lz, { radius: 0.02 });
  }
  pbrBox(bg, 2.38, 0.28, 2.74, oak, 0, 0.27, 0, { radius: 0.03 });
  // Two-layer piped mattress + fitted sheet (tagged "behind" so seated actor card renders cleanly over mattress)
  const mattress = pbrBox(bg, 2.26, 0.24, 2.60, mattressMat, 0, 0.48, 0.02, { radius: 0.045, segments: 3 });
  const sheet = pbrBox(bg, 2.29, 0.07, 2.44, sheetMat, 0, 0.61, 0.06, { radius: 0.025 });
  tagRenderLayer(mattress, "behind");
  tagRenderLayer(sheet, "behind");

  // Sculpted Left Pillow (slightly dented) & Right Empty Pillow (plump & crooked slightly)
  const pL = new THREE.Mesh(makeSculptedPillow(0.76, 0.19, 0.48, true), pillowMat);
  pL.position.set(-0.56, 0.71, -0.88);
  pL.rotation.set(0.14, 0.04, 0);
  pL.castShadow = pL.receiveShadow = true;

  const pR = new THREE.Mesh(makeSculptedPillow(0.76, 0.20, 0.48, false), pillowMat);
  pR.position.set(0.58, 0.72, -0.88);
  pR.rotation.set(0.14, -0.05, 0);
  pR.castShadow = pR.receiveShadow = true;
  tagRenderLayer(pL, "behind");
  tagRenderLayer(pR, "behind");
  bg.add(pL, pR);

  // Sculpted Wrinkled Blanket Group with Gaussian hip mound (`0.16 * exp(-d²/(2·0.35²))`), tagged "front"
  const blanketGroup = new THREE.Group();
  blanketGroup.position.set(x, 0.67, z + 0.50);
  const blanketGeo = deformClothMound(
    makeWrinkledBlanket(2.36, 0.10, 1.76),
    [{ x: -0.54, z: -0.15, peak: 0.16, sigma: 0.35 }],
  );
  const blanketMesh = new THREE.Mesh(blanketGeo, blanketMat);
  blanketMesh.castShadow = true;
  blanketMesh.receiveShadow = true;
  tagRenderLayer(blanketMesh, "front");
  blanketGroup.add(blanketMesh);

  parent.add(bg, blanketGroup);
  return { blanketGroup };
}

export function addSculptedLamp(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
): { shadeMat: THREE.MeshStandardMaterial; lampSpot: THREE.SpotLight; lampHalo: THREE.PointLight } {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  // Turned lathe ceramic lamp body + brass neck
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.10, 0.0),
    new THREE.Vector2(0.12, 0.05),
    new THREE.Vector2(0.09, 0.16),
    new THREE.Vector2(0.045, 0.25),
    new THREE.Vector2(0.032, 0.31),
  ];
  const baseMesh = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 20),
    pbrLacquer("#c29b58", { clearcoat: 0.85, roughness: 0.28, seed: 31 }),
  );
  baseMesh.castShadow = baseMesh.receiveShadow = true;
  g.add(baseMesh);

  const shadeMat = new THREE.MeshStandardMaterial({
    color: "#f2dec0",
    emissive: new THREE.Color("#ffc978"),
    emissiveIntensity: 0.68,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.23, 0.27, 22, 1, true), shadeMat);
  shade.position.y = 0.42;
  shade.castShadow = false;
  g.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 10),
    new THREE.MeshBasicMaterial({ color: "#fff0b8" }),
  );
  bulb.position.y = 0.36;
  g.add(bulb);
  parent.add(g);

  // Real downward shadow-casting SpotLight + soft bounce fill
  const lampSpot = addPbrSpotLight(parent, "#ffd08a", 3.4, 7.5, x, y + 0.38, z, x - 0.6, 0.4, z + 0.5, {
    angle: 0.92,
    penumbra: 0.75,
    castShadow: true,
  });
  const lampHalo = addPbrPointLight(parent, "#ffcb82", 0.75, 4.2, x, y + 0.56, z);
  return { shadeMat, lampSpot, lampHalo };
}

export function addSculptedTVSet(
  parent: THREE.Object3D,
  x: number,
  z: number,
): {
  tvScreenMat: THREE.MeshStandardMaterial;
  tvCv: HTMLCanvasElement;
  tvTex: THREE.CanvasTexture;
  tvSpot: THREE.SpotLight;
  tvFill: THREE.PointLight;
  tvLedMat: THREE.MeshBasicMaterial;
} {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const walnut = pbrLacquer("#5a3b28", { clearcoat: 0.76, roughness: 0.36, seed: 21 });
  const brass = pbrBrass();
  const chrome = pbrChrome("#98a2b4", 0.26);
  const tvBezelMat = pbrLacquer("#1c222e", { clearcoat: 0.88, roughness: 0.24, seed: 22 });

  // Console body + 3 beveled drawer fronts + brass pulls + short splayed legs
  pbrBox(g, 2.92, 0.48, 0.60, walnut, 0, 0.36, 0, { radius: 0.028 });
  pbrBox(g, 3.00, 0.06, 0.66, walnut, 0, 0.62, 0, { radius: 0.022 });
  for (const dx of [-0.92, 0, 0.92]) {
    pbrBox(g, 0.84, 0.36, 0.04, walnut, dx, 0.36, -0.31, { radius: 0.012 });
    pbrBox(g, 0.16, 0.03, 0.04, brass, dx, 0.38, -0.34, { radius: 0.008 });
  }
  for (const [lx, lz] of [[-1.32, -0.22], [1.32, -0.22], [-1.32, 0.22], [1.32, 0.22]] as const) {
    pbrBox(g, 0.08, 0.14, 0.08, walnut, lx, 0.07, lz, { radius: 0.015 });
  }

  // Sleek TV stand feet + lacquered thin housing
  pbrBox(g, 0.08, 0.22, 0.34, chrome, -0.68, 0.74, -0.02, { ry: 0.16, radius: 0.01 });
  pbrBox(g, 0.08, 0.22, 0.34, chrome, 0.68, 0.74, -0.02, { ry: -0.16, radius: 0.01 });
  pbrBox(g, 2.42, 1.40, 0.09, tvBezelMat, 0, 1.46, -0.05, { radius: 0.028 });

  const tvCv = document.createElement("canvas");
  tvCv.width = 512;
  tvCv.height = 320;
  const tvTex = new THREE.CanvasTexture(tvCv);
  tvTex.colorSpace = THREE.SRGBColorSpace;
  const tvScreenMat = new THREE.MeshStandardMaterial({
    map: tvTex,
    emissiveMap: tvTex,
    emissive: new THREE.Color("#dceeff"),
    emissiveIntensity: 0.92,
    roughness: 0.22,
  });
  const tvFace = new THREE.Mesh(new THREE.PlaneGeometry(2.26, 1.26), tvScreenMat);
  tvFace.position.set(0, 1.46, -0.102);
  tvFace.rotation.y = Math.PI;
  g.add(tvFace);

  // Protective smudged outer TV glass layer (fingerprints & specular sheen!)
  const tvGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(2.28, 1.28),
    pbrGlass("#e8f2ff", { transmission: 0.85, roughness: 0.14, seed: 44, opacity: 0.22 }),
  );
  tvGlass.position.set(0, 1.46, -0.106);
  tvGlass.rotation.y = Math.PI;
  g.add(tvGlass);

  // Standby LED + crooked TV remote + coaster on console top
  const tvLedMat = new THREE.MeshBasicMaterial({ color: "#4eff8c" });
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.02, 0.02), tvLedMat);
  led.position.set(1.06, 0.80, -0.10);
  g.add(led);
  pbrBox(g, 0.08, 0.025, 0.22, tvBezelMat, -0.95, 0.665, -0.16, { ry: 0.28, radius: 0.008 });
  pbrBox(g, 0.12, 0.015, 0.12, pbrStd("#b88e58", { roughness: 0.7 }), -0.70, 0.66, -0.18, { ry: -0.2, radius: 0.005 });

  // Dangling black power cord curving cleanly behind console to baseboard outlet
  const cordCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.35, 1.05, 0.02),
    new THREE.Vector3(0.48, 0.55, 0.22),
    new THREE.Vector3(0.28, 0.16, 0.34),
    new THREE.Vector3(0.32, 0.22, 0.42),
  ]);
  const cord = new THREE.Mesh(new THREE.TubeGeometry(cordCurve, 14, 0.012, 6, false), pbrStd("#1d2028", { roughness: 0.6 }));
  g.add(cord);

  parent.add(g);

  const tvSpot = addPbrSpotLight(parent, "#98c8ff", 3.6, 8.8, x, 1.50, z - 0.18, x - 0.3, 0.85, z - 4.4, {
    angle: 0.82,
    penumbra: 0.72,
    castShadow: true,
  });
  const tvFill = addPbrPointLight(parent, "#98c8ff", 1.15, 7.2, x, 1.55, z - 0.8);
  return { tvScreenMat, tvCv, tvTex, tvSpot, tvFill, tvLedMat };
}

export function addSculptedDiningSet(parent: THREE.Object3D, x: number, z: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const oak = pbrLacquer("#785036", { clearcoat: 0.75, roughness: 0.36, seed: 41 });
  const cushionMat = pbrFabric("#5d6a82", { roughness: 0.84, sheen: 0.86, seed: 42 });
  const glass = pbrGlass("#dcecf8", { transmission: 0.78, roughness: 0.14, seed: 43, opacity: 0.88 });
  const ceramic = pbrLacquer("#f3efe6", { clearcoat: 0.90, roughness: 0.18, seed: 44 });
  const steel = pbrChrome("#cfd6e0", 0.22);

  // Tabletop + tapered legs
  pbrBox(g, 1.36, 0.07, 0.98, oak, 0, 0.74, 0, { radius: 0.025 });
  for (const [lx, lz] of [[-0.56, -0.38], [0.56, -0.38], [-0.56, 0.38], [0.56, 0.38]] as const) {
    pbrBox(g, 0.065, 0.72, 0.065, oak, lx, 0.36, lz, { radius: 0.015 });
  }

  // Sculpted single dining chair at left side (`x=-0.68`) so hero sits in 3/4 view!
  const ch = new THREE.Group();
  ch.position.set(-0.70, 0, 0);
  ch.rotation.y = Math.PI * 0.5 + 0.14;
  for (const [cx, cz] of [[-0.20, -0.18], [0.20, -0.18], [-0.20, 0.18], [0.20, 0.18]] as const) {
    pbrBox(ch, 0.045, 0.44, 0.045, oak, cx, 0.22, cz, { radius: 0.01 });
  }
  pbrBox(ch, 0.48, 0.05, 0.46, oak, 0, 0.44, 0, { radius: 0.018 });
  pbrBox(ch, 0.44, 0.06, 0.42, cushionMat, 0, 0.49, 0, { radius: 0.024 }); // upholstered seat cushion
  pbrBox(ch, 0.045, 0.48, 0.045, oak, -0.20, 0.68, -0.19, { radius: 0.01 });
  pbrBox(ch, 0.045, 0.48, 0.045, oak, 0.20, 0.68, -0.19, { radius: 0.01 });
  pbrBox(ch, 0.46, 0.16, 0.045, oak, 0, 0.84, -0.19, { radius: 0.016 }); // curved backrest rail
  g.add(ch);

  // Solo place setting: ceramic dinner plate + silverware + smudged water glass + slightly crooked placemat
  pbrBox(g, 0.46, 0.012, 0.34, pbrFabric("#8b4e42", { roughness: 0.9, seed: 45 }), 0, 0.78, -0.02, { ry: -0.04, radius: 0.004 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.025, 20), ceramic);
  plate.position.set(0, 0.80, -0.02);
  plate.castShadow = plate.receiveShadow = true;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.11, 14), glass);
  cup.position.set(0.24, 0.835, 0.08);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.040, 0.10, 14), ceramic);
  mug.position.set(-0.24, 0.83, -0.06);
  g.add(plate, cup, mug);
  pbrBox(g, 0.018, 0.012, 0.18, steel, -0.19, 0.795, -0.02, { ry: 0.06, radius: 0.004 });
  pbrBox(g, 0.018, 0.012, 0.18, steel, 0.19, 0.795, -0.01, { ry: -0.05, radius: 0.004 });

  parent.add(g);
}

export function addImperfectApartmentClutter(parent: THREE.Object3D): void {
  const frameMat = pbrLacquer("#4d3322", { clearcoat: 0.7, roughness: 0.38, seed: 61 });
  const matArtA = pbrStd("#5a748c", { roughness: 0.62 });
  const matArtB = pbrStd("#8c5e4a", { roughness: 0.62 });
  const curtainMat = pbrFabric("#546278", { roughness: 0.90, sheen: 0.82, seed: 62 });

  // Slightly CROOKED framed paintings above headboard & by kitchen (`rz: +0.032` & `-0.028`)
  pbrBox(parent, 1.56, 1.02, 0.06, frameMat, 2.0, 2.48, -5.18, { rz: 0.028, radius: 0.016 });
  pbrBox(parent, 1.38, 0.84, 0.03, matArtA, 2.0, 2.48, -5.14, { rz: 0.028, cast: false, radius: 0.005 });

  pbrBox(parent, 0.92, 1.14, 0.06, frameMat, -1.0, 2.38, -5.18, { rz: -0.034, radius: 0.016 });
  pbrBox(parent, 0.76, 0.96, 0.03, matArtB, -1.0, 2.38, -5.14, { rz: -0.034, cast: false, radius: 0.005 });

  // Fabric curtains framing back window (`x = -4.25` & `-2.15`) + brass curtain rod
  pbrBox(parent, 2.65, 0.04, 0.04, pbrBrass(), -3.2, 2.94, -5.12, { radius: 0.01 });
  for (const cx of [-4.22, -2.18]) {
    pbrBox(parent, 0.36, 1.88, 0.10, curtainMat, cx, 1.98, -5.08, { rz: cx < -3 ? 0.02 : -0.02, radius: 0.03 });
  }

  // Tall bedroom bookcase + books + floor scuff marks + wall electrical outlet
  pbrBox(parent, 1.46, 2.42, 0.46, frameMat, 5.4, 1.21, -4.86, { radius: 0.022 });
  for (const sy of [0.65, 1.25, 1.85]) {
    pbrBox(parent, 1.34, 0.04, 0.40, frameMat, 5.4, sy, -4.84, { radius: 0.008 });
  }
  pbrBox(parent, 0.12, 0.18, 0.02, pbrStd("#d8d4c8", { roughness: 0.4 }), 2.32, 0.34, 5.01, { cast: false, radius: 0.006 });

  // Subtle floor scuff decals near bed & dining chair
  const scuffMat = pbrStd("#3f2e22", { roughness: 0.95 });
  pbrBox(parent, 0.28, 0.006, 0.14, scuffMat, -2.6, 0.005, -1.05, { ry: 0.45, cast: false, sharp: true });
  pbrBox(parent, 0.34, 0.006, 0.10, scuffMat, 0.2, 0.005, -0.55, { ry: -0.32, cast: false, sharp: true });
}

export function addDetailedCar(parent: THREE.Object3D, col: string, dirX = 1): THREE.Group {
  const g = new THREE.Group();
  const paint = pbrLacquer(col, { clearcoat: 0.92, roughness: 0.22, seed: 81 });
  const glass = pbrGlass("#d6e8f8", { transmission: 0.55, roughness: 0.12, seed: 82 });
  const tireMat = pbrStd("#22252d", { roughness: 0.78 });
  const rimMat = pbrChrome("#d0d8e4", 0.22);

  // Lower curved chassis + chamfered upper cabin + sloped hood/windshield
  pbrBox(g, 2.65, 0.54, 1.24, paint, 0, 0.44, 0, { radius: 0.08, segments: 3 });
  pbrBox(g, 1.38, 0.44, 1.10, paint, -0.15 * dirX, 0.88, 0, { radius: 0.09, segments: 3 });
  pbrBox(g, 0.08, 0.38, 1.02, glass, 0.48 * dirX, 0.86, 0, { rz: -0.28 * dirX, radius: 0.01 });

  for (const wx of [-0.82, 0.82]) {
    for (const wz of [-0.58, 0.58]) {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.15, 16), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.24, wz);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.16, 12), rimMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(wx, 0.24, wz);
      g.add(tire, hub);
    }
  }

  // Glowing front headlights + volumetric light cones
  const hlMat = new THREE.MeshBasicMaterial({ color: "#fff2c2" });
  const tlMat = new THREE.MeshBasicMaterial({ color: "#ff3c38" });
  for (const lz of [-0.40, 0.40]) {
    pbrBox(g, 0.06, 0.12, 0.20, hlMat, 1.32 * dirX, 0.48, lz, { radius: 0.02, cast: false });
    pbrBox(g, 0.06, 0.12, 0.20, tlMat, -1.32 * dirX, 0.50, lz, { radius: 0.02, cast: false });
    const cone = addLightCone(g, "#fff0ba", 0.07, 0.72, 3.8, 0.14);
    cone.position.set(1.34 * dirX, 0.46, lz);
    cone.rotation.z = dirX > 0 ? Math.PI / 2 : -Math.PI / 2;
  }

  parent.add(g);
  return g;
}
