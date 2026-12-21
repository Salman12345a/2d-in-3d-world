/**
 * Modular Roblox-Style Soft-PBR World Kit (`src/channels/blocky/engine/world_kit.ts`).
 * Reuses pbrStd / pbrChrome / pbrBox / pbrCyl / makeCanvasTex from src/longform/pbr_base/pbr_kit.ts.
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeCanvasTex, makeRoughnessNoiseTex, pbrBox, pbrBrass, pbrChrome, pbrCyl, pbrStd } from "../../../longform/pbr_base/pbr_kit";
import { beveledPlanksHD, flagstoneHD } from "../../../shared/kit";

const texCache = new Map<string, THREE.Texture>();

function cachedTex(key: string, make: () => THREE.Texture): THREE.Texture {
  const hit = texCache.get(key);
  if (hit) return hit;
  const t = make();
  texCache.set(key, t);
  return t;
}

export function makeTileTex(
  baseHex = "#78c8e6",
  groutHex = "#b8e6f5",
  cells = 8,
  repeat: [number, number] = [6, 6],
): THREE.Texture {
  return cachedTex(`tile|${baseHex}|${groutHex}|${cells}|${repeat.join(",")}`, () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = baseHex;
        g.fillRect(0, 0, w, h);
        const step = w / cells;
        g.strokeStyle = groutHex;
        g.lineWidth = 3;
        for (let i = 0; i <= cells; i++) {
          const p = i * step;
          g.beginPath();
          g.moveTo(p, 0);
          g.lineTo(p, h);
          g.moveTo(0, p);
          g.lineTo(w, p);
          g.stroke();
        }
      },
      { repeat },
    ),
  );
}

export function makeCausticTex(): THREE.Texture {
  return cachedTex("caustics_grid", () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        g.clearRect(0, 0, w, h);
        // Deterministic organic cellular caustic web
        const pts: Array<[number, number]> = [
          [32, 42], [96, 28], [168, 48], [228, 34],
          [44, 118], [116, 98], [184, 122], [236, 108],
          [28, 194], [102, 180], [164, 206], [220, 186],
        ];
        g.strokeStyle = "rgba(220, 250, 255, 0.55)";
        g.lineWidth = 4.5;
        g.lineCap = "round";
        for (let i = 0; i < pts.length; i++) {
          for (let j = i + 1; j < pts.length; j++) {
            const dx = pts[i][0] - pts[j][0];
            const dy = pts[i][1] - pts[j][1];
            const d = Math.hypot(dx, dy);
            if (d < 92) {
              g.beginPath();
              g.moveTo(pts[i][0], pts[i][1]);
              g.quadraticCurveTo(
                (pts[i][0] + pts[j][0]) * 0.5 + ((i % 2 === 0 ? 1 : -1) * 8),
                (pts[i][1] + pts[j][1]) * 0.5 + ((j % 2 === 0 ? -1 : 1) * 8),
                pts[j][0],
                pts[j][1],
              );
              g.stroke();
            }
          }
        }
      },
      { repeat: [4, 4] },
    ),
  );
}

export function makeWindowGlassTex(): THREE.Texture {
  return cachedTex("window_glass", () =>
    makeCanvasTex(128, 128, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, "#7eb8e8");
      grad.addColorStop(0.55, "#b7ddf7");
      grad.addColorStop(1, "#e8f5ff");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      // Diagonal sky reflection slash
      g.fillStyle = "rgba(255,255,255,0.42)";
      g.beginPath();
      g.moveTo(w * 0.14, 0);
      g.lineTo(w * 0.36, 0);
      g.lineTo(0, h * 0.38);
      g.lineTo(0, h * 0.16);
      g.closePath();
      g.fill();
    }),
  );
}

export function makeSignTex(text: string, bg = "#b8362a", fg = "#ffffff"): THREE.Texture {
  return cachedTex(`sign|${text}|${bg}|${fg}`, () =>
    makeCanvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,0.85)";
      g.lineWidth = 8;
      g.strokeRect(8, 8, w - 16, h - 16);
      g.fillStyle = fg;
      let fs = 64;
      g.font = `900 ${fs}px 'Arial Black', sans-serif`;
      while (g.measureText(text).width > w - 44 && fs > 24) {
        fs -= 4;
        g.font = `900 ${fs}px 'Arial Black', sans-serif`;
      }
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(text, w * 0.5, h * 0.54);
    }),
  );
}

export function makeFenceTex(): THREE.Texture {
  return cachedTex("chain_fence", () =>
    makeCanvasTex(
      128,
      128,
      (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.strokeStyle = "rgba(185, 198, 210, 0.72)";
        g.lineWidth = 3;
        const step = 16;
        for (let x = -h; x < w + h; x += step) {
          g.beginPath();
          g.moveTo(x, 0);
          g.lineTo(x + h, h);
          g.moveTo(x + h, 0);
          g.lineTo(x, h);
          g.stroke();
        }
      },
      { repeat: [12, 3] },
    ),
  );
}

export function makeBrickTex(baseHex: string): THREE.Texture {
  return cachedTex(`brick|${baseHex}`, () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = baseHex;
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(0,0,0,0.06)";
        const rows = 8;
        const cols = 4;
        const rh = h / rows;
        const cw = w / cols;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (cw * 0.5);
          g.fillRect(0, r * rh, w, 2);
          for (let c = 0; c <= cols; c++) {
            g.fillRect((c * cw + off) % w, r * rh, 2, rh);
          }
        }
      },
      { repeat: [4, 2] },
    ),
  );
}

/** Fluffy 3D cloud ring whose material color can be updated for day vs storm moods. */
export function createCloudLayer(count = 16, radius = 65, baseY = 24): {
  group: THREE.Group;
  mat: THREE.MeshStandardMaterial;
  update: (frame: number, colorHex: string) => void;
} {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.92,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });
  const puffGeo = new THREE.SphereGeometry(1, 10, 8);
  const clouds: Array<{ node: THREE.Group; baseAngle: number; rad: number; speed: number; y: number }> = [];

  for (let i = 0; i < count; i++) {
    const cNode = new THREE.Group();
    const nPuffs = 4 + (i % 3);
    for (let p = 0; p < nPuffs; p++) {
      const m = new THREE.Mesh(puffGeo, mat);
      const px = (p - (nPuffs - 1) * 0.5) * 2.1;
      const py = p === 1 || p === 2 ? 0.55 : 0.0;
      const s = p === 1 || p === 2 ? 2.4 : 1.7;
      m.position.set(px, py, ((p * 7) % 3 - 1) * 0.8);
      m.scale.set(s * 1.25, s * 0.85, s);
      cNode.add(m);
    }
    const ang = (i / count) * Math.PI * 2;
    const rad = radius + (i % 3) * 14;
    const y = baseY + ((i * 5) % 9);
    cNode.position.set(Math.cos(ang) * rad, y, Math.sin(ang) * rad);
    cNode.lookAt(0, y, 0);
    group.add(cNode);
    clouds.push({ node: cNode, baseAngle: ang, rad, speed: 0.0005 + (i % 4) * 0.00015, y });
  }

  return {
    group,
    mat,
    update: (frame, colorHex) => {
      mat.color.set(colorHex);
      for (const c of clouds) {
        const a = c.baseAngle + frame * c.speed;
        c.node.position.set(Math.cos(a) * c.rad, c.y, Math.sin(a) * c.rad);
        c.node.lookAt(0, c.y, 0);
      }
    },
  };
}

/** Classic Roblox lollipop puff tree. */
export function addBlockyTree(parent: THREE.Object3D, x: number, y: number, z: number, scale = 1, leafHex = "#5cab3d"): void {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.scale.setScalar(scale);

  const bark = pbrStd("#784c2a", { roughness: 0.82 });
  const leaf = pbrStd(leafHex, { roughness: 0.70 });
  pbrCyl(g, 0.24, 0.30, 2.4, bark, 0, 1.2, 0, { seg: 10 });

  const blobs: Array<[number, number, number, number]> = [
    [0, 3.05, 0, 1.22],
    [-0.68, 2.65, 0.32, 0.86],
    [0.68, 2.65, -0.25, 0.88],
    [0.12, 2.65, 0.65, 0.84],
    [-0.15, 3.65, -0.15, 0.86],
  ];
  const sGeo = new THREE.SphereGeometry(1, 14, 10);
  for (const [bx, by, bz, r] of blobs) {
    const m = new THREE.Mesh(sGeo, leaf);
    m.position.set(bx, by, bz);
    m.scale.set(r, r * 0.9, r);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
  parent.add(g);
}

/** Realistic 3D building with recessed dark window bays, protruding horizontal spandrels, vertical piers, cornice, and optional overgrown vines. */
export function addBlockyBuilding(
  parent: THREE.Object3D,
  opts: {
    x: number;
    y?: number;
    z: number;
    yaw?: number;
    w: number;
    h: number;
    d: number;
    wallColor: string;
    brick?: boolean;
    trimColor?: string;
    doorColor?: string;
    windowsX?: number;
    windowsY?: number;
    signText?: string;
    signBg?: string;
    signFg?: string;
    signSide?: "front" | "side";
    overgrown?: boolean;
    warmLitRatio?: number;
  },
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(opts.x, opts.y ?? 0, opts.z);
  g.rotation.y = opts.yaw ?? 0;

  const baseTex = opts.brick ? makeBrickTex(opts.wallColor) : makeWeatheredConcreteTex(opts.wallColor);
  const wallMat = pbrStd("#ffffff", {
    map: baseTex,
    roughness: 0.78,
    roughnessMap: makeRoughnessNoiseTex(19, 145, 0.4, [2, 2]),
  });
  const trimMat = pbrStd(opts.trimColor ?? "#999e9f", {
    map: makeWeatheredConcreteTex(opts.trimColor ?? "#999e9f"),
    roughness: 0.74,
  });
  const darkInteriorMat = pbrStd("#171b21", { roughness: 0.9 });
  const warmGlassMat = new THREE.MeshStandardMaterial({
    color: "#3f5366",
    emissive: "#ffcf82",
    emissiveIntensity: 0.42,
    roughness: 0.18,
    metalness: 0.2,
  });
  const coolGlassMat = new THREE.MeshPhysicalMaterial({
    color: "#293c4d",
    roughness: 0.16,
    metalness: 0.25,
    transparent: true,
    opacity: 0.72,
    envMapIntensity: 1.1,
  });
  const doorMat = pbrStd(opts.doorColor ?? "#7d3126", { roughness: 0.62 });

  // Recessed inner core (-0.28m inset from structural facade piers/spandrels!)
  pbrBox(g, opts.w - 0.36, opts.h - 0.2, opts.d - 0.36, darkInteriorMat, 0, opts.h * 0.5, 0);

  // Corner structural pillars
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      pbrBox(g, 0.56, opts.h + 0.15, 0.56, wallMat, sx * (opts.w * 0.5 - 0.20), opts.h * 0.5, sz * (opts.d * 0.5 - 0.20));
    }
  }
  // Roof slab & parapet rim + plinth base
  pbrBox(g, opts.w + 0.24, 0.42, opts.d + 0.24, wallMat, 0, opts.h + 0.12, 0);
  pbrBox(g, opts.w + 0.36, 0.24, opts.d + 0.36, trimMat, 0, opts.h + 0.34, 0);
  pbrBox(g, opts.w + 0.22, 0.38, opts.d + 0.22, trimMat, 0, 0.19, 0);

  const cols = opts.windowsX ?? Math.max(2, Math.round(opts.w / 2.8));
  const rows = opts.windowsY ?? Math.max(2, Math.round(opts.h / 2.8));
  const floorH = opts.h / rows;
  const bayW = (opts.w - 0.7) / cols;

  // Horizontal protruding floor spandrels around all 4 sides
  for (let r = 0; r <= rows; r++) {
    const sy = r === 0 ? 0.32 : r * floorH;
    const sh = r === rows ? 0.46 : 0.48;
    pbrBox(g, opts.w + 0.08, sh, opts.d + 0.08, wallMat, 0, sy, 0);
  }

  // Front (+Z) & Back (-Z) vertical structural piers + recessed window glass
  for (let c = 0; c <= cols; c++) {
    const px = -opts.w * 0.5 + 0.35 + c * bayW;
    pbrBox(g, 0.36, opts.h, 0.34, wallMat, px, opts.h * 0.5, opts.d * 0.5 - 0.12);
    pbrBox(g, 0.36, opts.h, 0.34, wallMat, px, opts.h * 0.5, -opts.d * 0.5 + 0.12);
  }
  for (let r = 0; r < rows; r++) {
    const wy = r * floorH + floorH * 0.52;
    for (let c = 0; c < cols; c++) {
      const wx = -opts.w * 0.5 + 0.35 + (c + 0.5) * bayW;
      if (r === 0 && Math.abs(wx) < 1.1) continue;
      const lit = ((r * 7 + c * 13) % 10) / 10 < (opts.warmLitRatio ?? 0.35);
      pbrBox(g, bayW - 0.32, floorH - 0.52, 0.06, lit ? warmGlassMat : coolGlassMat, wx, wy, opts.d * 0.5 - 0.22);
      // Recessed window sill ledge
      pbrBox(g, bayW - 0.28, 0.12, 0.22, trimMat, wx, r * floorH + 0.30, opts.d * 0.5 - 0.04);
    }
  }

  // Side (+X / -X) vertical piers & recessed glass
  const sideCols = Math.max(2, Math.round(opts.d / 3.0));
  const sBay = (opts.d - 0.7) / sideCols;
  for (let c = 0; c <= sideCols; c++) {
    const pz = -opts.d * 0.5 + 0.35 + c * sBay;
    pbrBox(g, 0.34, opts.h, 0.36, wallMat, opts.w * 0.5 - 0.12, opts.h * 0.5, pz);
    pbrBox(g, 0.34, opts.h, 0.36, wallMat, -opts.w * 0.5 + 0.12, opts.h * 0.5, pz);
  }
  for (let r = 0; r < rows; r++) {
    const wy = r * floorH + floorH * 0.52;
    for (let c = 0; c < sideCols; c++) {
      const wz = -opts.d * 0.5 + 0.35 + (c + 0.5) * sBay;
      const lit = ((r * 5 + c * 11) % 10) / 10 < (opts.warmLitRatio ?? 0.28);
      pbrBox(g, 0.06, floorH - 0.52, sBay - 0.32, lit ? warmGlassMat : coolGlassMat, opts.w * 0.5 - 0.22, wy, wz);
    }
  }

  // Front framed entry door
  pbrBox(g, 1.75, 2.55, 0.22, trimMat, 0, 1.28, opts.d * 0.5 - 0.08);
  pbrBox(g, 1.32, 2.30, 0.24, doorMat, 0, 1.18, opts.d * 0.5 - 0.05);

  // Optional clinging vine/moss foliage clusters on facade (matching Broken-Bridge-World-One-Take.mp4!)
  if (opts.overgrown !== false) {
    const vineMat = pbrStd("#4a6632", { roughness: 0.85 });
    const sGeo = new THREE.SphereGeometry(0.45, 8, 6);
    for (let i = 0; i < 4; i++) {
      const vx = ((i % 2 === 0 ? 1 : -1) * opts.w * 0.42);
      const vy = 1.4 + i * (opts.h * 0.22);
      for (let b = 0; b < 3; b++) {
        const m = new THREE.Mesh(sGeo, vineMat);
        m.position.set(vx + (b - 1) * 0.28, vy - b * 0.32, opts.d * 0.5 + 0.08);
        m.scale.set(0.85, 1.1, 0.7);
        g.add(m);
      }
    }
  }

  // Bold 3D roof signboard
  if (opts.signText) {
    const sMat = pbrStd("#ffffff", {
      map: makeSignTex(opts.signText, opts.signBg ?? "#8f2c22", opts.signFg ?? "#f5f2e6"),
      roughness: 0.46,
    });
    const sw = Math.min(opts.w * 0.75, 5.8);
    pbrBox(g, sw + 0.2, 1.40, 0.28, trimMat, 0, opts.h + 1.05, opts.d * 0.5 - 0.08);
    pbrBox(g, sw, 1.20, 0.32, sMat, 0, opts.h + 1.05, opts.d * 0.5 - 0.04);
  }

  parent.add(g);
  return g;
}

export function addChainLinkFence(
  parent: THREE.Object3D,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  height = 2.4,
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const g = new THREE.Group();
  g.position.set(x0, 0, z0);
  g.rotation.y = yaw;

  const metal = pbrChrome("#aeb9c4", 0.32);
  const meshMat = new THREE.MeshStandardMaterial({
    map: makeFenceTex(),
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.4,
    metalness: 0.6,
  });

  const posts = Math.max(2, Math.round(len / 3.2) + 1);
  for (let i = 0; i < posts; i++) {
    const pz = (i / (posts - 1)) * len;
    pbrCyl(g, 0.055, 0.055, height, metal, 0, height * 0.5, pz, { seg: 8 });
  }
  // Top rail
  pbrBox(g, 0.07, 0.07, len, metal, 0, height - 0.04, len * 0.5);
  // Wire panel
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(len, height - 0.15), meshMat);
  panel.rotation.y = Math.PI * 0.5;
  panel.position.set(0, height * 0.5, len * 0.5);
  g.add(panel);
  parent.add(g);
}

/** Swimming pool with tiled floor/walls, white coping deck, chrome ladder, lane buoys, and caustic toggle. */
export function addSwimmingPool(
  parent: THREE.Object3D,
  opts: { x: number; z: number; w?: number; d?: number; depth?: number; waterY?: number },
): {
  group: THREE.Group;
  waterMesh: THREE.Mesh;
  causticMesh: THREE.Mesh;
  setUnderwater: (isUnderwater: boolean, frame: number) => void;
} {
  const w = opts.w ?? 14;
  const d = opts.d ?? 18;
  const depth = opts.depth ?? 3.6;
  const waterY = opts.waterY ?? -0.25;
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);

  const tileMat = pbrStd("#ffffff", {
    map: makeTileTex("#72c8ea", "#b8e9fa", 8, [6, 6]),
    roughness: 0.35,
  });
  const copingMat = pbrStd("#eef2f6", { roughness: 0.45 });
  const laneStripeMat = pbrStd("#1d5f9e", { roughness: 0.42 });

  // Tiled pool basin floor & inner walls
  pbrBox(g, w, 0.25, d, tileMat, 0, -depth - 0.12, 0);
  pbrBox(g, 0.3, depth, d, tileMat, -w * 0.5 - 0.15, -depth * 0.5, 0);
  pbrBox(g, 0.3, depth, d, tileMat, w * 0.5 + 0.15, -depth * 0.5, 0);
  pbrBox(g, w + 0.6, depth, 0.3, tileMat, 0, -depth * 0.5, -d * 0.5 - 0.15);
  pbrBox(g, w + 0.6, depth, 0.3, tileMat, 0, -depth * 0.5, d * 0.5 + 0.15);

  // Dark blue lane stripes on pool floor
  for (const lx of [-w * 0.28, 0, w * 0.28]) {
    pbrBox(g, 0.42, 0.02, d * 0.85, laneStripeMat, lx, -depth + 0.02, 0);
  }

  // White coping border around top rim
  const rimW = 0.72;
  pbrBox(g, w + rimW * 2, 0.22, rimW, copingMat, 0, 0.05, -d * 0.5 - rimW * 0.5);
  pbrBox(g, w + rimW * 2, 0.22, rimW, copingMat, 0, 0.05, d * 0.5 + rimW * 0.5);
  pbrBox(g, rimW, 0.22, d, copingMat, -w * 0.5 - rimW * 0.5, 0.05, 0);
  pbrBox(g, rimW, 0.22, d, copingMat, w * 0.5 + rimW * 0.5, 0.05, 0);

  // Chrome pool ladder on left/back edge
  const chrome = pbrChrome("#dfe6ef", 0.18);
  const lx = -w * 0.5 + 0.12;
  const lz = -d * 0.26;
  for (const zOff of [-0.42, 0.42]) {
    pbrCyl(g, 0.045, 0.045, depth + 0.9, chrome, lx, -depth * 0.5 + 0.45, lz + zOff, { seg: 10 });
    pbrBox(g, 0.52, 0.09, 0.09, chrome, lx - 0.24, 0.88, lz + zOff);
  }
  for (let r = 1; r <= 3; r++) {
    pbrBox(g, 0.08, 0.06, 0.84, chrome, lx + 0.02, -r * 0.78, lz);
  }

  // Floating red/white/blue lane divider ropes
  const buoyColors = [
    pbrStd("#d63a3a", { roughness: 0.4 }),
    pbrStd("#f5f7fa", { roughness: 0.4 }),
    pbrStd("#2864b8", { roughness: 0.4 }),
  ];
  const bGeo = new THREE.CapsuleGeometry(0.085, 0.22, 4, 8);
  bGeo.rotateX(Math.PI * 0.5);
  for (const bx of [-w * 0.25, w * 0.25]) {
    for (let bz = -d * 0.45; bz <= d * 0.45; bz += 0.46) {
      const idx = Math.abs(Math.round(bz / 0.46)) % 3;
      const buoy = new THREE.Mesh(bGeo, buoyColors[idx]);
      buoy.position.set(bx, waterY + 0.02, bz);
      g.add(buoy);
    }
  }

  // Translucent top water surface
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: "#52c6f0",
    roughness: 0.16,
    metalness: 0.0,
    transparent: true,
    opacity: 0.58,
    transmission: 0.15,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), waterMat);
  waterMesh.rotation.x = -Math.PI * 0.5;
  waterMesh.position.y = waterY;
  g.add(waterMesh);

  // Underwater animated caustic overlay plane just above pool floor
  const causticTex = makeCausticTex();
  const causticMat = new THREE.MeshBasicMaterial({
    map: causticTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const causticMesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, d - 0.2), causticMat);
  causticMesh.rotation.x = -Math.PI * 0.5;
  causticMesh.position.y = -depth + 0.05;
  g.add(causticMesh);

  parent.add(g);
  return {
    group: g,
    waterMesh,
    causticMesh,
    setUnderwater: (isUnderwater, frame) => {
      causticMat.opacity = isUnderwater ? 0.42 : 0.08;
      causticTex.offset.set(frame * 0.004, frame * 0.003);
      waterMat.opacity = isUnderwater ? 0.38 : 0.58;
    },
  };
}

/** Stacked colorful folded towels prop (like protagonist holding towels at school edge). */
export function addTowelStack(parent: THREE.Object3D, colors = ["#e8483c", "#4296e8", "#f0c83e", "#4eb561", "#d98ad4", "#ef943e"]): THREE.Group {
  const g = new THREE.Group();
  const slabGeo = new RoundedBoxGeometry(0.68, 0.125, 0.50, 3, 0.045);
  colors.forEach((col, i) => {
    const m = new THREE.Mesh(slabGeo, pbrStd(col, { roughness: 0.80 }));
    m.position.set(0, i * 0.118, 0);
    m.rotation.y = ((i % 3) - 1) * 0.04;
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  parent.add(g);
  return g;
}

/** Cozy Roblox bedroom set (blue painted walls, wood floor, bed with pillow/blanket, calendar). */
export function addBedroomSet(parent: THREE.Object3D): THREE.Group {
  const g = new THREE.Group();
  const wallMat = pbrStd("#3b648f", { roughness: 0.78 });
  const floorMat = pbrStd("#96633b", { map: makeTileTex("#a16b3f", "#6e4424", 6, [4, 4]), roughness: 0.65 });
  const headMat = pbrStd("#c9812e", { roughness: 0.58 });
  const sheetMat = pbrStd("#f4f7fb", { roughness: 0.78 });
  const frameMat = pbrStd("#286bb8", { roughness: 0.62 });

  // Room enclosure
  pbrBox(g, 8, 0.2, 8, floorMat, 0, -0.1, 0);
  pbrBox(g, 8, 5.5, 0.25, wallMat, 0, 2.75, -3.5);
  pbrBox(g, 0.25, 5.5, 8, wallMat, -3.5, 2.75, 0);
  pbrBox(g, 0.25, 5.5, 8, wallMat, 3.5, 2.75, 0);

  // Bed (against back/left corner)
  pbrBox(g, 2.15, 1.55, 0.16, headMat, -1.6, 0.95, -3.18);
  pbrBox(g, 2.15, 0.42, 3.2, frameMat, -1.6, 0.36, -1.6);
  // Mattress & blanket
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.34, 2.35, 3, 0.08), sheetMat);
  blanket.position.set(-1.6, 0.74, -1.15);
  blanket.castShadow = true;
  blanket.receiveShadow = true;
  g.add(blanket);
  // Pillow
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.26, 0.68, 3, 0.09), sheetMat);
  pillow.position.set(-1.6, 0.76, -2.72);
  pillow.castShadow = true;
  g.add(pillow);

  // Wall calendar
  const calTex = makeCanvasTex(128, 160, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d93d32";
    ctx.fillRect(0, 0, w, 34);
    ctx.strokeStyle = "#cccccc";
    ctx.lineWidth = 2;
    for (let r = 1; r <= 4; r++) {
      ctx.beginPath();
      ctx.moveTo(8, 34 + r * 28);
      ctx.lineTo(w - 8, 34 + r * 28);
      ctx.stroke();
    }
  });
  pbrBox(g, 0.72, 0.90, 0.05, pbrStd("#ffffff", { map: calTex, roughness: 0.5 }), 1.2, 2.6, -3.35);

  parent.add(g);
  return g;
}

// ---------------- Realistic Tactile World Modules (SKILL.md + src/shared/kit) ----------------

export function makeWeatheredConcreteTex(baseHex = "#8d7e6c", repeat: [number, number] = [2, 2]): THREE.Texture {
  return cachedTex(`wconc2|${baseHex}|${repeat.join(",")}`, () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        const c = new THREE.Color(baseHex);
        g.fillStyle = "#" + c.getHexString();
        g.fillRect(0, 0, w, h);
        let s = 1337;
        const rnd = () => {
          s = (s * 1664525 + 1013904223) >>> 0;
          return s / 4294967296;
        };
        for (let i = 0; i < 1800; i++) {
          const x = rnd() * w;
          const y = rnd() * h;
          g.fillStyle = i % 2 === 0 ? "rgba(25,22,18,0.07)" : "rgba(255,248,235,0.05)";
          g.fillRect(x, y, 4 + rnd() * 14, 2 + rnd() * 3);
        }
        for (let k = 0; k < 18; k++) {
          g.fillStyle = "rgba(20,18,16,0.055)";
          g.fillRect(rnd() * w, 0, 2 + rnd() * 5, h);
        }
      },
      { repeat },
    ),
  );
}

export function makeCorrugatedMetalTex(baseHex = "#5b6c6e", repeat: [number, number] = [2, 1]): THREE.Texture {
  return cachedTex(`corrug|${baseHex}|${repeat.join(",")}`, () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = baseHex;
        g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 12) {
          g.fillStyle = "rgba(255,255,255,0.12)";
          g.fillRect(x, 0, 4, h);
          g.fillStyle = "rgba(0,0,0,0.22)";
          g.fillRect(x + 6, 0, 4, h);
        }
        for (let i = 0; i < 400; i++) {
          g.fillStyle = "rgba(40,30,20,0.09)";
          g.fillRect((i * 41) % w, (i * 89) % h, 4, 8);
        }
      },
      { repeat },
    ),
  );
}

export function makeTerrainGrassTex(baseHex = "#5e753f", repeat: [number, number] = [14, 14]): THREE.Texture {
  return cachedTex(`tgrass|${baseHex}|${repeat.join(",")}`, () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = baseHex;
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 1600; i++) {
          const x = (i * 67) % w;
          const y = (i * 113) % h;
          g.fillStyle = i % 3 === 0 ? "rgba(65,52,32,0.12)" : "rgba(135,165,80,0.10)";
          g.fillRect(x, y, 5 + (i % 10), 4 + (i % 8));
        }
      },
      { repeat },
    ),
  );
}

export function makeAsphaltTex(repeat: [number, number] = [1, 10]): THREE.Texture {
  return cachedTex(`asphalt2|${repeat.join(",")}`, () =>
    makeCanvasTex(
      512,
      512,
      (g, w, h) => {
        g.fillStyle = "#393c42";
        g.fillRect(0, 0, w, h);
        // Subtle worn tire lanes
        g.fillStyle = "rgba(25,26,30,0.22)";
        g.fillRect(w * 0.16, 0, w * 0.22, h);
        g.fillRect(w * 0.62, 0, w * 0.22, h);
        for (let i = 0; i < 4800; i++) {
          const x = (i * 73) % w;
          const y = (i * 137) % h;
          const v = 42 + (i % 34);
          g.fillStyle = `rgb(${v},${v + 1},${v + 4})`;
          g.fillRect(x, y, 2, 2);
        }
        // Crisp white edge lines
        g.fillStyle = "rgba(225,228,232,0.75)";
        g.fillRect(w * 0.03, 0, w * 0.02, h);
        g.fillRect(w * 0.95, 0, w * 0.02, h);
        // Twin dashed yellow centerlines (matching Broken-Bridge-World-One-Take.mp4)
        g.fillStyle = "#d9c25b";
        for (const cx of [w * 0.478, w * 0.512]) {
          g.fillRect(cx, h * 0.08, w * 0.014, h * 0.34);
          g.fillRect(cx, h * 0.58, w * 0.014, h * 0.34);
        }
      },
      { repeat },
    ),
  );
}

export function makeConcreteTex(repeat: [number, number] = [4, 10]): THREE.Texture {
  return cachedTex(`concrete2|${repeat.join(",")}`, () =>
    makeCanvasTex(
      256,
      256,
      (g, w, h) => {
        g.fillStyle = "#9da3a8";
        g.fillRect(0, 0, w, h);
        for (let i = 0; i < 900; i++) {
          g.fillStyle = i % 2 === 0 ? "rgba(45,48,52,0.08)" : "rgba(235,238,240,0.08)";
          g.fillRect((i * 59) % w, (i * 101) % h, 4, 4);
        }
        g.strokeStyle = "rgba(55,60,66,0.38)";
        g.lineWidth = 3;
        g.strokeRect(2, 2, w - 4, h - 4);
        g.beginPath();
        g.moveTo(0, h * 0.5);
        g.lineTo(w, h * 0.5);
        g.stroke();
      },
      { repeat },
    ),
  );
}

export const pbrAsphalt = (repeat: [number, number] = [1, 10]) =>
  pbrStd("#ffffff", {
    map: makeAsphaltTex(repeat),
    roughness: 0.78,
    roughnessMap: makeRoughnessNoiseTex(77, 155, 0.35, repeat),
    envMapIntensity: 0.45,
  });

export const pbrConcrete = (repeat: [number, number] = [2, 10]) =>
  pbrStd("#ffffff", {
    map: makeConcreteTex(repeat),
    roughness: 0.84,
    envMapIntensity: 0.38,
  });

export const pbrRustSteel = (color = "#9e493c", roughness = 0.56) =>
  pbrStd(color, {
    roughness,
    metalness: 0.62,
    roughnessMap: makeRoughnessNoiseTex(33, 140, 0.45, [2, 2]),
    envMapIntensity: 0.85,
  });

export const pbrWoodPlanks = (key = "oak", baseHex = "#b8824c", repeat: [number, number] = [3, 3]) =>
  pbrStd("#ffffff", {
    map: beveledPlanksHD(key, { baseHex, repeat }),
    roughness: 0.64,
    envMapIntensity: 0.50,
  });

/** Low-cost InstancedMesh forest of natural olive-moss trees (matching Broken-Bridge-World-One-Take.mp4). */
export function addInstancedTrees(
  parent: THREE.Object3D,
  placements: Array<{ x: number; y?: number; z: number; scale?: number }>,
  leafHex = "#4f6b35",
): void {
  if (!placements.length) return;
  const n = placements.length;
  const barkMat = pbrStd("#5c3d24", { roughness: 0.88 });
  const leafMat = pbrStd(leafHex, { roughness: 0.78 });

  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 2.5, 9);
  trunkGeo.translate(0, 1.25, 0);
  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, n);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  const sphereGeo = new THREE.SphereGeometry(1, 11, 8);
  const offsets: Array<[number, number, number, number]> = [
    [0, 3.15, 0, 1.18],
    [-0.68, 2.75, 0.32, 0.88],
    [0.68, 2.75, -0.25, 0.90],
    [0.12, 2.72, 0.65, 0.84],
    [-0.15, 3.72, -0.15, 0.86],
  ];
  const puffs = new THREE.InstancedMesh(sphereGeo, leafMat, n * offsets.length);
  puffs.castShadow = true;
  puffs.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let pIdx = 0;
  placements.forEach((p, idx) => {
    const s = p.scale ?? 1;
    const py = p.y ?? 0;
    dummy.position.set(p.x, py, p.z);
    dummy.rotation.set(0, (idx * 1.17) % (Math.PI * 2), 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);

    for (const [ox, oy, oz, r] of offsets) {
      dummy.position.set(p.x + ox * s, py + oy * s, p.z + oz * s);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(r * s, r * 0.9 * s, r * s);
      dummy.updateMatrix();
      puffs.setMatrixAt(pIdx++, dummy.matrix);
    }
  });
  trunks.instanceMatrix.needsUpdate = true;
  puffs.instanceMatrix.needsUpdate = true;
  parent.add(trunks, puffs);
}

/** Instanced roadside rocks, curb rubble & mossy tufts along sidewalks (matches Broken-Bridge-World-One-Take.mp4). */
export function addRoadsideDebris(
  parent: THREE.Object3D,
  opts: { xPositions: number[]; zStart: number; zEnd: number; countPerSide?: number },
): void {
  const countPerSide = opts.countPerSide ?? 45;
  const total = opts.xPositions.length * countPerSide;
  if (!total) return;

  const rockGeo = new THREE.DodecahedronGeometry(0.18, 0);
  const rockMat = pbrStd("#5e5a54", { roughness: 0.88 });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, total);
  rocks.castShadow = true;
  rocks.receiveShadow = true;

  const shrubGeo = new THREE.SphereGeometry(0.24, 7, 5);
  const shrubMat = pbrStd("#4c6633", { roughness: 0.86 });
  const shrubs = new THREE.InstancedMesh(shrubGeo, shrubMat, Math.ceil(total * 0.5));

  const dummy = new THREE.Object3D();
  let ri = 0;
  let si = 0;
  const span = opts.zEnd - opts.zStart;
  for (let xi = 0; xi < opts.xPositions.length; xi++) {
    const bx = opts.xPositions[xi];
    for (let i = 0; i < countPerSide; i++) {
      const h1 = Math.sin(i * 12.9898 + xi * 78.233) * 43758.5453;
      const u = h1 - Math.floor(h1);
      const h2 = Math.sin(i * 45.164 + xi * 93.71) * 23421.631;
      const v = h2 - Math.floor(h2);
      const pz = opts.zStart + u * span;
      const px = bx + (v - 0.5) * 1.6;
      const sc = 0.55 + (i % 5) * 0.25;
      dummy.position.set(px, 0.10, pz);
      dummy.rotation.set(u * 3, v * 5, u * 2);
      dummy.scale.set(sc * 1.3, sc * 0.65, sc);
      dummy.updateMatrix();
      rocks.setMatrixAt(ri++, dummy.matrix);

      if (i % 2 === 0 && si < shrubs.count) {
        dummy.position.set(px + (xi === 0 ? -0.35 : 0.35), 0.14, pz + 0.3);
        dummy.scale.set(sc * 1.1, sc * 0.75, sc * 1.1);
        dummy.updateMatrix();
        shrubs.setMatrixAt(si++, dummy.matrix);
      }
    }
  }
  rocks.instanceMatrix.needsUpdate = true;
  shrubs.instanceMatrix.needsUpdate = true;
  parent.add(rocks, shrubs);
}

/** Organic undulating roadside grassy embankment/terrain strip (zero dead-flat plains). */
export function addTerrainBerms(
  parent: THREE.Object3D,
  opts: { xCenter: number; zStart: number; zEnd: number; width: number; seed?: number },
): void {
  const len = Math.abs(opts.zEnd - opts.zStart);
  const zMid = (opts.zStart + opts.zEnd) * 0.5;
  const geo = new THREE.PlaneGeometry(opts.width, len, 14, 36);
  geo.rotateX(-Math.PI * 0.5);
  const pos = geo.attributes.position;
  const seed = opts.seed ?? 1;
  for (let i = 0; i < pos.count; i++) {
    const lx = pos.getX(i);
    const lz = pos.getZ(i);
    const edgeFactor = Math.min(1, Math.max(0, (Math.abs(lx) - 1.5) / (opts.width * 0.45)));
    const h =
      edgeFactor *
      (0.85 + 0.65 * Math.sin(lz * 0.08 + seed) + 0.42 * Math.cos(lx * 0.18 + lz * 0.05));
    pos.setY(i, h - 0.05);
  }
  geo.computeVertexNormals();
  const mat = pbrStd("#ffffff", {
    map: makeTerrainGrassTex("#576b3b", [Math.max(2, Math.round(opts.width / 8)), Math.max(4, Math.round(len / 8))]),
    roughness: 0.90,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(opts.xCenter, 0, zMid);
  mesh.receiveShadow = true;
  parent.add(mesh);
}

/** Timber plank fence (matches Broken-Bridge-World-One-Take.mp4 compound fence). */
export function addWoodenFence(
  parent: THREE.Object3D,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  height = 1.65,
): void {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const len = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const g = new THREE.Group();
  g.position.set(x0, 0, z0);
  g.rotation.y = yaw;

  const wood = pbrWoodPlanks("fenceWood", "#4a2c18", [1, 1]);
  pbrBox(g, 0.08, 0.12, len, wood, 0, height * 0.35, len * 0.5);
  pbrBox(g, 0.08, 0.12, len, wood, 0, height * 0.78, len * 0.5);
  const planks = Math.max(3, Math.round(len / 0.48));
  for (let i = 0; i < planks; i++) {
    const pz = (i + 0.5) * (len / planks);
    pbrBox(g, 0.07, height + (i % 2 === 0 ? 0.10 : 0), 0.28, wood, 0.04, height * 0.5, pz);
  }
  parent.add(g);
}

/** Asphalt street corridor with concrete curbs, raised sidewalks, roadside rubble, and streetlights. */
export function addStreetCorridor(
  parent: THREE.Object3D,
  opts: { x: number; z0: number; z1: number; roadW?: number; sideW?: number; lamps?: boolean },
): THREE.Group {
  const g = new THREE.Group();
  const roadW = opts.roadW ?? 7.2;
  const sideW = opts.sideW ?? 2.4;
  const len = Math.abs(opts.z1 - opts.z0);
  const zMid = (opts.z0 + opts.z1) * 0.5;
  const repLen = Math.max(1, Math.round(len / 6));

  pbrBox(g, roadW, 0.14, len, pbrAsphalt([1, repLen]), opts.x, -0.05, zMid, { cast: false });
  const sideMat = pbrConcrete([1, repLen * 2]);
  const curbMat = pbrStd("#7e848a", { roughness: 0.82 });
  for (const s of [-1, 1] as const) {
    const sx = opts.x + s * (roadW * 0.5 + sideW * 0.5);
    pbrBox(g, sideW, 0.22, len, sideMat, sx, 0.05, zMid, { cast: false });
    pbrBox(g, 0.22, 0.26, len, curbMat, opts.x + s * (roadW * 0.5 + 0.11), 0.06, zMid, { cast: false });
  }

  addRoadsideDebris(g, {
    xPositions: [opts.x - roadW * 0.5 - sideW + 0.4, opts.x + roadW * 0.5 + sideW - 0.4],
    zStart: Math.min(opts.z0, opts.z1),
    zEnd: Math.max(opts.z0, opts.z1),
    countPerSide: Math.round(len / 3.5),
  });

  if (opts.lamps !== false) {
    const poleMat = pbrStd("#2c323b", { roughness: 0.42, metalness: 0.75 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: "#fff8df",
      emissive: "#ffe4a8",
      emissiveIntensity: 1.4,
      roughness: 0.25,
    });
    const step = 14;
    for (let z = Math.min(opts.z0, opts.z1) + 4; z <= Math.max(opts.z0, opts.z1) - 4; z += step) {
      const side = Math.round(z / step) % 2 === 0 ? -1 : 1;
      const lx = opts.x + side * (roadW * 0.5 + 0.65);
      pbrCyl(g, 0.09, 0.12, 4.4, poleMat, lx, 2.2, z, { seg: 8 });
      pbrBox(g, 1.35, 0.10, 0.12, poleMat, lx - side * 0.55, 4.35, z);
      pbrBox(g, 0.55, 0.08, 0.24, bulbMat, lx - side * 1.05, 4.28, z);
    }
  }

  parent.add(g);
  return g;
}

/** Multi-span steel & concrete bridge over real water channel (true clearance & open trusses). */
export function addIslandBridge(
  parent: THREE.Object3D,
  opts: { x: number; zStart: number; zEnd: number; deckY?: number; bedY?: number; width?: number },
): THREE.Group {
  const g = new THREE.Group();
  const deckY = opts.deckY ?? 0.0;
  const bedY = opts.bedY ?? -4.2;
  const width = opts.width ?? 8.2;
  const len = Math.abs(opts.zEnd - opts.zStart);
  const zMid = (opts.zStart + opts.zEnd) * 0.5;
  const repLen = Math.max(2, Math.round(len / 5));

  const roadMat = pbrAsphalt([1, repLen]);
  const concMat = pbrConcrete([2, repLen]);
  const steelMat = pbrRustSteel("#b54336", 0.48);

  // Concrete structural deck + asphalt road surface
  pbrBox(g, width, 0.48, len, concMat, opts.x, deckY - 0.24, zMid);
  pbrBox(g, width - 1.6, 0.08, len, roadMat, opts.x, deckY + 0.03, zMid, { cast: false });

  // Sidewalks / pedestrian ledges on bridge
  for (const s of [-1, 1] as const) {
    pbrBox(g, 0.72, 0.18, len, concMat, opts.x + s * (width * 0.5 - 0.36), deckY + 0.08, zMid);
  }

  // Deep concrete piers descending to lakebed (real water passes between piers!)
  const pierStep = 14;
  const pierH = deckY - bedY;
  for (let z = Math.min(opts.zStart, opts.zEnd) + 6; z <= Math.max(opts.zStart, opts.zEnd) - 6; z += pierStep) {
    for (const s of [-1, 1] as const) {
      pbrBox(g, 1.1, pierH, 1.4, concMat, opts.x + s * (width * 0.5 - 0.7), bedY + pierH * 0.5, z);
    }
    pbrBox(g, width - 0.6, 0.65, 1.1, concMat, opts.x, deckY - 0.65, z);
  }

  // Open steel side guard rails & X-braced portal towers (camera passes cleanly through center)
  const postStep = 4.0;
  for (const s of [-1, 1] as const) {
    const rx = opts.x + s * (width * 0.5 - 0.16);
    pbrBox(g, 0.14, 0.12, len, steelMat, rx, deckY + 1.15, zMid);
    pbrBox(g, 0.10, 0.08, len, steelMat, rx, deckY + 0.62, zMid);
    for (let z = Math.min(opts.zStart, opts.zEnd); z <= Math.max(opts.zStart, opts.zEnd); z += postStep) {
      pbrBox(g, 0.14, 1.15, 0.14, steelMat, rx, deckY + 0.60, z);
    }
  }

  // Two open red steel portal frames near zStart + 8 and zEnd - 8 (with overhead crossbeam high at y=6.2)
  for (const pz of [Math.min(opts.zStart, opts.zEnd) + 8, Math.max(opts.zStart, opts.zEnd) - 8]) {
    for (const s of [-1, 1] as const) {
      pbrBox(g, 0.42, 6.4, 0.42, steelMat, opts.x + s * (width * 0.5 - 0.2), deckY + 3.2, pz);
    }
    pbrBox(g, width, 0.46, 0.46, steelMat, opts.x, deckY + 6.2, pz);
  }

  parent.add(g);
  return g;
}

/** Cozy suburban house with pitched roof, porch, mailbox, and framed windows. */
export function addSuburbanHouse(
  parent: THREE.Object3D,
  opts: { x: number; z: number; yaw?: number; wallColor: string; roofColor?: string },
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  g.rotation.y = opts.yaw ?? 0;

  const wallMat = pbrStd("#ffffff", { map: makeWeatheredConcreteTex(opts.wallColor, [2, 2]), roughness: 0.78 });
  const roofMat = pbrStd(opts.roofColor ?? "#54382e", { roughness: 0.80 });
  const trimMat = pbrStd("#b8bec4", { roughness: 0.62 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: "#2c4052",
    emissive: "#ffcf82",
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });

  pbrBox(g, 6.2, 4.2, 5.4, wallMat, 0, 2.1, 0);
  // Gabled/stepped roof with overhanging eaves
  pbrBox(g, 6.8, 0.42, 6.0, trimMat, 0, 4.25, 0);
  pbrBox(g, 5.8, 0.85, 5.0, roofMat, 0, 4.85, 0);
  pbrBox(g, 4.2, 0.85, 3.6, roofMat, 0, 5.65, 0);

  // Door + porch stoop + recessed 3D windows
  pbrBox(g, 2.6, 0.24, 1.5, pbrConcrete([1, 1]), 0, 0.12, 3.2);
  pbrBox(g, 1.45, 2.40, 0.14, trimMat, 0, 1.32, 2.72);
  pbrBox(g, 1.20, 2.22, 0.16, pbrStd("#7d3328", { roughness: 0.6 }), 0, 1.24, 2.74);
  for (const sx of [-1.85, 1.85]) {
    pbrBox(g, 1.36, 1.36, 0.14, trimMat, sx, 2.3, 2.72);
    pbrBox(g, 1.10, 1.10, 0.10, glassMat, sx, 2.3, 2.74);
    pbrBox(g, 1.50, 0.12, 0.26, trimMat, sx, 1.62, 2.78);
  }

  // Mailbox at curb
  pbrCyl(g, 0.05, 0.05, 1.1, trimMat, 2.4, 0.55, 4.1, { seg: 8 });
  pbrBox(g, 0.28, 0.24, 0.44, pbrStd("#2d4e8a", { roughness: 0.55 }), 2.4, 1.15, 4.1);

  parent.add(g);
  return g;
}

/** Carved stone town monument with engraved brass/gold plaque (e.g., "1924"). */
export function addMonumentPlaque(
  parent: THREE.Object3D,
  opts: { x: number; z: number; yaw?: number; text?: string },
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(opts.x, 0, opts.z);
  g.rotation.y = opts.yaw ?? 0;

  const stoneMat = pbrStd("#ffffff", { map: flagstoneHD("monument", { baseHex: "#c9c4b8", mortarHex: "#878175" }), roughness: 0.82 });
  const brassMat = pbrBrass("#d6ad4e", 0.32);

  pbrBox(g, 2.4, 0.35, 1.6, stoneMat, 0, 0.175, 0);
  pbrBox(g, 1.5, 2.5, 0.85, stoneMat, 0, 1.55, 0);
  pbrBox(g, 1.65, 0.24, 1.0, stoneMat, 0, 2.9, 0);

  const plaqueTex = makeSignTex(opts.text ?? "LAKE ISLAND BRIDGE\nBUILT 1924", "#c99b3b", "#3a2610");
  pbrBox(g, 1.15, 0.85, 0.08, brassMat, 0, 1.75, 0.44);
  pbrBox(g, 1.05, 0.75, 0.10, pbrStd("#ffffff", { map: plaqueTex, roughness: 0.38, metalness: 0.4 }), 0, 1.75, 0.45);

  parent.add(g);
  return g;
}

/** Upgraded realistic bedroom with plank floor, wainscoting, bedside lamp practical, desk & calendar. */
export function addRealisticBedroom(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const wallMat = pbrStd("#3c6794", { roughness: 0.78 });
  const trimMat = pbrStd("#e8edf2", { roughness: 0.55 });
  const floorMat = pbrWoodPlanks("bedFloor", "#b37c48", [3, 3]);
  const headMat = pbrStd("#c9812e", { roughness: 0.55 });
  const sheetMat = pbrStd("#f4f7fb", { roughness: 0.78 });
  const frameMat = pbrStd("#286bb8", { roughness: 0.60 });

  // Enclosed floor & 3 walls + ceiling + baseboards
  pbrBox(g, 8, 0.2, 8, floorMat, 0, -0.1, 0);
  pbrBox(g, 8, 5.5, 0.25, wallMat, 0, 2.75, -3.5);
  pbrBox(g, 0.25, 5.5, 8, wallMat, -3.5, 2.75, 0);
  pbrBox(g, 0.25, 5.5, 8, wallMat, 3.5, 2.75, 0);
  pbrBox(g, 7.6, 0.22, 0.08, trimMat, 0, 0.11, -3.35);
  pbrBox(g, 0.08, 0.22, 7.6, trimMat, -3.35, 0.11, 0);

  // Bed
  pbrBox(g, 2.15, 1.55, 0.16, headMat, -1.6, 0.95, -3.18);
  pbrBox(g, 2.15, 0.42, 3.2, frameMat, -1.6, 0.36, -1.6);
  const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.34, 2.35, 3, 0.08), sheetMat);
  blanket.position.set(-1.6, 0.74, -1.15);
  blanket.castShadow = true;
  blanket.receiveShadow = true;
  const pillow = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.26, 0.68, 3, 0.09), sheetMat);
  pillow.position.set(-1.6, 0.76, -2.72);
  pillow.castShadow = true;
  g.add(blanket, pillow);

  // Nightstand + warm practical lamp (SKILL.md warm interior practical!)
  const woodMat = pbrWoodPlanks("nightstand", "#8c5730", [1, 1]);
  pbrBox(g, 0.85, 0.72, 0.75, woodMat, 0.1, 0.36, -2.95);
  pbrCyl(g, 0.06, 0.14, 0.32, pbrBrass("#d6ad4e"), 0.1, 0.88, -2.95, { seg: 10 });
  const shadeMat = new THREE.MeshStandardMaterial({
    color: "#fff3d6",
    emissive: "#ffcb78",
    emissiveIntensity: 1.25,
    roughness: 0.45,
  });
  pbrCyl(g, 0.14, 0.24, 0.28, shadeMat, 0.1, 1.15, -2.95, { seg: 12 });
  const lampLight = new THREE.PointLight("#ffd696", 3.4, 9.5, 1.5);
  lampLight.position.set(0.1, 1.25, -2.85);
  g.add(lampLight);

  // Wall calendar
  const calTex = makeCanvasTex(128, 160, (ctx, w, h) => {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#d93d32";
    ctx.fillRect(0, 0, w, 34);
    ctx.strokeStyle = "#cccccc";
    ctx.lineWidth = 2;
    for (let r = 1; r <= 4; r++) {
      ctx.beginPath();
      ctx.moveTo(8, 34 + r * 28);
      ctx.lineTo(w - 8, 34 + r * 28);
      ctx.stroke();
    }
  });
  pbrBox(g, 0.72, 0.90, 0.05, pbrStd("#ffffff", { map: calTex, roughness: 0.5 }), 1.2, 2.6, -3.35);

  parent.add(g);
  return g;
}

/** Tiled bathroom interior with recessed bathtub, chrome faucet, and warm vanity practical. */
export function addRealisticBathroom(parent: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const tileFloor = pbrStd("#ffffff", { map: makeTileTex("#6e727a", "#4e5259", 6, [4, 4]), roughness: 0.42 });
  const wallMat = pbrStd("#d8dee6", { roughness: 0.72 });
  const tubMat = pbrStd("#f5f7fa", { roughness: 0.25 });
  const chrome = pbrChrome("#e2e8f0", 0.18);

  pbrBox(g, 7, 0.2, 7, tileFloor, 0, -0.1, 0);
  pbrBox(g, 7, 5, 0.25, wallMat, 0, 2.5, -3.0);
  pbrBox(g, 0.25, 5, 7, wallMat, -3.0, 2.5, 0);
  pbrBox(g, 0.25, 5, 7, wallMat, 3.0, 2.5, 0);

  // Bathtub basin
  pbrBox(g, 3.2, 0.78, 1.55, tubMat, -0.6, 0.39, -1.65);
  const bathWater = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 1.2),
    new THREE.MeshPhysicalMaterial({ color: "#68cef0", roughness: 0.12, transparent: true, opacity: 0.72 }),
  );
  bathWater.rotation.x = -Math.PI * 0.5;
  bathWater.position.set(-0.6, 0.79, -1.65);
  g.add(bathWater);

  // Chrome faucet + overhead warm bulb
  pbrCyl(g, 0.05, 0.06, 0.45, chrome, -2.0, 0.95, -1.65, { seg: 8 });
  pbrBox(g, 0.28, 0.06, 0.08, chrome, -1.88, 1.15, -1.65);
  const bathLight = new THREE.PointLight("#ffe6be", 2.8, 9, 1.5);
  bathLight.position.set(0, 3.8, -0.5);
  g.add(bathLight);

  parent.add(g);
  return g;
}
