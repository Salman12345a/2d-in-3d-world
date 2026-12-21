/**
 * Unified Wrongside Town 3D World & Animated Transit Bus (`src/channels/blocky/stories/wrongside_bus/wrongsideWorld.ts`).
 * Coordinate System (Y-up):
 *   - Road center x = 0, running -Z -> +Z (z in [-50..+160]), asphalt y = 0.
 *   - Sidewalks & curbs at x = ±4.2 (curb top y = 0.16), bus lane centered at x = +1.7.
 *   - Bus Stop 1: z = 10 | Bus Stop 2: z = 54 | Final Chase / Both-Doors Reveal: z = 80..112.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeCanvasTex, pbrBox, pbrChrome, pbrCyl, pbrStd } from "../../../../longform/pbr_base/pbr_kit";
import {
  addBlockyBuilding,
  addChainLinkFence,
  addInstancedTrees,
  addStreetCorridor,
  addSuburbanHouse,
  addTerrainBerms,
  addWoodenFence,
  makeCorrugatedMetalTex,
  makeSignTex,
  makeTerrainGrassTex,
  makeWeatheredConcreteTex,
  pbrWoodPlanks,
} from "../../index";

export type BusHandle = {
  root: THREE.Group;
  leftDoor: THREE.Group;
  rightDoor: THREE.Group;
  wheels: THREE.Group[];
  setState: (opts: {
    z: number;
    x?: number;
    wheelSpin?: number;
    leftDoorOpen?: number; // 0..1
    rightDoorOpen?: number; // 0..1
    brakeLights?: boolean;
    pitch?: number;
  }) => void;
};

function makeWarningSignTex(): THREE.Texture {
  return makeCanvasTex(512, 160, (g, w, h) => {
    g.fillStyle = "#f7f3e4";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#b82525";
    g.lineWidth = 10;
    g.strokeRect(8, 8, w - 16, h - 16);

    g.fillStyle = "#b82525";
    g.fillRect(14, 14, w - 28, 36);
    g.fillStyle = "#ffffff";
    g.font = "900 24px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("NOTICE", w * 0.5, 33);

    g.fillStyle = "#181a1f";
    g.font = "900 38px 'Arial Black', sans-serif";
    g.fillText("TELL THE TRUTH", w * 0.5, 86);
    g.fillText("TO GET OFF", w * 0.5, 128);
  });
}

function makeBusStopSignTex(label = "BUS STOP"): THREE.Texture {
  return makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#1b4b8a";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#ffffff";
    g.lineWidth = 12;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#ffd93b";
    g.font = "900 42px 'Arial Black', sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("WRONGSIDE", w * 0.5, 82);
    g.fillStyle = "#ffffff";
    g.font = "900 44px 'Arial Black', sans-serif";
    g.fillText(label, w * 0.5, 162);
  });
}

function buildBusStopShelter(parent: THREE.Object3D, x: number, z: number, label: string): void {
  const g = new THREE.Group();
  g.position.set(x, 0.16, z);

  const metal = pbrChrome("#3b414a", 0.42);
  const timber = pbrWoodPlanks("shelterTimber", "#52321b", [1, 1]);
  const corrug = pbrStd("#ffffff", { map: makeCorrugatedMetalTex("#596869", [2, 1]), roughness: 0.65, metalness: 0.35 });
  const wood = pbrWoodPlanks("bench", "#9e6a3c", [1, 1]);

  // Timber & corrugated metal shelter (matching Broken-Bridge-World-One-Take.mp4 workshop shed craft!)
  pbrBox(g, 0.14, 2.7, 0.14, timber, 1.1, 1.35, -1.55);
  pbrBox(g, 0.14, 2.7, 0.14, timber, 1.1, 1.35, 1.55);
  pbrBox(g, 0.14, 2.7, 0.14, timber, -0.1, 1.35, -1.55);
  pbrBox(g, 1.75, 0.14, 3.5, timber, 0.48, 2.74, 0);
  pbrBox(g, 0.08, 2.35, 3.0, corrug, 1.12, 1.35, 0);
  pbrBox(g, 1.18, 2.35, 0.08, corrug, 0.50, 1.35, -1.55);

  // Wooden bench
  pbrBox(g, 0.55, 0.10, 2.2, wood, 0.55, 0.52, 0);
  pbrBox(g, 0.08, 0.52, 0.10, metal, 0.55, 0.26, -0.9);
  pbrBox(g, 0.08, 0.52, 0.10, metal, 0.55, 0.26, 0.9);

  // Warm overhead shelter bulb
  const bulbMat = new THREE.MeshStandardMaterial({
    color: "#fff5da",
    emissive: "#ffd98c",
    emissiveIntensity: 1.5,
  });
  pbrBox(g, 0.4, 0.06, 1.4, bulbMat, 0.45, 2.63, 0);
  const light = new THREE.PointLight("#ffd68a", 3.5, 11, 1.4);
  light.position.set(-0.2, 2.4, 0);
  g.add(light);

  // Bus Stop Pole & Sign at rear-outer corner of shelter so pole never blocks curb characters
  pbrCyl(g, 0.05, 0.05, 3.1, metal, 1.15, 1.55, 2.2, { seg: 8 });
  pbrBox(
    g,
    0.08,
    0.82,
    0.82,
    pbrStd("#ffffff", { map: makeBusStopSignTex(label), roughness: 0.4 }),
    1.05,
    2.82,
    2.2,
  );

  parent.add(g);
}

/**
 * Articulated Wrongside Town Transit Bus (11.4m long along Z, 3.1m wide along X).
 * Includes real open window bays, interior seating, "TELL THE TRUTH TO GET OFF" sign,
 * animated folding doors on BOTH sides, rotating wheels, and emissive brake/head lights.
 */
export function buildWrongsideBus(parent: THREE.Object3D): BusHandle {
  const root = new THREE.Group();

  const bodyCol = pbrStd("#ffffff", { map: makeWeatheredConcreteTex("#c78e2c", [2, 1]), roughness: 0.58, metalness: 0.15 });
  const trimCol = pbrStd("#28303b", { roughness: 0.58, metalness: 0.25 });
  const roofCol = pbrStd("#ffffff", { map: makeWeatheredConcreteTex("#aeb4ba", [2, 2]), roughness: 0.62 });
  const interiorWall = pbrStd("#cad2db", { roughness: 0.72 });
  const floorMat = pbrWoodPlanks("busFloor", "#8a6845", [2, 6]);
  const seatMat = pbrStd("#496e52", { roughness: 0.80 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#b8ddf2",
    roughness: 0.1,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const W = 3.1;
  const L = 11.4;
  const floorY = 0.54;
  const roofY = 3.38;

  // Chassis floor & roof slab
  pbrBox(root, W, 0.22, L, floorMat, 0, floorY, 0);
  pbrBox(root, W + 0.08, 0.20, L + 0.12, roofCol, 0, roofY, 0);
  // Dark bumpers
  pbrBox(root, W + 0.14, 0.34, 0.30, trimCol, 0, floorY - 0.02, L * 0.5 + 0.06);
  pbrBox(root, W + 0.14, 0.34, 0.30, trimCol, 0, floorY - 0.02, -L * 0.5 - 0.06);

  // Lower body skirt panels (leaving door bays at z in [2.7..4.3] open on BOTH sides!)
  const skirtH = 1.05;
  const skirtY = floorY + 0.10 + skirtH * 0.5;
  for (const sx of [-W * 0.5 + 0.07, W * 0.5 - 0.07]) {
    pbrBox(root, 0.14, skirtH, 8.3, bodyCol, sx, skirtY, -1.55); // main passenger skirt z=-5.7..+2.6
    pbrBox(root, 0.14, skirtH, 1.35, bodyCol, sx, skirtY, 5.02); // front nose skirt z=+4.35..+5.7
    // Header beam above windows & doors
    pbrBox(root, 0.14, 0.38, L, bodyCol, sx, roofY - 0.28, 0);
    // Black accent stripe
    pbrBox(root, 0.16, 0.14, 8.3, trimCol, sx, floorY + 1.08, -1.55);
  }

  // Front face (+Z) with windshield & marquee
  pbrBox(root, W, 1.15, 0.16, bodyCol, 0, floorY + 0.62, L * 0.5 - 0.08);
  pbrBox(root, W, 0.38, 0.18, trimCol, 0, roofY - 0.28, L * 0.5 - 0.08);
  const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.35, 1.35), glassMat);
  frontGlass.position.set(0, floorY + 1.88, L * 0.5 - 0.06);
  root.add(frontGlass);
  const marqueeMat = new THREE.MeshStandardMaterial({
    map: makeSignTex("LAST BUS", "#181d24", "#ffd24c"),
    emissiveMap: makeSignTex("LAST BUS", "#181d24", "#ffd24c"),
    emissive: new THREE.Color("#ffd24c"),
    emissiveIntensity: 0.75,
  });
  pbrBox(root, 1.85, 0.32, 0.12, marqueeMat, 0, roofY - 0.26, L * 0.5 + 0.02);

  // Rear face (-Z) with BIG clear back window for Mia banging on the glass!
  pbrBox(root, W, 1.10, 0.16, bodyCol, 0, floorY + 0.60, -L * 0.5 + 0.08);
  pbrBox(root, W, 0.42, 0.18, bodyCol, 0, roofY - 0.28, -L * 0.5 + 0.08);
  pbrBox(root, 0.28, 1.24, 0.18, bodyCol, -W * 0.5 + 0.14, floorY + 1.80, -L * 0.5 + 0.08);
  pbrBox(root, 0.28, 1.24, 0.18, bodyCol, W * 0.5 - 0.14, floorY + 1.80, -L * 0.5 + 0.08);
  const backGlass = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.56, 1.32), glassMat);
  backGlass.position.set(0, floorY + 1.82, -L * 0.5 + 0.08);
  root.add(backGlass);

  // Side window mullions (4 large clear bays per side, starting above skirt to prevent corner z-fighting)
  const postZs = [-5.55, -3.55, -1.55, 0.45, 2.55, 4.38, 5.58];
  for (const sx of [-W * 0.5 + 0.07, W * 0.5 - 0.07]) {
    for (const pz of postZs) {
      pbrBox(root, 0.15, 1.32, 0.20, trimCol, sx, floorY + 1.82, pz);
    }
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(8.1, 1.32), glassMat);
    sideGlass.rotation.y = Math.PI * 0.5;
    sideGlass.position.set(sx, floorY + 1.82, -1.5);
    root.add(sideGlass);
  }

  // Interior Cabin: Seats along both sides + Illuminated "TELL THE TRUTH TO GET OFF" Sign + Warm Light
  for (let bz = -4.5; bz <= 1.5; bz += 2.0) {
    for (const side of [-1, 1] as const) {
      pbrBox(root, 0.85, 0.48, 1.25, seatMat, side * 0.96, floorY + 0.34, bz);
      pbrBox(root, 0.18, 0.72, 1.25, seatMat, side * 1.30, floorY + 0.74, bz);
    }
  }
  // Driver dash & illuminated warning sign on back of dark bulkhead facing rear (-Z)
  pbrBox(root, 1.1, 0.72, 0.65, trimCol, -0.8, floorY + 0.46, 4.8);
  pbrBox(root, 2.38, 0.78, 0.06, trimCol, 0, roofY - 0.65, 3.66);
  const warnTex = makeWarningSignTex();
  const warnMat = new THREE.MeshStandardMaterial({
    map: warnTex,
    emissiveMap: warnTex,
    emissive: new THREE.Color("#fff4dc"),
    emissiveIntensity: 0.72,
    roughness: 0.35,
  });
  const warnPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.34, 0.74), warnMat);
  warnPlane.rotation.y = Math.PI;
  warnPlane.position.set(0, roofY - 0.65, 3.62);
  root.add(warnPlane);

  // Warm cabin practical lights
  for (const lz of [-2.8, 1.8]) {
    const stripMat = new THREE.MeshStandardMaterial({
      color: "#fff4d8",
      emissive: "#ffd584",
      emissiveIntensity: 1.35,
    });
    pbrBox(root, 0.45, 0.06, 1.8, stripMat, 0, roofY - 0.14, lz);
    const pt = new THREE.PointLight("#ffd896", 3.6, 9.5, 1.3);
    pt.position.set(0, roofY - 0.35, lz);
    root.add(pt);
  }

  // Animated Swing-Out Folding Doors on BOTH sides (pivoted at rear hinge z=2.67 so opening swings wide outward!)
  const makeDoor = (sideSign: 1 | -1) => {
    const dGrp = new THREE.Group();
    dGrp.position.set(sideSign * (W * 0.5 - 0.04), floorY + 1.32, 2.67);
    const frame = new THREE.Mesh(new RoundedBoxGeometry(0.12, 2.34, 1.62, 2, 0.02), bodyCol);
    frame.position.z = 0.81;
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.13, 2.34, 0.14), trimCol);
    edge.position.z = 1.55;
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.18, 1.15), glassMat);
    win.position.set(0, 0.38, 0.81);
    dGrp.add(frame, edge, win);
    root.add(dGrp);
    return dGrp;
  };
  const leftDoor = makeDoor(1);  // +X curb side
  const rightDoor = makeDoor(-1); // -X road side

  // Headlights (+Z) & Deep Red Emissive Brake Lights (-Z) + Brake Glow Light
  const headMat = new THREE.MeshStandardMaterial({
    color: "#fffbe6",
    emissive: "#fff2c2",
    emissiveIntensity: 2.0,
  });
  for (const hx of [-1.05, 1.05]) {
    pbrBox(root, 0.42, 0.24, 0.10, headMat, hx, floorY + 0.36, L * 0.5 + 0.02);
  }
  const brakeMat = new THREE.MeshStandardMaterial({
    color: "#b80d0d",
    emissive: new THREE.Color("#e60e0e"),
    emissiveIntensity: 0.4,
    roughness: 0.22,
  });
  for (const bx of [-1.08, 1.08]) {
    pbrBox(root, 0.48, 0.26, 0.12, brakeMat, bx, floorY + 0.42, -L * 0.5 - 0.02);
  }
  const brakeGlow = new THREE.PointLight("#ff1e1e", 0.0, 9.0, 1.5);
  brakeGlow.position.set(0, floorY + 0.45, -L * 0.5 - 0.55);
  root.add(brakeGlow);

  // 6 Rotating Wheels
  const tireMat = pbrStd("#1d2026", { roughness: 0.85 });
  const rimMat = pbrChrome("#c5cdd6", 0.30);
  const wheels: THREE.Group[] = [];
  for (const wz of [-3.6, 0.0, 3.8]) {
    for (const wx of [-W * 0.5 + 0.06, W * 0.5 - 0.06]) {
      const wGrp = new THREE.Group();
      wGrp.position.set(wx, 0.46, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.34, 18), tireMat);
      tire.rotation.z = Math.PI * 0.5;
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.36, 12), rimMat);
      rim.rotation.z = Math.PI * 0.5;
      wGrp.add(tire, rim);
      root.add(wGrp);
      wheels.push(wGrp);
    }
  }

  parent.add(root);
  return {
    root,
    leftDoor,
    rightDoor,
    wheels,
    setState: (opts) => {
      root.position.set(opts.x ?? 1.75, 0, opts.z);
      root.rotation.x = opts.pitch ?? 0;

      // Swing doors open outward 82 degrees on BOTH sides so doors read unmistakably from front & side!
      const lo = Math.max(0, Math.min(1, opts.leftDoorOpen ?? 0));
      const ro = Math.max(0, Math.min(1, opts.rightDoorOpen ?? 0));
      leftDoor.rotation.y = lo * 1.42;
      rightDoor.rotation.y = -ro * 1.42;

      brakeMat.emissiveIntensity = opts.brakeLights ? 1.55 : 0.35;
      brakeGlow.intensity = opts.brakeLights ? 4.2 : 0.0;

      const spin = opts.wheelSpin ?? 0;
      for (const w of wheels) {
        w.rotation.x = spin;
      }
    },
  };
}

/** Build the unified Wrongside Town street environment + animated bus. */
export function buildWrongsideTownWorld(): {
  root: THREE.Group;
  bus: BusHandle;
} {
  const root = new THREE.Group();

  // Wide textured town terrain + undulating roadside grassy berms (no flat plastic ground!)
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(240, 280),
    pbrStd("#ffffff", { map: makeTerrainGrassTex("#4d6138", [24, 28]), roughness: 0.92 }),
  );
  grass.rotation.x = -Math.PI * 0.5;
  grass.position.set(0, -0.08, 50);
  grass.receiveShadow = true;
  root.add(grass);

  // Undulating grassy roadside berms flanking both sides of the street
  addTerrainBerms(root, { xCenter: -14.5, zStart: -45, zEnd: 140, width: 15, seed: 11 });
  addTerrainBerms(root, { xCenter: 14.5, zStart: -45, zEnd: 140, width: 15, seed: 27 });

  // Main Wrongside Town Asphalt Avenue (z: -50..+160) with curbs, sidewalks, rubble & streetlamps
  addStreetCorridor(root, { x: 0, z0: -50, z1: 160, roadW: 8.4, sideW: 2.8, lamps: true });

  // Cross-street at z = 32
  pbrBox(root, 60, 0.08, 7.2, pbrStd("#393c42", { roughness: 0.84 }), 0, -0.04, 32, { cast: false });

  // Bus Stop 1 (z = 10, x = +5.6) & Bus Stop 2 (z = 54, x = +5.6)
  buildBusStopShelter(root, 5.8, 10, "STOP 01");
  buildBusStopShelter(root, 5.8, 54, "STOP 02");

  // Realistic 3D Recessed Multi-Story Town Buildings framing BOTH sides of the street
  addBlockyBuilding(root, {
    x: 13.5,
    z: -4,
    yaw: -Math.PI * 0.5,
    w: 14,
    h: 10.5,
    d: 8.5,
    wallColor: "#7a4a3e",
    brick: true,
    windowsX: 4,
    windowsY: 3,
    signText: "WRONGSIDE DINER",
    signBg: "#24476e",
    warmLitRatio: 0.35,
  });
  addBlockyBuilding(root, {
    x: -13.5,
    z: 8,
    yaw: Math.PI * 0.5,
    w: 15,
    h: 13.5,
    d: 9,
    wallColor: "#6e685f",
    windowsX: 4,
    windowsY: 4,
    signText: "TOWN HALL",
    signBg: "#1e3754",
    warmLitRatio: 0.30,
  });
  addBlockyBuilding(root, {
    x: 13.5,
    z: 42,
    yaw: -Math.PI * 0.5,
    w: 12,
    h: 9.2,
    d: 8,
    wallColor: "#8c7d6b",
    windowsX: 3,
    windowsY: 3,
    signText: "GROCERY",
    signBg: "#31703a",
    warmLitRatio: 0.40,
  });
  addBlockyBuilding(root, {
    x: -13.5,
    z: 52,
    yaw: Math.PI * 0.5,
    w: 14,
    h: 12.2,
    d: 8.5,
    wallColor: "#635c56",
    windowsX: 4,
    windowsY: 4,
    signText: "ARCADE",
    signBg: "#6e2952",
    warmLitRatio: 0.32,
  });

  // Tall weathered apartment blocks along the far avenue & negative-Z skyline
  addBlockyBuilding(root, {
    x: -13.5,
    z: -24,
    yaw: Math.PI * 0.5,
    w: 14,
    h: 14.0,
    d: 8.5,
    wallColor: "#69635b",
    windowsX: 4,
    windowsY: 5,
    signText: "HOTEL",
    signBg: "#4a304d",
    warmLitRatio: 0.25,
  });
  addBlockyBuilding(root, {
    x: 14.0,
    z: -25,
    yaw: -Math.PI * 0.5,
    w: 14,
    h: 12.0,
    d: 8.5,
    wallColor: "#756a5d",
    windowsX: 4,
    windowsY: 4,
    warmLitRatio: 0.22,
  });
  addBlockyBuilding(root, {
    x: -14.5,
    z: 96,
    yaw: Math.PI * 0.5,
    w: 16,
    h: 15.0,
    d: 9,
    wallColor: "#6b6257",
    windowsX: 4,
    windowsY: 5,
    warmLitRatio: 0.25,
  });
  addBlockyBuilding(root, {
    x: 14.5,
    z: 98,
    yaw: -Math.PI * 0.5,
    w: 16,
    h: 14.0,
    d: 9,
    wallColor: "#73695e",
    windowsX: 4,
    windowsY: 4,
    warmLitRatio: 0.28,
  });

  // Suburban houses, timber plank fences & chain-link lots down the avenue
  addSuburbanHouse(root, { x: 12.5, z: 74, yaw: -Math.PI * 0.5, wallColor: "#9c8568", roofColor: "#4a3833" });
  addSuburbanHouse(root, { x: -12.5, z: 78, yaw: Math.PI * 0.5, wallColor: "#6a7e8f", roofColor: "#3d4452" });
  addWoodenFence(root, 7.0, 18, 7.0, 32, 1.65);
  addChainLinkFence(root, -7.0, 20, -7.0, 44, 2.2);

  // Instanced town trees placed cleanly behind sidewalk line (x >= 13.5 / x <= -11) so camera lanes stay 100% clear!
  addInstancedTrees(
    root,
    [
      { x: 14.0, z: -34, scale: 1.15 },
      { x: -11.5, z: -34, scale: 1.2 },
      { x: 14.5, z: 22, scale: 1.05 },
      { x: 14.5, z: 64, scale: 1.15 },
      { x: 14.5, z: 85, scale: 1.1 },
      { x: 14.5, z: 112, scale: 1.2 },
      { x: -11.5, z: -6, scale: 1.1 },
      { x: -11.5, z: 26, scale: 1.0 },
      { x: -11.5, z: 66, scale: 1.15 },
      { x: -11.5, z: 90, scale: 1.05 },
      { x: -11.5, z: 118, scale: 1.2 },
    ],
    "#475e31",
  );

  const bus = buildWrongsideBus(root);
  return { root, bus };
}
