/**
 * Upgraded PBR 3D Worlds for "Competitors" (`src/videos/competitors/worlds.ts`).
 * Builds two enclosed, tactile environments:
 *   1. `street`: Bustling cobblestone Market Lane with Merchant's modest shop (left),
 *      Competitor's flashy Emporium (right), paid-ad easel, dynamic Shop #2 expansion,
 *      dynamic "CLOSED" planks on Merchant's shop, and towering shipment crates blocking
 *      the Competitor's doorway.
 *   2. `warehouse`: Grand brick & timber "VILLAGE STORAGE CO." building with monumental
 *      twin oak doors (swinging smoothly open at `f=868..902`), warm golden interior
 *      storage bays, foreman blueprint counter, and growing rental gold piles.
 */
import * as THREE from "three";
import {
  addBarrel,
  addBoulderCluster,
  addCatenaryWire,
  addCrookedFrame,
  addFloorClutter,
  addFoliageTree,
  addLabeledCrate,
  addOutfittersCounter,
  addPbrPointLight,
  addPbrSpotLight,
  addPendantLamp,
  addShopAwning,
  addTimberFence,
  addWallSconce,
  addWoodenCart,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrEmissiveSign,
  pbrGold,
  pbrLacquer,
  pbrStd,
  pbrWetGround,
  texCobbleStone,
  texPlankFloor,
  texWallpaperStripe,
  type WorldHandle,
} from "../../shorts_pbr";

function makeSignTexture(title: string, subtitle: string, bg: string, border: string, fg: string, subFg: string) {
  return makeCanvasTex(512, 160, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = border;
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = fg;
    c.font = "900 46px Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(title, w / 2, h / 2 - 14);
    c.fillStyle = subFg;
    c.font = "700 21px sans-serif";
    c.fillText(subtitle, w / 2, h / 2 + 38);
  });
}

function buildStreetWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Cobblestone Market Lane + moist stone curbstones
  const groundMat = pbrWetGround("#584a3c", 301, [8, 8]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -2;
  root.add(ground);

  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#776f62", "#474036", 14, [8, 6]),
    roughness: 0.64,
    metalness: 0.06,
    roughnessMap: makeRoughnessNoiseTex(302, 138, 0.34, [5, 5]),
  });
  const lane = pbrBox(root, 18.0, 0.06, 15.0, cobbleMat, 0.6, 0.02, 0.8, { cast: false, radius: 0.02 });
  lane.renderOrder = -2;

  const plankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7a4f2d", "#55341b", 22, [5, 4]),
    roughness: 0.60,
    roughnessMap: makeRoughnessNoiseTex(303, 132, 0.3, [4, 4]),
  });
  const warmWallMat = pbrStd("#ffffff", {
    map: texPlankFloor("#8f623c", "#694426", 31, [4, 3]),
    roughness: 0.70,
  });
  const darkTimber = pbrLacquer("#462a17", { roughness: 0.52, clearcoat: 0.32 });
  const stuccoCream = pbrStd("#e5d7bd", { roughness: 0.80, roughnessMap: makeRoughnessNoiseTex(304, 150, 0.28, [3, 3]) });
  const terracottaBrick = pbrStd("#a8523d", { roughness: 0.84, roughnessMap: makeRoughnessNoiseTex(305, 160, 0.34, [4, 4]) });

  // 2. Merchant's Modest Shop (LEFT: x = -2.65, z = -1.75)
  const merchShop = new THREE.Group();
  merchShop.position.set(-2.65, 0, -1.75);
  // Porch deck
  const mPorch = pbrBox(merchShop, 3.9, 0.14, 3.6, plankMat, 0, 0.07, 0.0, { cast: false, radius: 0.02 });
  mPorch.renderOrder = -2;
  // Open-front shop shell (`back z = -1.7`, side walls `x = ±1.82`)
  const tealPaper = pbrStd("#ffffff", {
    map: texWallpaperStripe("#446968", "#355352", "#c8b37e", [3, 2]),
    roughness: 0.75,
  });
  pbrBox(merchShop, 3.8, 3.85, 0.24, tealPaper, 0, 2.02, -1.72, { radius: 0.03 });
  pbrBox(merchShop, 0.24, 3.85, 2.8, warmWallMat, -1.80, 2.02, -0.35, { radius: 0.03 });
  pbrBox(merchShop, 0.24, 3.85, 2.8, warmWallMat, 1.80, 2.02, -0.35, { radius: 0.03 });
  pbrBox(merchShop, 4.1, 0.24, 3.1, darkTimber, 0, 4.02, -0.35, { cast: false, radius: 0.03 });
  // Front header fascia & outer pillars (wide center clear!)
  pbrBox(merchShop, 3.95, 0.92, 0.26, warmWallMat, 0, 3.55, 1.05, { radius: 0.03 });
  pbrBox(merchShop, 0.16, 3.10, 0.16, darkTimber, -1.78, 1.65, 1.65, { radius: 0.02 });
  pbrBox(merchShop, 0.16, 3.10, 0.16, darkTimber, 1.78, 1.65, 1.65, { radius: 0.02 });
  addShopAwning(merchShop, 0, 3.05, 1.48, 3.85, 1.65, 0, "#1c7a80", "#f2ead7");

  const merchSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.72, 0.09),
    pbrStd("#ffffff", {
      map: makeSignTexture("MERCHANT'S", "GENERAL GOODS", "#203b3d", "#c79f4b", "#f8ebd0", "#c7d6d5"),
      roughness: 0.55,
    }),
  );
  merchSign.position.set(0, 3.56, 1.22);
  merchSign.rotation.z = THREE.MathUtils.degToRad(-1.2);
  merchSign.castShadow = true;
  merchShop.add(merchSign);

  addOutfittersCounter(merchShop, 0.0, 0.14, 0.15, 0.0);
  addPendantLamp(merchShop, 0, 3.92, 2.95, -0.15, "#ffcf7a", 1.25, 7);
  addBarrel(merchShop, -1.42, 1.38, 0.78);
  addLabeledCrate(merchShop, 1.28, 0.14, -1.05, [0.58, 0.54, 0.58], "TEAS", "SILK");

  // Dynamic "CLOSED" Wooden Planks & Hanging Sign across Merchant's doorway (`f >= 518`)
  const closedPlanks = new THREE.Group();
  pbrBox(closedPlanks, 3.55, 0.24, 0.08, darkTimber, 0, 1.32, 1.16, { rz: 0.06, radius: 0.015 });
  pbrBox(closedPlanks, 3.55, 0.24, 0.08, darkTimber, 0, 1.98, 1.18, { rz: -0.05, radius: 0.015 });
  const closedTag = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.58, 0.08),
    pbrStd("#ffffff", {
      map: makeSignTexture("CLOSED", "OUT OF BUSINESS?", "#5c201d", "#f0c975", "#ffe4be", "#f0a899"),
      roughness: 0.5,
    }),
  );
  closedTag.position.set(0, 1.66, 1.26);
  closedTag.rotation.z = -0.08;
  closedPlanks.add(closedTag);
  merchShop.add(closedPlanks);
  root.add(merchShop);

  // 3. Competitor's Flashy Emporium (RIGHT: x = +2.55, z = -1.65)
  const rivalShop = new THREE.Group();
  rivalShop.position.set(2.55, 0, -1.65);
  const rPorch = pbrBox(rivalShop, 4.1, 0.14, 3.6, plankMat, 0, 0.07, 0.0, { cast: false, radius: 0.02 });
  rPorch.renderOrder = -2;
  const crimsonPaper = pbrStd("#ffffff", {
    map: texWallpaperStripe("#7c2b29", "#60201f", "#e8c468", [4, 2]),
    roughness: 0.70,
  });
  pbrBox(rivalShop, 4.0, 4.0, 0.24, crimsonPaper, 0, 2.1, -1.72, { radius: 0.03 });
  pbrBox(rivalShop, 0.24, 4.0, 2.8, terracottaBrick, -1.9, 2.1, -0.35, { radius: 0.03 });
  pbrBox(rivalShop, 0.24, 4.0, 2.8, terracottaBrick, 1.9, 2.1, -0.35, { radius: 0.03 });
  pbrBox(rivalShop, 4.3, 0.26, 3.1, darkTimber, 0, 4.18, -0.35, { cast: false, radius: 0.03 });
  pbrBox(rivalShop, 4.1, 0.96, 0.28, terracottaBrick, 0, 3.65, 1.05, { radius: 0.03 });
  pbrBox(rivalShop, 0.16, 3.25, 0.16, darkTimber, -1.88, 1.7, 1.65, { radius: 0.02 });
  pbrBox(rivalShop, 0.16, 3.25, 0.16, darkTimber, 1.88, 1.7, 1.65, { radius: 0.02 });
  addShopAwning(rivalShop, 0, 3.14, 1.48, 4.05, 1.72, 0, "#b82e2a", "#f7e7bf");

  const rivalSign = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 0.78, 0.10),
    pbrEmissiveSign(
      makeSignTexture("RIVAL EMPORIUM", "FINE GOODS & WARE", "#421614", "#f0b942", "#ffe59c", "#f3c778"),
      "#ffd479",
      0.32,
    ),
  );
  rivalSign.position.set(0, 3.68, 1.24);
  rivalSign.castShadow = true;
  rivalShop.add(rivalSign);

  addOutfittersCounter(rivalShop, 0.0, 0.14, 0.10, 0.0);
  addPendantLamp(rivalShop, 0, 4.02, 3.02, -0.15, "#ffe092", 1.5, 7.5);
  addLabeledCrate(rivalShop, -1.35, 0.14, -1.02, [0.62, 0.56, 0.62], "LUXURY", "GOODS");
  addLabeledCrate(rivalShop, 1.35, 0.14, -1.02, [0.58, 0.54, 0.58], "SPICE", "CLOTH");
  root.add(rivalShop);

  // 4. Dynamic Advertising Sandwich-Board (`f >= 215`) paid by Merchant pointing to Rival!
  const adSignGroup = new THREE.Group();
  adSignGroup.position.set(-0.05, 0.05, 1.75);
  adSignGroup.rotation.y = -0.15;
  pbrBox(adSignGroup, 0.10, 1.35, 0.10, darkTimber, -0.58, 0.68, 0.12, { rx: -0.14 });
  pbrBox(adSignGroup, 0.10, 1.35, 0.10, darkTimber, 0.58, 0.68, 0.12, { rx: -0.14 });
  pbrBox(adSignGroup, 0.10, 1.35, 0.10, darkTimber, -0.58, 0.68, -0.16, { rx: 0.14 });
  pbrBox(adSignGroup, 0.10, 1.35, 0.10, darkTimber, 0.58, 0.68, -0.16, { rx: 0.14 });
  const adTex = makeSignTexture("BIG SALE ->", "VISIT RIVAL SHOP!", "#fff1c2", "#c83228", "#b4241b", "#203647");
  const adBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.86, 0.08),
    pbrEmissiveSign(adTex, "#fff1c2", 0.22),
  );
  adBoard.position.set(0, 0.86, 0.14);
  adBoard.rotation.x = -0.14;
  adBoard.castShadow = true;
  adSignGroup.add(adBoard);
  root.add(adSignGroup);

  // 5. Dynamic Competitor Shop #2 (`f >= 445`, far right x = +6.55, z = 0.05)
  const shop2Group = new THREE.Group();
  shop2Group.position.set(6.55, 0, -0.15);
  shop2Group.rotation.y = -0.52;
  const s2Porch = pbrBox(shop2Group, 3.6, 0.14, 3.2, plankMat, 0, 0.07, 0.0, { cast: false, radius: 0.02 });
  s2Porch.renderOrder = -2;
  pbrBox(shop2Group, 3.5, 3.8, 0.24, crimsonPaper, 0, 1.98, -1.48, { radius: 0.03 });
  pbrBox(shop2Group, 0.24, 3.8, 2.4, stuccoCream, -1.65, 1.98, -0.32, { radius: 0.03 });
  pbrBox(shop2Group, 0.24, 3.8, 2.4, stuccoCream, 1.65, 1.98, -0.32, { radius: 0.03 });
  pbrBox(shop2Group, 3.8, 0.24, 2.7, darkTimber, 0, 3.92, -0.32, { cast: false });
  pbrBox(shop2Group, 3.6, 0.86, 0.26, stuccoCream, 0, 3.45, 0.92);
  addShopAwning(shop2Group, 0, 2.95, 1.32, 3.65, 1.5, 0, "#d4881c", "#fff3d6");
  const shop2Sign = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.72, 0.09),
    pbrEmissiveSign(
      makeSignTexture("SHOP #2", "GRAND OPENING!", "#1e4b3c", "#f2c64b", "#ffe99e", "#a9eed4"),
      "#ffd678",
      0.32,
    ),
  );
  shop2Sign.position.set(0, 3.48, 1.08);
  shop2Group.add(shop2Sign);
  addOutfittersCounter(shop2Group, 0, 0.14, 0.1, 0);
  root.add(shop2Group);

  // 6. Dynamic Enormous Shipment Pile (`f >= 605`) outside Competitor's Emporium
  const shipmentGroup = new THREE.Group();
  const stackSpecs: Array<[number, number, number, [number, number, number], string, string, number]> = [
    [1.75, 0.04, 0.65, [0.95, 0.85, 0.95], "BULK", "GOODS", 0.08],
    [2.82, 0.04, 0.78, [1.05, 0.92, 1.00], "IMPORT", "CARGO", -0.06],
    [3.88, 0.04, 0.55, [0.88, 0.84, 0.88], "FRAGILE", "WARE", 0.12],
    [2.15, 0.89, 0.70, [0.92, 0.82, 0.92], "CLOTH", "BALES", -0.10],
    [3.12, 0.96, 0.72, [0.88, 0.80, 0.88], "SPICES", "CRATE", 0.14],
    [2.55, 1.71, 0.72, [0.80, 0.74, 0.80], "OVERFLOW", "STOCK", 0.04],
    [1.32, 0.04, 1.68, [0.88, 0.78, 0.88], "EXTRA", "GOODS", 0.18],
    [3.65, 0.04, 1.62, [0.90, 0.82, 0.90], "URGENT", "FREIGHT", -0.15],
  ];
  for (const [cx, cy, cz, dims, top, bot, ry] of stackSpecs) {
    const g = addLabeledCrate(shipmentGroup, cx, cy, cz, dims, top, bot);
    g.rotation.y = ry;
  }
  addWoodenCart(shipmentGroup, 4.45, 0.02, 2.35, -0.68, true);
  root.add(shipmentGroup);

  // 7. Enclosing Market Townhouses, Foliage, Wires & Cobble Clutter (blocking empty void!)
  pbrBox(root, 4.4, 5.8, 5.2, stuccoCream, -6.8, 2.9, -2.8, { ry: 0.12, radius: 0.05 });
  pbrBox(root, 5.2, 6.4, 4.2, terracottaBrick, 0.0, 3.2, -6.4, { radius: 0.05 });
  pbrBox(root, 6.0, 5.4, 4.8, stuccoCream, -5.5, 2.7, -6.2, { radius: 0.05 });
  pbrBox(root, 6.2, 5.9, 4.8, warmWallMat, 6.2, 2.95, -5.8, { ry: -0.12, radius: 0.05 });
  pbrBox(root, 4.2, 5.2, 6.0, terracottaBrick, 9.5, 2.6, 1.2, { ry: -0.25, radius: 0.05 });
  pbrBox(root, 4.2, 5.0, 6.0, stuccoCream, -8.5, 2.5, 1.8, { ry: 0.2, radius: 0.05 });

  addTimberFence(root, -7.8, 4.4, -3.5, 4.4, 4, 0.95);
  addTimberFence(root, 4.5, 5.4, 8.8, 5.4, 4, 0.95);
  addFoliageTree(root, -6.2, 3.4, { height: 4.8, leafColor: "#46753b", crownScale: 1.15, seed: 31 });
  addFoliageTree(root, 0.0, -3.4, { height: 4.9, leafColor: "#3e6c36", crownScale: 1.15, seed: 32 });
  addFoliageTree(root, 7.6, 3.8, { height: 4.6, leafColor: "#4e7c41", crownScale: 1.1, seed: 33 });
  addBoulderCluster(root, -5.8, -0.2, 0.72, "#787066", 7);
  addCatenaryWire(root, [-2.65, 3.9, 0.15], [2.55, 4.05, 0.15], 0.42);
  addCatenaryWire(root, [-6.2, 4.6, -1.5], [-2.65, 3.9, -0.4], 0.32);
  addFloorClutter(root, 0.2, 0.06, 1.8, 10.5, 6.0, 30, 91, "pebbles");
  addFloorClutter(root, -0.2, 0.06, 2.6, 8.0, 5.0, 20, 92, "dust_scuffs");

  const adSpot = addPbrSpotLight(root, "#ffe296", 2.8, 8.0, -0.05, 2.9, 2.3, -0.05, 0.85, 1.75, {
    angle: 0.65,
    penumbra: 0.7,
  });

  return {
    id: "street",
    root,
    update: (f) => {
      adSignGroup.visible = f >= 216;
      adSpot.intensity = f >= 216 && f < 445 ? 3.2 : 0.8;
      shop2Group.visible = f >= 445;
      closedPlanks.visible = f >= 518;
      shipmentGroup.visible = f >= 606;
    },
  };
}

function buildWarehouseWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Stone Courtyard & Warm Timber Warehouse Floor
  const dirtMat = pbrWetGround("#5d5144", 401, [8, 8]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), dirtMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -2;
  root.add(ground);

  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7b7367", "#4a433a", 41, [7, 7]),
    roughness: 0.65,
    roughnessMap: makeRoughnessNoiseTex(402, 134, 0.34, [4, 4]),
  });
  const forecourt = pbrBox(root, 14.0, 0.06, 9.0, cobbleMat, 0, 0.02, 4.4, { cast: false, radius: 0.02 });
  forecourt.renderOrder = -2;

  const floorPlankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7d5634", "#593b21", 77, [6, 6]),
    roughness: 0.56,
    roughnessMap: makeRoughnessNoiseTex(403, 130, 0.28, [4, 4]),
  });
  const hallFloor = pbrBox(root, 10.6, 0.14, 7.6, floorPlankMat, 0, 0.07, -3.5, { cast: false, radius: 0.02 });
  hallFloor.renderOrder = -2;
  pbrBox(root, 4.4, 0.07, 0.45, floorPlankMat, 0, 0.035, 0.42, { cast: false, radius: 0.015 });

  const brickMat = pbrStd("#9b4f3a", { roughness: 0.84, roughnessMap: makeRoughnessNoiseTex(404, 155, 0.34, [4, 4]) });
  const warmPlankWall = pbrStd("#ffffff", { map: texPlankFloor("#8a5d38", "#654023", 83, [5, 4]), roughness: 0.68 });
  const interiorBrick = pbrStd("#7e4a38", { roughness: 0.82, roughnessMap: makeRoughnessNoiseTex(405, 148, 0.32, [4, 4]) });
  const darkTimber = pbrLacquer("#422816", { roughness: 0.50, clearcoat: 0.32 });

  // 2. Monumental Warehouse Shell (`x: -5.1..+5.1, z: -7.1..+0.25`, height `5.4 m`)
  pbrBox(root, 10.6, 5.4, 0.32, interiorBrick, 0, 2.75, -7.15, { radius: 0.04 });
  pbrBox(root, 0.34, 5.4, 7.5, interiorBrick, -5.15, 2.75, -3.5, { radius: 0.04 });
  pbrBox(root, 0.34, 5.4, 7.5, interiorBrick, 5.15, 2.75, -3.5, { radius: 0.04 });
  pbrBox(root, 10.9, 0.30, 7.9, darkTimber, 0, 5.55, -3.5, { cast: false, radius: 0.03 });

  // Front Brick Portal Framing flanking the 3.4m wide Twin Oak Double Doors (`x = -1.7..+1.7, z = 0.08`)
  pbrBox(root, 3.65, 5.4, 0.36, brickMat, -3.52, 2.75, 0.08, { radius: 0.04 });
  pbrBox(root, 3.65, 5.4, 0.36, brickMat, 3.52, 2.75, 0.08, { radius: 0.04 });
  pbrBox(root, 10.8, 1.85, 0.42, brickMat, 0, 4.55, 0.08, { radius: 0.04 });
  pbrBox(root, 3.85, 0.22, 0.48, darkTimber, 0, 3.60, 0.12, { radius: 0.02 });

  // Exterior Hero Sign: `"VILLAGE STORAGE CO."`
  const extSign = new THREE.Mesh(
    new THREE.BoxGeometry(3.85, 0.92, 0.12),
    pbrEmissiveSign(
      makeSignTexture("VILLAGE STORAGE", "NEWLY BUILT WAREHOUSE", "#263640", "#e6b44c", "#ffe7a3", "#a9d6e5"),
      "#ffd77d",
      0.32,
    ),
  );
  extSign.position.set(0, 4.42, 0.32);
  extSign.castShadow = true;
  root.add(extSign);

  // Exterior Lantern Sconces & warm forecourt flood lighting the Twin Oak Doors cleanly
  addWallSconce(root, -2.05, 2.85, 0.32, 0, "#ffd47e", 1.5, 7.5);
  addWallSconce(root, 2.05, 2.85, 0.32, 0, "#ffd47e", 1.5, 7.5);
  const extSpot = addPbrSpotLight(root, "#fff0cc", 4.5, 14.0, 0.4, 4.6, 4.8, 0.0, 1.6, 0.4, {
    angle: 0.92,
    penumbra: 0.72,
  });
  void extSpot;
  addFoliageTree(root, -6.4, 3.2, { height: 5.0, leafColor: "#46753b", crownScale: 1.2, seed: 41 });
  addFoliageTree(root, 6.5, 3.4, { height: 4.8, leafColor: "#3c6936", crownScale: 1.15, seed: 42 });
  addTimberFence(root, -8.5, 5.8, -3.2, 5.8, 4, 0.95);
  addTimberFence(root, 3.2, 5.8, 8.5, 5.8, 4, 0.95);

  // Enclosing village houses & greenery across the courtyard (`z = +9..+12`) so open-door reverse shots show a living street
  const bgCream = pbrStd("#e5d6bd", { roughness: 0.80 });
  const bgBrick = pbrStd("#9b523d", { roughness: 0.84 });
  pbrBox(root, 6.5, 5.6, 4.2, bgCream, -4.2, 2.8, 10.6, { ry: 0.10, radius: 0.05 });
  pbrBox(root, 6.8, 0.35, 4.5, darkTimber, -4.2, 5.7, 10.6, { ry: 0.10, cast: false });
  pbrBox(root, 6.8, 6.2, 4.4, bgBrick, 3.2, 3.1, 10.8, { ry: -0.08, radius: 0.05 });
  pbrBox(root, 7.1, 0.35, 4.7, darkTimber, 3.2, 6.3, 10.8, { ry: -0.08, cast: false });
  pbrBox(root, 5.4, 5.0, 4.0, warmPlankWall, -0.6, 2.5, 11.4, { radius: 0.05 });
  addFoliageTree(root, -0.4, 8.2, { height: 4.9, leafColor: "#45743b", crownScale: 1.2, seed: 45 });
  addFoliageTree(root, 5.6, 7.8, { height: 4.5, leafColor: "#3d6b36", crownScale: 1.1, seed: 46 });
  addTimberFence(root, -5.0, 8.6, 5.0, 8.6, 5, 0.95);

  // 3. Hinged Twin Oak Double Doors (`doorL` pivots at `x = -1.68, z = 0.08`; `doorR` at `x = +1.68`)
  const doorL = new THREE.Group();
  doorL.position.set(-1.68, 0.14, 0.08);
  pbrBox(doorL, 1.66, 3.38, 0.14, warmPlankWall, 0.83, 1.69, 0, { radius: 0.02 });
  pbrBox(doorL, 1.56, 0.14, 0.18, darkTimber, 0.83, 0.65, 0, { radius: 0.01 });
  pbrBox(doorL, 1.56, 0.14, 0.18, darkTimber, 0.83, 2.75, 0, { radius: 0.01 });
  const brassRingMat = pbrGold("#f2c249", 0.25);
  const ringL = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 20), brassRingMat);
  ringL.position.set(1.42, 1.55, 0.10);
  doorL.add(ringL);
  root.add(doorL);

  const doorR = new THREE.Group();
  doorR.position.set(1.68, 0.14, 0.08);
  pbrBox(doorR, 1.66, 3.38, 0.14, warmPlankWall, -0.83, 1.69, 0, { radius: 0.02 });
  pbrBox(doorR, 1.56, 0.14, 0.18, darkTimber, -0.83, 0.65, 0, { radius: 0.01 });
  pbrBox(doorR, 1.56, 0.14, 0.18, darkTimber, -0.83, 2.75, 0, { radius: 0.01 });
  const ringR = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 10, 20), brassRingMat);
  ringR.position.set(-1.42, 1.55, 0.10);
  doorR.add(ringR);
  root.add(doorR);

  // 4. Warm Golden Warehouse Interior: Racks, Crates, Blueprint Foreman Desk, Rental Ledger Wall Art
  addPendantLamp(root, 0, 5.4, 3.75, -3.2, "#ffd98c", 1.8, 9.5);
  addPendantLamp(root, -2.4, 5.4, 3.85, -4.4, "#ffcf7a", 1.2, 7.5);
  addPendantLamp(root, 2.4, 5.4, 3.85, -4.4, "#ffcf7a", 1.2, 7.5);
  const heroSpot = addPbrSpotLight(root, "#ffe09a", 4.6, 11.0, 0.0, 4.4, -1.8, 0.0, 1.1, -3.25, {
    angle: 0.80,
    penumbra: 0.72,
    castShadow: true,
  });
  addWallSconce(root, -4.92, 2.6, -3.5, Math.PI / 2, "#ffca6e", 1.3, 7.5);
  addWallSconce(root, 4.92, 2.6, -3.5, -Math.PI / 2, "#ffca6e", 1.3, 7.5);

  // Storage Rack Shelves Left & Right
  for (const rx of [-3.65, 3.65]) {
    pbrBox(root, 1.85, 0.10, 4.2, darkTimber, rx, 1.45, -4.2, { radius: 0.02 });
    pbrBox(root, 1.85, 0.10, 4.2, darkTimber, rx, 2.75, -4.2, { radius: 0.02 });
    for (const pz of [-6.1, -4.2, -2.3]) {
      pbrBox(root, 0.12, 3.3, 0.12, darkTimber, rx - 0.85, 1.75, pz);
      pbrBox(root, 0.12, 3.3, 0.12, darkTimber, rx + 0.85, 1.75, pz);
    }
  }
  addLabeledCrate(root, -3.65, 0.14, -5.2, [0.95, 0.82, 0.95], "BAY 01", "RESERVE");
  addLabeledCrate(root, -3.65, 1.50, -3.6, [0.85, 0.75, 0.85], "BAY 02", "DRY");
  addLabeledCrate(root, 3.65, 0.14, -5.1, [0.95, 0.82, 0.95], "BAY 03", "STORAGE");
  addLabeledCrate(root, 3.65, 1.50, -3.7, [0.85, 0.75, 0.85], "BAY 04", "RENTAL");
  addBarrel(root, -4.25, -2.15, 0.95);
  addBarrel(root, 4.25, -2.15, 0.95);

  // Back Wall Crooked Property Deed & Rental Ledger Art
  addCrookedFrame(root, -1.65, 2.85, -6.92, 1.65, 1.05, 0, -1.8, (c, w, h) => {
    c.fillStyle = "#f2e2be";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#486882";
    c.lineWidth = 6;
    c.strokeRect(14, 14, w - 28, h - 28);
    c.fillStyle = "#203b54";
    c.font = "bold 40px Georgia, serif";
    c.textAlign = "center";
    c.fillText("STORAGE DEED", w / 2, 58);
    c.font = "bold 26px sans-serif";
    c.fillStyle = "#167074";
    c.fillText("OWNER: THE MERCHANT", w / 2, h * 0.62);
    c.fillStyle = "#a8362a";
    c.fillText("PAID IN FULL", w / 2, h * 0.84);
  });
  addCrookedFrame(root, 1.65, 2.85, -6.92, 1.65, 1.05, 0, 2.0, (c, w, h) => {
    c.fillStyle = "#24303c";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#ffe59e";
    c.font = "bold 38px Georgia, serif";
    c.textAlign = "center";
    c.fillText("RENTAL LEDGER", w / 2, 54);
    c.font = "bold 28px sans-serif";
    c.fillStyle = "#7ce098";
    c.fillText("BAY 1 .... +RENT", w / 2, h * 0.54);
    c.fillText("BAY 2 .... +RENT", w / 2, h * 0.72);
    c.fillText("BAY 3 .... +RENT", w / 2, h * 0.90);
  });

  // Merchant's Foreman Desk at center-back (`x = 0.0, z = -4.25`)
  addOutfittersCounter(root, 0.0, 0.14, -4.25, 0.0);

  // Blueprint roll & gold stacks on desk + dynamic Expansion Shipments (`f >= 1068`)
  const rentCoins = new THREE.Group();
  rentCoins.position.set(0, 1.12, 0);
  const goldMat = pbrGold("#f6c536", 0.22);
  for (let i = 0; i < 6; i++) {
    const ch = 0.08 + (i % 3) * 0.06;
    const coinCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, ch, 16), goldMat);
    coinCyl.position.set(-0.55 + i * 0.22, ch / 2, -4.05 + (i % 2) * 0.14);
    coinCyl.castShadow = true;
    rentCoins.add(coinCyl);
  }
  root.add(rentCoins);

  const expansionCargo = new THREE.Group();
  addLabeledCrate(expansionCargo, -1.85, 0.14, -2.55, [0.88, 0.78, 0.88], "RIVAL", "BAY A");
  addLabeledCrate(expansionCargo, -1.85, 0.92, -2.55, [0.80, 0.72, 0.80], "LEASED", "STOCK");
  addLabeledCrate(expansionCargo, 1.95, 0.14, -2.45, [0.88, 0.78, 0.88], "RIVAL", "BAY B");
  addLabeledCrate(expansionCargo, 1.95, 0.92, -2.45, [0.80, 0.72, 0.80], "RENT", "PAID");
  addWoodenCart(expansionCargo, 2.35, 0.14, -1.25, -0.45, true);
  root.add(expansionCargo);

  addFloorClutter(root, 0, 0.142, -3.5, 7.2, 5.2, 24, 95, "wood_chips");
  addFloorClutter(root, 0, 0.06, 3.6, 8.5, 4.5, 22, 96, "pebbles");

  return {
    id: "warehouse",
    root,
    update: (f) => {
      // Doors remain sealed `f < 868`, swing wide open smoothly on `f = 868..904`
      const openT = f <= 868 ? 0 : Math.min(1, (f - 868) / 36);
      const easeOpen = openT * openT * (3 - 2 * openT);
      const ang = easeOpen * 1.48;
      doorL.rotation.y = -ang;
      doorR.rotation.y = ang;
      expansionCargo.visible = f >= 1066;
      // Grow coin stacks visibly upward from desk top `y=1.12` on `f = 1070..1240`
      const growth = f < 950 ? 0.35 : f < 1070 ? 0.70 : Math.min(2.6, 0.70 + ((f - 1070) / 140) * 1.9);
      rentCoins.scale.set(1, growth, 1);
      heroSpot.intensity = f >= 948 ? 5.6 : 3.2;
    },
  };
}

export const COMPETITORS_WORLDS: Record<string, () => WorldHandle> = {
  street: buildStreetWorld,
  warehouse: buildWarehouseWorld,
};
