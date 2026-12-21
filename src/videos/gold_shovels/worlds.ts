/**
 * Upgraded PBR 3D Worlds for "Gold Vs Shovels" (`src/videos/gold_shovels/worlds.ts`).
 * Builds two tactile, enclosed environments using RoundedBoxGeometry, RoomEnvironment IBL,
 * MeshPhysicalMaterial (glass, fabric sheen, lacquer clearcoat, metallic gold), SpotLight cones,
 * modeled hero props (mine portal, shaped cot, shovels, boots, rope coils, carts), and organic clutter.
 */
import * as THREE from "three";
import {
  addBarrel,
  addBoulderCluster,
  addBootPair,
  addCatenaryWire,
  addCrookedFrame,
  addFloorClutter,
  addFoliageTree,
  addGoldPanProp,
  addLabeledCrate,
  addMineTunnelPortal,
  addOutfittersCounter,
  addPbrPointLight,
  addPbrSpotLight,
  addPendantLamp,
  addPickaxeProp,
  addRopeCoil,
  addShapedCot,
  addShopAwning,
  addShovelProp,
  addTimberFence,
  addWallSconce,
  addWoodenCart,
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrChrome,
  pbrCyl,
  pbrEmissiveSign,
  pbrFabric,
  pbrGlass,
  pbrGold,
  pbrLacquer,
  pbrStd,
  pbrWetGround,
  texCobbleStone,
  texPlankFloor,
  texWallpaperStripe,
  type WorldHandle,
} from "../../shorts_pbr";

function buildMountainWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Muddy pebble canyon floor + shallow winding gold-rush stream
  const dirtMat = pbrWetGround("#5e4b38", 101, [7, 7]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), dirtMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  ground.renderOrder = -2;
  root.add(ground);

  const cobbleBankMat = pbrStd("#ffffff", {
    map: texCobbleStone("#736b5e", "#423b32", 42, [6, 6]),
    roughness: 0.68,
    metalness: 0.08,
    roughnessMap: makeRoughnessNoiseTex(102, 132, 0.35, [4, 4]),
  });
  const cobbleApron = pbrBox(root, 12, 0.06, 16, cobbleBankMat, -0.4, -0.02, -1.5, { cast: false, radius: 0.02 });
  cobbleApron.renderOrder = -2;

  // Reflective creek water strip using physical clearcoat + glass transmission tint
  const waterMat = pbrGlass("#6aa5bf", { opacity: 0.52, roughness: 0.08, ior: 1.33, seed: 204 });
  const creek = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.05, 22), waterMat);
  creek.position.set(2.9, 0.02, -0.5);
  creek.rotation.y = -0.18;
  creek.receiveShadow = true;
  root.add(creek);

  // 2. Towering canyon cliffs framing all sides of 9:16 vertical camera
  const cliffA = pbrStd("#6a5848", { roughness: 0.88, roughnessMap: makeRoughnessNoiseTex(110, 155, 0.38, [4, 4]) });
  const cliffB = pbrStd("#7e6954", { roughness: 0.84, roughnessMap: makeRoughnessNoiseTex(112, 148, 0.32, [3, 3]) });
  const granite = pbrStd("#56534e", { roughness: 0.82, roughnessMap: makeRoughnessNoiseTex(115, 140, 0.4, [3, 3]) });

  // Central mountain face behind the mine tunnel (`z = -5.4..-12`)
  pbrBox(root, 9.5, 9.8, 5.2, cliffA, -3.8, 4.8, -7.8, { ry: 0.08, radius: 0.25 });
  pbrBox(root, 9.5, 11.4, 5.5, cliffB, 2.2, 5.5, -8.5, { ry: -0.09, radius: 0.28 });
  pbrBox(root, 7.2, 14.0, 4.8, granite, -0.8, 6.8, -11.4, { ry: 0.04, radius: 0.32 });
  // Enclosing canyon side ridges (`x = -7..-11` and `x = +6..+10`)
  pbrBox(root, 5.0, 8.6, 18.0, cliffB, -7.6, 4.2, -1.0, { ry: 0.14, radius: 0.25 });
  pbrBox(root, 5.2, 9.2, 18.0, cliffA, 7.4, 4.4, -1.5, { ry: -0.12, radius: 0.25 });

  // Visible exposed gold vein glinting on the cliff rock face near mine entrance!
  const veinGold = pbrGold("#f6c536", 0.18);
  for (const [vx, vy, vz, sc] of [[-1.6, 1.35, -5.0, 0.12], [-1.45, 1.52, -4.96, 0.09], [-1.72, 1.18, -5.04, 0.08]] as const) {
    const nug = new THREE.Mesh(new THREE.DodecahedronGeometry(sc, 0), veinGold);
    nug.position.set(vx, vy, vz);
    nug.castShadow = true;
    root.add(nug);
  }

  // 3. Hero Mine Tunnel Portal (`z = -4.9`) + flanking boulders & pines
  addMineTunnelPortal(root, -0.35, 0.0, -4.85, 0.05, true);
  addBoulderCluster(root, -2.9, -4.2, 1.3, "#7e766b", 1);
  addBoulderCluster(root, 1.7, -4.4, 1.15, "#726a5f", 2);
  addBoulderCluster(root, 2.5, -1.2, 0.85, "#7a7266", 3);
  addBoulderCluster(root, -3.4, 0.2, 0.9, "#6d655a", 4);
  addFoliageTree(root, -4.4, -3.6, { height: 4.8, leafColor: "#3b6b38", crownScale: 1.15, seed: 11 });
  addFoliageTree(root, 4.1, -4.1, { height: 5.2, leafColor: "#325c31", crownScale: 1.25, seed: 12 });
  addFoliageTree(root, -5.0, 2.2, { height: 4.3, leafColor: "#44783e", crownScale: 1.05, seed: 13 });

  // 4. Mining camp props, handcart, sluice box, glowing gold pan, pebbles & clutter
  addWoodenCart(root, -2.4, 0.0, -2.1, 0.42, false);
  addPickaxeProp(root, -1.65, 0.02, -3.2, 0.16, 0.4, -0.35, 1.0);
  addGoldPanProp(root, 1.35, 0.02, -1.15, true, 1.0);
  addBarrel(root, 1.45, -3.25, 0.95);
  addLabeledCrate(root, -3.0, 0.0, -3.15, [0.78, 0.65, 0.78], "ORE", "GOLD");
  addFloorClutter(root, 0, 0.02, -1.5, 7.5, 9.0, 34, 71, "pebbles");
  addFloorClutter(root, -0.4, 0.03, -2.6, 4.5, 5.0, 18, 72, "wood_chips");

  // Subtle gold sparkle spotlight near the discovery pan (`f=472..552`)
  const goldSpot = addPbrSpotLight(root, "#ffcf66", 3.6, 10, 1.5, 3.4, -0.8, 0.45, 0.9, -2.0, {
    angle: 0.55,
    penumbra: 0.75,
  });

  return {
    id: "mountain",
    root,
    update: (f) => {
      // Intensify warm spotlight when miners discover the gold nugget (`f=468..555`)
      const glowPulse = f >= 468 && f <= 560 ? 5.6 + Math.sin(f * 0.25) * 0.6 : 1.6;
      goldSpot.intensity = glowPulse;
    },
  };
}

function buildShopWorld(): WorldHandle {
  const root = new THREE.Group();

  // 1. Boomtown muddy road + plank veranda + open shop interior
  const roadMat = pbrWetGround("#564332", 201, [8, 8]);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(75, 75), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.receiveShadow = true;
  road.renderOrder = -2;
  root.add(road);

  const plankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#7a4e2c", "#54331a", 55, [5, 4]),
    roughness: 0.58,
    roughnessMap: makeRoughnessNoiseTex(202, 132, 0.3, [4, 4]),
  });
  const wallWoodMat = pbrStd("#ffffff", {
    map: texPlankFloor("#8c5c36", "#664022", 61, [4, 3]),
    roughness: 0.68,
  });
  const interiorPaper = pbrStd("#ffffff", {
    map: texWallpaperStripe("#4e6556", "#3d5144", "#d6b778", [4, 2]),
    roughness: 0.74,
  });
  const darkTimber = pbrLacquer("#462a17", { roughness: 0.54, clearcoat: 0.35 });

  // Porch & Interior Platform (`x: -4.2..+4.2, z: -6.4..+1.8`)
  const porchFloor = pbrBox(root, 8.6, 0.14, 8.2, plankMat, 0, 0.07, -2.3, { cast: false, radius: 0.025 });
  porchFloor.renderOrder = -2;
  // Step planks down to dirt street (`z = +1.95`)
  pbrBox(root, 4.4, 0.07, 0.42, plankMat, 0, 0.035, 1.98, { cast: false, radius: 0.015 });

  // 2. Shop Enclosure Walls (`z = -6.2` back, `x = ±3.9` side, roof ceiling at `y = 4.55`)
  pbrBox(root, 8.2, 4.55, 0.28, interiorPaper, 0, 2.38, -6.18, { radius: 0.04 });
  pbrBox(root, 8.4, 1.10, 0.34, wallWoodMat, 0, 0.68, -6.12, { radius: 0.03 });
  pbrBox(root, 0.32, 4.55, 5.1, wallWoodMat, -3.95, 2.38, -3.75, { radius: 0.04 });
  pbrBox(root, 0.32, 4.55, 5.1, wallWoodMat, 3.95, 2.38, -3.75, { radius: 0.04 });
  pbrBox(root, 8.6, 0.24, 5.4, darkTimber, 0, 4.68, -3.75, { cast: false, radius: 0.03 });

  // Front Storefront Framing Posts (`z = -1.25`) leaving a generous 5.2m wide open view inside!
  pbrBox(root, 1.45, 4.55, 0.30, wallWoodMat, -3.45, 2.38, -1.25, { radius: 0.03 });
  pbrBox(root, 1.45, 4.55, 0.30, wallWoodMat, 3.45, 2.38, -1.25, { radius: 0.03 });
  pbrBox(root, 8.4, 1.30, 0.34, wallWoodMat, 0, 4.18, -1.25, { radius: 0.03 });

  // Outer porch posts only (`x = ±3.75`) so center storefront view stays 100% unobstructed!
  for (const px of [-3.75, 3.75]) {
    pbrBox(root, 0.16, 3.25, 0.16, darkTimber, px, 1.75, 1.25, { radius: 0.025 });
  }
  addShopAwning(root, 0, 3.42, 0.18, 8.1, 2.8, 0, "#a8362a", "#f1e4c9");

  // Glowing Emissive Wooden Storefront Sign `"SHOVELS & GEAR"` hung slightly crooked (-1.6°)
  const signTex = makeCanvasTex(512, 160, (c, w, h) => {
    c.fillStyle = "#3a2112";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d9a23b";
    c.lineWidth = 8;
    c.strokeRect(10, 10, w - 20, h - 20);
    c.fillStyle = "#ffe5a3";
    c.font = "900 54px Georgia, serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText("SHOVELS & GEAR", w / 2, h / 2 - 6);
    c.fillStyle = "#e6b85c";
    c.font = "700 22px sans-serif";
    c.fillText("BOOMTOWN OUTFITTERS", w / 2, h / 2 + 44);
  });
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(3.55, 1.05, 0.10),
    pbrEmissiveSign(signTex, "#ffca6a", 0.58),
  );
  signMesh.position.set(0, 4.15, -1.04);
  signMesh.rotation.z = THREE.MathUtils.degToRad(-1.4);
  signMesh.castShadow = true;
  root.add(signMesh);

  // Adjacent Boomtown Frontier Buildings closing left & right horizon cleanly
  const adjA = pbrStd("#5a4536", { roughness: 0.85 });
  const adjB = pbrStd("#6b5642", { roughness: 0.84 });
  pbrBox(root, 5.2, 5.4, 5.5, adjA, -7.2, 2.7, -3.5, { radius: 0.06 });
  pbrBox(root, 5.2, 6.0, 5.5, adjB, 7.2, 3.0, -3.5, { radius: 0.06 });
  addTimberFence(root, -8.8, 2.4, -3.8, 2.4, 4, 0.95);
  addTimberFence(root, 3.8, 2.4, 8.8, 2.4, 4, 0.95);
  addFoliageTree(root, -6.6, 5.0, { height: 4.8, leafColor: "#48743c", crownScale: 1.2, seed: 21 });
  addFoliageTree(root, 6.5, 4.5, { height: 4.6, leafColor: "#3f6938", crownScale: 1.15, seed: 22 });
  addCatenaryWire(root, [-3.6, 3.5, 1.25], [-7.2, 4.2, -0.5], 0.35);
  addCatenaryWire(root, [3.6, 3.5, 1.25], [7.2, 4.4, -0.5], 0.35);

  // 3. Interior Hero Props & Clutter: Counter, Shaped Cot, Crooked Frames, Sconces, Pendant Spot
  addOutfittersCounter(root, -0.45, 0.14, -3.15, 0.02);
  const lampGroup = addPendantLamp(root, -0.45, 4.55, 3.30, -3.15, "#ffcf7a", 1.5, 8);
  void lampGroup;
  const shopSpot = addPbrSpotLight(root, "#ffcf86", 4.4, 9.5, -0.45, 3.35, -3.10, -0.45, 0.85, -3.15, {
    angle: 0.72,
    penumbra: 0.75,
    castShadow: true,
  });
  // Shaped cot on right back corner (`x = +2.25, z = -4.65`, cot top = `0.14 + 0.50 = 0.64` or resting at `y=0` in interior -> put at `y=0.0`? Wait: `SURFACES.cot = 0.50`! Place cot on `y=0` alcove or offset `0.0` so `anchor: "cot"` aligns at `0.50`!)
  addShapedCot(root, 2.25, 0.0, -4.65, -0.08, "#7c4732");
  const cotSpot = addPbrSpotLight(root, "#ffbe6b", 3.2, 7.5, 2.15, 2.65, -4.45, 2.25, 0.55, -4.65, {
    angle: 0.65,
    penumbra: 0.78,
  });
  addLabeledCrate(root, 1.22, 0.14, -5.25, [0.55, 0.55, 0.55], "IRON", "TOOLS");
  addPbrPointLight(root, "#ffb65c", 1.8, 4.5, 1.22, 0.95, -5.25, 1.5);
  addWallSconce(root, -3.72, 2.45, -3.3, Math.PI / 2, "#ffbe68", 1.15, 6.5);
  addWallSconce(root, 3.72, 2.45, -3.3, -Math.PI / 2, "#ffbe68", 1.15, 6.5);

  // Crooked framed price board & mining claim map on back shop wall (real crooked imperfection!)
  addCrookedFrame(root, -1.7, 2.55, -5.98, 1.45, 0.98, 0, -2.6, (c, w, h) => {
    c.fillStyle = "#2b303a"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#f2dfb8"; c.font = "bold 46px Georgia, serif"; c.textAlign = "center";
    c.fillText("PRICE LIST", w / 2, h * 0.26);
    c.font = "bold 30px sans-serif"; c.fillStyle = "#ffd66b";
    c.fillText("SHOVEL .... $5", w / 2, h * 0.50);
    c.fillText("BOOTS ..... $8", w / 2, h * 0.68);
    c.fillText("ROPES ..... $4", w / 2, h * 0.86);
  });
  addCrookedFrame(root, 1.15, 2.45, -5.98, 1.25, 0.88, 0, 2.1, (c, w, h) => {
    c.fillStyle = "#e8d8b6"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#7a4424"; c.lineWidth = 6;
    c.beginPath(); c.moveTo(40, h * 0.7); c.quadraticCurveTo(w * 0.45, h * 0.2, w - 50, h * 0.35); c.stroke();
    c.fillStyle = "#9e2b20"; c.font = "bold 36px Georgia, serif"; c.textAlign = "center";
    c.fillText("GOLD CREEK CLAIM", w / 2, 54);
    c.fillText("X", w - 95, h * 0.38);
  });

  // 4. Shovel Racks (Dynamic: Full before sellout -> progressively sold out after `f=698`!)
  const shovelRackMat = pbrLacquer("#5a351c", { roughness: 0.56 });
  pbrBox(root, 2.35, 0.12, 0.42, shovelRackMat, -2.4, 0.22, 0.65, { radius: 0.02 });
  pbrBox(root, 2.35, 0.12, 0.22, shovelRackMat, -2.4, 1.12, 0.52, { radius: 0.02 });
  pbrBox(root, 0.12, 1.25, 0.32, shovelRackMat, -3.52, 0.72, 0.60, { radius: 0.02 });
  pbrBox(root, 0.12, 1.25, 0.32, shovelRackMat, -1.28, 0.72, 0.60, { radius: 0.02 });

  const porchShovels: THREE.Group[] = [];
  for (let i = 0; i < 8; i++) {
    const sh = addShovelProp(root, -3.32 + i * 0.26, 0.24, 0.62, -0.14, (i % 3 - 1) * 0.08, (i % 2 - 0.5) * 0.04, 1.0);
    porchShovels.push(sh);
  }
  const interiorShovels: THREE.Group[] = [];
  for (let i = 0; i < 6; i++) {
    const sh = addShovelProp(root, -3.4 + i * 0.26, 0.24, -4.85, -0.12, 0.1 * (i % 2), 0, 1.0);
    interiorShovels.push(sh);
  }
  const cartGroup = addWoodenCart(root, 2.65, 0.02, 2.05, -0.55, true);
  void cartGroup;

  // Dynamic Expansion Stock (open slatted boot & rope shelves + pickaxes appear cleanly from `f >= 755`!)
  const expandStock = new THREE.Group();
  pbrBox(expandStock, 1.95, 0.07, 0.52, shovelRackMat, 2.35, 0.94, -0.25, { radius: 0.02 });
  pbrBox(expandStock, 1.95, 0.07, 0.52, shovelRackMat, 2.35, 1.62, -0.25, { radius: 0.02 });
  for (const sx of [1.44, 3.26]) {
    pbrBox(expandStock, 0.08, 1.56, 0.44, shovelRackMat, sx, 0.92, -0.25, { radius: 0.02 });
  }
  for (let i = 0; i < 3; i++) {
    addBootPair(expandStock, 1.72 + i * 0.58, 1.00, -0.22, (i - 1) * 0.18, 1.05, i === 1 ? "#8b4a26" : "#5e361c");
    addBootPair(expandStock, 1.78 + i * 0.55, 1.70, -0.24, (i - 1) * 0.22, 0.95, "#724322");
  }
  addRopeCoil(expandStock, 1.75, 0.16, 0.68, 1.15, 4);
  addRopeCoil(expandStock, 2.45, 0.16, 0.85, 1.05, 3);
  addPickaxeProp(expandStock, 3.25, 0.20, 0.45, -0.18, -0.3, 0.12, 1.05);
  addPickaxeProp(expandStock, 3.45, 0.20, 0.62, -0.15, -0.1, -0.08, 1.05);
  root.add(expandStock);

  // Subtle exterior clutter: barrels, crates, mud scuffs & wood chips
  addBarrel(root, -3.55, -0.35, 1.0);
  addBarrel(root, -3.45, 1.65, 0.92);
  addLabeledCrate(root, 3.25, 0.14, -1.85, [0.85, 0.72, 0.85], "TOOLS", "GEAR");
  addFloorClutter(root, 0, 0.142, -2.0, 6.2, 6.2, 24, 88, "wood_chips");
  addFloorClutter(root, 0, 0.005, 3.5, 9.0, 4.5, 28, 89, "dust_scuffs");
  addFloorClutter(root, -0.5, 0.01, 2.8, 8.5, 4.0, 24, 90, "pebbles");

  return {
    id: "shop",
    root,
    update: (f) => {
      // Sellout animation on `"Within hours, every shovel was sold."` (`f=698..746`)
      const soldCount = f < 698 ? 0 : Math.min(8, Math.floor(((f - 698) / 44) * 8));
      porchShovels.forEach((sh, idx) => {
        sh.visible = idx >= soldCount;
      });
      interiorShovels.forEach((sh, idx) => {
        sh.visible = f < 706 || idx >= Math.min(6, Math.floor(((f - 706) / 36) * 6));
      });
      expandStock.visible = f >= 755;
      // Cot spotlight glows warmest when merchant sleeps inside (`f=375..472`)
      cotSpot.intensity = f >= 370 && f <= 475 ? 4.8 : 1.6;
      shopSpot.intensity = f >= 370 && f <= 475 ? 2.6 : 4.2;
    },
  };
}

export const GOLD_WORLDS: Record<string, () => WorldHandle> = {
  mountain: buildMountainWorld,
  shop: buildShopWorld,
};
