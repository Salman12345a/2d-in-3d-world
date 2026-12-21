/**
 * World 6 (`w6_cave`): Archaeological Excavation Pit -> Torchlit Ochre Cavern -> Mammoth-Ivory Flute.
 * Built continuously across Part 5 end (`f=1285..1668`) & entire Part 6 (`f=0..1555`) with 0 cuts!
 */
import * as THREE from "three";
import {
  KitBatch, lam, lamPhong, box, cyl, groundDisc, addHorizonHills,
  addForkedTree, addRivetedCrate, addBotanicalClump, addRockCluster,
  flagstoneHD, getKitMats,
} from "../shared/kit3d";
import { ctex, dryEarthHD } from "../shared/paint";
import type { WorldHandle } from "../shared/types";

const makeCaveMuralTex = () =>
  ctex("w6_cave_mural", 384, 256, (g) => {
    g.fillStyle = "#b58b68"; g.fillRect(0, 0, 384, 256);
    g.strokeStyle = "#8a422b"; g.lineWidth = 10; g.lineCap = "round";
    // Stylized prehistoric mammoth ochre silhouette + spear & sun spiral
    g.fillStyle = "#943c24";
    g.beginPath(); g.ellipse(210, 145, 62, 46, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(142, 130, 32, 30, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(118, 135); g.quadraticCurveTo(92, 185, 128, 200); g.stroke();
    for (const lx of [175, 198, 225, 246]) { g.beginPath(); g.moveTo(lx, 178); g.lineTo(lx, 212); g.stroke(); }
    g.strokeStyle = "#f2dec0"; g.lineWidth = 6;
    g.beginPath(); g.moveTo(125, 152); g.quadraticCurveTo(85, 145, 76, 112); g.stroke();
    g.beginPath(); g.arc(312, 72, 22, 0, Math.PI * 2); g.stroke();
  });

export type CaveRefs = {
  shells: THREE.Group[];
  necklaceArc: THREE.Group;
  fluteGlow: THREE.PointLight;
  torchLights: THREE.PointLight[];
  torchFlames: THREE.Mesh[];
  stars: THREE.Points;
};

const makeShellGroup = (hole: boolean): THREE.Group => {
  const g = new THREE.Group();
  const sMat = lamPhong("w6_shell", () => ({ color: "#fff2d8", shininess: 48 }));
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.05, 12), sMat);
  g.add(rim);
  if (hole) {
    const holeM = lam("w6_shell_hole", () => ({ color: "#3b232a" }));
    cyl(g, 0.042, 0.042, 0.065, holeM, 0, 0, 0.02, 0, 0, 10);
  }
  return g;
};

export function buildCaveWorld(): WorldHandle & { refs: CaveRefs } {
  const root = new THREE.Group();
  const km = getKitMats();

  const earthTex = dryEarthHD().clone();
  earthTex.repeat.set(24, 24); earthTex.needsUpdate = true;
  groundDisc(root, 140, lam("w6_ground", () => ({ map: earthTex, color: "#bfa98c" })), 0);
  addHorizonHills(root, "#7a6875", 108, 0.36, 14, 79);

  // ---- Zone 1: Sunlit Archaeological Dig Pit (`x:-4..4, z:2..10, y=0`) ----
  const frameM = lam("w6_wood", () => ({ color: "#754d2d" }));
  const ropeM = lam("w6_string", () => ({ color: "#e8dec6" }));
  for (const sx of [-3.4, 3.4]) for (const sz of [3.2, 8.8]) cyl(root, 0.07, 0.08, 2.8, frameM, sx, 1.4, sz, 0, 0, 8);
  box(root, 7.2, 0.08, 6.0, lam("w6_tarp", () => ({ color: "#decba7" })), 0, 2.85, 6.0);
  // Crisp archaeological excavation grid strings above soft dig pit mound
  for (const gx of [-2.4, -0.8, 0.8, 2.4]) box(root, 0.025, 0.025, 4.4, ropeM, gx, 0.18, 6.0);
  for (const gz of [4.2, 5.4, 6.6, 7.8]) box(root, 5.0, 0.025, 0.025, ropeM, 0, 0.18, gz);
  box(root, 4.6, 0.12, 3.8, lam("w6_pit_sand", () => ({ color: "#b58b5c" })), 0, 0.06, 6.0);
  // Wooden field soil-sifting screen beside dig + desert scrub & stone scatter
  box(root, 1.05, 0.08, 0.85, frameM, 2.6, 0.72, 7.6, 0.12, 0.4, 0);
  for (const [lx, lz] of [[2.15, 7.25], [3.05, 7.25], [2.15, 7.95], [3.05, 7.95]] as const) {
    cyl(root, 0.03, 0.035, 0.76, frameM, lx, 0.38, lz, 0, 0, 6);
  }
  addRockCluster(root, -4.6, 0, 7.6, "#8c7a66", 1.15);
  addRockCluster(root, 4.6, 0, 3.4, "#8c7a66", 1.05);
  addBotanicalClump(root, -5.2, 0, 4.4, "#6f8748", "#90aa5e", 1.05, false);
  addBotanicalClump(root, 5.4, 0, 8.2, "#6f8748", "#90aa5e", 1.1, false);
  const kb = new KitBatch();
  addRivetedCrate(kb, km, [-3.2, 0, 4.6], { yaw: 0.4, size: 0.9, label: "FINDS" });
  addRivetedCrate(kb, km, [3.2, 0, 4.8], { yaw: -0.35, size: 0.85, label: "TOOLS" });

  // Three perforated seashells emerging progressively in Part 6 (`f=20..360`)
  const shells: THREE.Group[] = [];
  for (const [sx, sz] of [[-0.55, 6.2], [0.22, 6.0], [0.85, 6.35]] as const) {
    const sh = makeShellGroup(true);
    sh.position.set(sx, 0.12, sz);
    sh.rotation.x = -0.35;
    root.add(sh);
    shells.push(sh);
  }

  // Beaded perforated-shell ornament necklace lifted into light (`f=430..670`)
  const necklaceArc = new THREE.Group();
  necklaceArc.position.set(0.15, 0.92, 6.05);
  for (let i = -3; i <= 3; i++) {
    const sh = makeShellGroup(true);
    sh.scale.setScalar(0.68);
    sh.position.set(i * 0.22, -Math.cos(i * 0.35) * 0.28 + 0.25, 0);
    sh.rotation.x = Math.PI / 2;
    necklaceArc.add(sh);
  }
  necklaceArc.visible = false;
  root.add(necklaceArc);

  // ---- Zone 2: Wide Stone Cavern Threshold (`z: 2 .. -7`, flush at y=0.0 so groundDisc NEVER clips!) ----
  const flagTex = flagstoneHD("w6_flag", { baseHex: "#9c8a72", mortarHex: "#695c4e", repeat: [2, 2] });
  const stepMat = lam("w6_step", () => ({ map: flagTex }));
  for (let s = 0; s < 5; s++) {
    box(root, 5.2, 0.14, 1.45, stepMat, 0, 0.04, 1.5 - s * 1.4);
  }

  // ---- Zone 3: Torchlit Sandstone Mammoth-Ivory Cavern (`z: -6 .. -25, y=0.05` above ground!) ----
  box(root, 12.5, 0.20, 20.0, stepMat, 0, -0.04, -16.0);
  const rockM = lam("w6_cavern_rock", () => ({ color: "#7d604e" }));
  const rockLedgeM = lam("w6_cavern_ledge", () => ({ color: "#6e5444" }));
  const muralMat = lam("w6_ochre_mural", () => ({ map: makeCaveMuralTex() }));
  // 5 organic boulder-ribbed sandstone cavern arches + overhanging stalactites framing the vista cleanly!
  for (let a = 0; a < 5; a++) {
    const az = -7.2 - a * 3.8;
    box(root, 2.2, 6.2, 2.6, rockM, -4.8, 3.0, az);
    box(root, 2.2, 6.2, 2.6, rockM, 4.8, 3.0, az);
    box(root, 11.8, 1.9, 2.6, rockM, 0, 6.2, az);
    addRockCluster(root, -3.9, 0.0, az + 0.2, "#785c4b", 1.35);
    addRockCluster(root, 3.9, 0.0, az - 0.2, "#785c4b", 1.35);
    // Natural limestone stalactite cones along ceiling edges (above y=4.3 so center sightline is open)
    for (const sx of [-2.8, 2.75]) {
      const stal = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.95, 7), rockLedgeM); // allow-cone (limestone stalactite)
      stal.rotation.x = Math.PI;
      stal.position.set(sx, 4.85, az + (sx < 0 ? -0.3 : 0.35));
      root.add(stal);
    }
  }
  // Ochre Mammoth Cave Mural plaque on left cavern wall (`x=-3.65, z=-14.5`)
  box(root, 0.14, 1.85, 2.6, muralMat, -3.62, 1.95, -14.5);

  // Central Pedestal & Gleaming Carved Mammoth-Ivory Flute (`x=0, y=0.0, z=-16.0`)
  box(root, 1.45, 1.10, 1.45, lam("w6_pedestal", () => ({ color: "#9c8365" })), 0, 0.55, -16.0);
  const fluteM = lamPhong("w6_ivory", () => ({ color: "#fff4d9", shininess: 58 }));
  const flute = cyl(root, 0.055, 0.072, 1.05, fluteM, 0, 1.24, -16.0, 0, Math.PI / 2 - 0.18, 12);
  flute.castShadow = true;
  const holeM = lam("w6_flute_hole", () => ({ color: "#3b232a" }));
  for (const hx of [-0.24, -0.08, 0.08, 0.24]) {
    cyl(root, 0.022, 0.022, 0.13, holeM, hx, 1.24 + hx * 0.18, -16.0, 0, 0, 8);
  }
  const fluteGlow = new THREE.PointLight("#ffbd66", 4.4, 12, 1.3);
  fluteGlow.position.set(0, 2.1, -15.5);
  root.add(fluteGlow);

  // Warm wrought-iron cavern wall sconces (`4` organic rounded flame orbs, zero sharp cone flames)
  const torchLights: THREE.PointLight[] = [];
  const torchFlames: THREE.Mesh[] = [];
  const ironM = lamPhong("w6_iron", () => ({ color: "#3c373d", shininess: 38 }));
  const auraMat = new THREE.MeshBasicMaterial({ color: "#ff9b38", transparent: true, opacity: 0.42 });
  const coreMat = new THREE.MeshBasicMaterial({ color: "#ffe596" });
  for (const [tx, tz] of [[-3.45, -10.5], [3.45, -10.5], [-3.45, -18.0], [3.45, -18.0]] as const) {
    const dir = tx < 0 ? 1 : -1;
    box(root, 0.44, 0.08, 0.10, ironM, tx + dir * 0.10, 1.82, tz);
    cyl(root, 0.16, 0.08, 0.22, ironM, tx + dir * 0.26, 1.94, tz, 0, 0, 10);
    const fm = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), coreMat);
    fm.position.set(tx + dir * 0.26, 2.14, tz);
    root.add(fm);
    const aura = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), auraMat);
    aura.position.copy(fm.position);
    root.add(aura);
    torchFlames.push(fm);
    const tl = new THREE.PointLight("#ff9838", 3.6, 10, 1.4);
    tl.position.set(fm.position.x, 2.45, tz);
    root.add(tl);
    torchLights.push(tl);
  }

  // Outside cavern trees + starry evening sky dome backdrop (`visible >= 1150`)
  [[-7.2, 6.0, 1.1], [7.4, 5.5, 1.15], [-7.5, -28.0, 1.2], [7.8, -28.5, 1.15]].forEach(([tx, tz, sc], idx) => {
    addForkedTree(kb, km, [tx, 0, tz], { height: 5.4 * sc, seed: 600 + idx });
  });
  kb.build(root, true);
  const starGeo = new THREE.BufferGeometry();
  const sPos = new Float32Array(180 * 3);
  for (let i = 0; i < 180; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = 60 + (i % 5) * 10;
    sPos[i * 3] = Math.cos(a) * r;
    sPos[i * 3 + 1] = 16 + (i % 9) * 3.5;
    sPos[i * 3 + 2] = -30 + Math.sin(a) * r;
  }
  starGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: "#fff7db", size: 0.45 }));
  stars.visible = false;
  root.add(stars);

  return {
    id: "w6_cave",
    root,
    refs: { shells, necklaceArc, fluteGlow, torchLights, torchFlames, stars },
    update: (f: number, _tot: number, specId: string) => {
      const t = f / 30;
      const flick = 0.9 + 0.12 * Math.sin(t * 11.4) + 0.05 * Math.cos(t * 17.1);
      fluteGlow.intensity = 4.4 * flick;
      torchLights.forEach((tl, idx) => { tl.intensity = 3.5 * (0.9 + 0.14 * Math.sin(t * 9.8 + idx)); });
      torchFlames.forEach((fm, idx) => { fm.scale.setScalar(0.92 + 0.14 * Math.cos(t * 12 + idx)); });

      if (specId === "part_06") {
        // Shells #1, #2, #3 rise cleanly out of brushed sand (`f=25`, `f=200`, `f=260`)
        const starts = [18, 196, 256];
        shells.forEach((sh, i) => {
          const p = Math.max(0, Math.min(1, (f - starts[i]) / 24));
          sh.visible = p > 0.02 && f < 430;
          sh.scale.setScalar(0.15 + 1.05 * p);
          sh.position.y = 0.10 + 0.35 * p;
        });
        necklaceArc.visible = f >= 425 && f < 720;
        if (necklaceArc.visible) necklaceArc.rotation.y = Math.sin(t * 1.4) * 0.25;
        stars.visible = f >= 1140;
      } else {
        shells.forEach((sh, i) => { sh.visible = i === 0; sh.scale.setScalar(0.7); });
        necklaceArc.visible = false;
        stars.visible = false;
      }
    },
  };
}
