/**
 * Sculpted Soft-PBR Hero Story Props for "Milo & the Five Kingdoms"
 * (`src/longform/kingdom/shared/hero_props.ts`).
 * Builds the leaning farm cart, Soft-PBR donkey, spoked oak wheel,
 * cracked stone arch bridge, royal petition dais, and stitched wheat pouch.
 */
import * as THREE from "three";
import {
  makeCanvasTex,
  makeRoughnessNoiseTex,
  pbrBox,
  pbrBrass,
  pbrCyl,
  pbrFabric,
  pbrGold,
  pbrLacquer,
  pbrStd,
} from "../../pbr_base/pbr_kit";
import { texCobbleStone, texPlankFloor } from "../../rich_vs_poor/shared/ref_props";

export function addCartWheel(parent: THREE.Object3D, x: number, y: number, z: number, radius = 0.42, rimDark = "#4f321e"): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const wood = pbrLacquer(rimDark, { roughness: 0.56 });
  const iron = pbrBrass("#3e3a38", 0.48);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.055, 12, 24), wood);
  rim.rotation.y = Math.PI / 2;
  rim.castShadow = true;
  g.add(rim);

  const band = new THREE.Mesh(new THREE.TorusGeometry(radius + 0.032, 0.022, 8, 24), iron);
  band.rotation.y = Math.PI / 2;
  g.add(band);

  pbrCyl(g, 0.09, 0.09, 0.14, iron, 0, 0, 0, { rz: Math.PI / 2 });
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, radius * 1.88, 8), wood);
    spoke.rotation.x = a;
    spoke.castShadow = true;
    g.add(spoke);
  }
  parent.add(g);
  return g;
}

export function addMiloCart(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  crooked = true,
  ry = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;

  const plankMat = pbrStd("#ffffff", {
    map: texPlankFloor("#875934", "#5c391e", 17, [3, 2]),
    roughness: 0.62,
  });
  const darkWood = pbrLacquer("#4d2f1a", { roughness: 0.54 });
  const burlap = pbrFabric("#9c7a4c", { sheenColor: "#b89668", roughness: 0.94 });

  // Wheels (`left` slightly smaller/tilted when crooked!)
  addCartWheel(g, -0.78, crooked ? 0.34 : 0.42, 0, crooked ? 0.34 : 0.42);
  addCartWheel(g, 0.78, 0.42, 0, 0.42);

  // Axle
  pbrCyl(g, 0.045, 0.045, 1.62, darkWood, 0, crooked ? 0.38 : 0.42, 0, { rz: Math.PI / 2 });

  // Tilted bed & grain sacks
  const bed = new THREE.Group();
  bed.position.set(0, crooked ? 0.42 : 0.46, 0);
  bed.rotation.z = crooked ? 0.14 : 0; // leans distinctly left!
  pbrBox(bed, 1.38, 0.12, 2.05, plankMat, 0, 0, 0, { radius: 0.02 });
  pbrBox(bed, 0.10, 0.56, 2.05, plankMat, -0.64, 0.32, 0, { radius: 0.02 });
  pbrBox(bed, 0.10, 0.56, 2.05, plankMat, 0.64, 0.32, 0, { radius: 0.02 });
  pbrBox(bed, 1.36, 0.56, 0.10, plankMat, 0, 0.32, -0.98, { radius: 0.02 });
  // Pull shafts forward (`+z`)
  pbrBox(bed, 0.08, 0.08, 1.25, darkWood, -0.36, -0.02, 1.52, { rx: 0.06, radius: 0.015 });
  pbrBox(bed, 0.08, 0.08, 1.25, darkWood, 0.36, -0.02, 1.52, { rx: 0.06, radius: 0.015 });

  // Tied wheat sacks inside bed
  for (const [sx, sy, sz, rx] of [
    [-0.24, 0.28, -0.35, 0.15],
    [0.24, 0.28, -0.28, -0.12],
    [-0.12, 0.28, 0.32, 0.08],
    [0.08, 0.56, -0.15, 0.20],
  ] as const) {
    const sack = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), burlap);
    sack.scale.set(1.0, 0.78, 1.28);
    sack.position.set(sx, sy, sz);
    sack.rotation.y = rx;
    sack.castShadow = true;
    bed.add(sack);
  }
  g.add(bed);
  parent.add(g);
  return g;
}

export function addDonkey(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;

  const coat = pbrFabric("#7b716b", { sheenColor: "#a49a94", roughness: 0.90 });
  const muzzle = pbrFabric("#c9b9aa", { sheenColor: "#dfd2c5", roughness: 0.90 });
  const dark = pbrStd("#2c2524", { roughness: 0.8 });
  const eyeW = pbrStd("#e8e2d8", { roughness: 0.4 });

  // Rounded barrel torso + neck + head
  pbrBox(g, 0.52, 0.52, 1.02, coat, 0, 0.74, 0, { radius: 0.18 });
  pbrBox(g, 0.26, 0.48, 0.28, coat, 0, 1.08, 0.42, { rx: 0.36, radius: 0.09 });
  pbrBox(g, 0.28, 0.26, 0.36, coat, 0, 1.28, 0.56, { rx: 0.20, radius: 0.09 });
  pbrBox(g, 0.22, 0.18, 0.24, muzzle, 0, 1.21, 0.76, { radius: 0.07 });

  // Tall donkey ears (`slightly asymmetrical charm`)
  pbrBox(g, 0.06, 0.28, 0.09, coat, -0.10, 1.49, 0.48, { rz: 0.22, rx: -0.1, radius: 0.025 });
  pbrBox(g, 0.06, 0.28, 0.09, coat, 0.10, 1.49, 0.48, { rz: -0.22, rx: -0.1, radius: 0.025 });

  // Eyes
  for (const ex of [-0.145, 0.145]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), eyeW);
    ew.position.set(ex, 1.32, 0.62);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(0.020, 8, 8), dark);
    pu.position.set(ex * 1.08, 1.32, 0.64);
    g.add(ew, pu);
  }

  // 4 Legs + hooves
  for (const [lx, lz] of [
    [-0.17, 0.34],
    [0.17, 0.34],
    [-0.17, -0.34],
    [0.17, -0.34],
  ] as const) {
    pbrCyl(g, 0.055, 0.045, 0.50, coat, lx, 0.27, lz);
    pbrCyl(g, 0.052, 0.056, 0.08, dark, lx, 0.04, lz);
  }
  // Swishing tail
  pbrBox(g, 0.05, 0.36, 0.05, dark, 0, 0.68, -0.54, { rx: 0.35, radius: 0.02 });

  parent.add(g);
  return g;
}

export function addStoneArchBridge(parent: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  const cobbleMat = pbrStd("#ffffff", {
    map: texCobbleStone("#7f786d", "#4f4940", 19, [8, 4]),
    roughness: 0.70,
    roughnessMap: makeRoughnessNoiseTex(511, 142, 0.36, [4, 4]),
  });
  const graniteMat = pbrStd("#716b62", {
    roughness: 0.82,
    roughnessMap: makeRoughnessNoiseTex(512, 152, 0.38, [4, 4]),
  });
  const darkCrack = pbrStd("#221e1b", { roughness: 0.92 });

  // Bridge road deck (`x: -7..+7`, top `y = 0.14`, wide enough for carts & horses!)
  const deck = pbrBox(g, 14.5, 0.42, 4.8, cobbleMat, 0, -0.07, 0, { cast: false, radius: 0.03 });
  deck.renderOrder = -2;

  // Low stone parapets (`z = -2.25` and `z = +2.25`, height `0.62 m` so characters stay well above rails!)
  pbrBox(g, 14.2, 0.62, 0.34, graniteMat, 0, 0.44, -2.25, { radius: 0.04 });
  pbrBox(g, 14.2, 0.62, 0.34, graniteMat, 0, 0.44, 2.25, { radius: 0.04 });
  for (const px of [-6.4, -3.2, 0.0, 3.2, 6.4]) {
    pbrBox(g, 0.50, 0.84, 0.48, graniteMat, px, 0.54, -2.25, { radius: 0.04 });
    pbrBox(g, 0.50, 0.84, 0.48, graniteMat, px, 0.54, 2.25, { radius: 0.04 });
  }

  // Arched stone ribs & submerged river piers descending to y = -3.8
  for (const px of [-5.2, 0.0, 5.2]) {
    pbrBox(g, 1.45, 3.6, 5.2, graniteMat, px, -1.9, 0, { radius: 0.08 });
  }
  // Visible structural cracks under the middle arch (`Seen the cracks under the middle arch?`)
  pbrBox(g, 0.14, 1.15, 0.12, darkCrack, 0.18, -0.78, 2.52, { rz: 0.32 });
  pbrBox(g, 0.10, 0.85, 0.12, darkCrack, -0.22, -0.95, 2.52, { rz: -0.24 });

  parent.add(g);
  return g;
}

export function addRoyalDais(parent: THREE.Object3D, x: number, y: number, z: number, ry = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const stone = pbrStd("#8c8273", { roughness: 0.78 });
  const carpet = pbrFabric("#9c2330", { sheenColor: "#6e1520", roughness: 0.92 });
  const gold = pbrGold("#e2b444", 0.28);
  const oak = pbrLacquer("#53321d", { roughness: 0.48 });

  pbrBox(g, 4.4, 0.28, 3.4, stone, 0, 0.14, 0, { cast: false, radius: 0.03 });
  pbrBox(g, 3.6, 0.26, 2.7, stone, 0, 0.41, -0.1, { cast: false, radius: 0.03 });
  // Royal crimson carpet (`y = 0.55` aligns nicely with `SURFACES.porch` or stepped podium!)
  pbrBox(g, 2.2, 0.04, 3.1, carpet, 0, 0.55, 0.2, { cast: false, radius: 0.01 });

  // King's oak writing podium with brass inkwell & petition parchment
  pbrBox(g, 1.55, 0.82, 0.72, oak, 0, 0.95, 0.55, { radius: 0.03 });
  pbrBox(g, 1.62, 0.06, 0.78, gold, 0, 1.36, 0.55, { radius: 0.02 });
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.64, 0.02, 0.46),
    pbrStd("#e5d7b8", { roughness: 0.85 }),
  );
  paper.position.set(-0.15, 1.40, 0.56);
  paper.rotation.y = 0.12;
  g.add(paper);
  pbrCyl(g, 0.07, 0.08, 0.12, gold, 0.36, 1.44, 0.52);

  parent.add(g);
  return g;
}

export function addPetitionSign(parent: THREE.Object3D, x: number, y: number, z: number, title: string, line2: string): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const darkWood = pbrLacquer("#4a2d1b", { roughness: 0.5 });
  const tex = makeCanvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#dfd0b0";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#7a4e26";
    c.lineWidth = 10;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = "#8a221d";
    c.font = "bold 46px Georgia, serif";
    c.textAlign = "center";
    c.fillText(title, w / 2, 92);
    c.fillStyle = "#2b1f19";
    c.font = "bold 30px sans-serif";
    c.fillText(line2, w / 2, 165);
  });
  pbrBox(g, 0.10, 1.5, 0.10, darkWood, -0.75, 0.75, 0);
  pbrBox(g, 0.10, 1.5, 0.10, darkWood, 0.75, 0.75, 0);
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.92, 0.08), pbrStd("#ffffff", { map: tex, roughness: 0.7 }));
  board.position.set(0, 1.25, 0.04);
  board.castShadow = true;
  g.add(board);
  parent.add(g);
  return g;
}
