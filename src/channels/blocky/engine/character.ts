/**
 * Articulated 3D Blocky R6 Character Rig, Hair/Hat Builder, Emissive Arm Badges & Cast Manager
 * (`src/channels/blocky/engine/character.ts`).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { makeCanvasTex } from "../../../longform/pbr_base/pbr_kit";
import { drawBlockyFace, faceCacheKey } from "./faces";
import type {
  ActorFrame,
  ActorPoseOverride,
  ActorPosePreset,
  ArmBadgeSpec,
  BlockyOutfit,
  HairStyle,
  ShirtPattern,
  V3,
} from "./types";

// Canonical Roblox-style R6 dimensions (total standing height ~ 2.34 m at scale 1.0)
const LEG_W = 0.40;
const LEG_H = 0.88;
const LEG_D = 0.42;
const TORSO_W = 0.84;
const TORSO_H = 0.90;
const TORSO_D = 0.44;
const ARM_W = 0.38;
const ARM_H = 0.86;
const ARM_D = 0.38;
const HEAD_R = 0.27;
const HEAD_H = 0.50;

// Project UV.y strictly along local vertical height (top -> 1, bottom -> 0) so sleeve/shoe bands never bleed onto caps!
function projectVerticalUV(geo: THREE.BufferGeometry, minY: number, maxY: number): THREE.BufferGeometry {
  const pos = geo.attributes.position;
  const nrm = geo.attributes.normal;
  const uv = geo.attributes.uv;
  const span = Math.max(1e-4, maxY - minY);
  for (let i = 0; i < pos.count; i++) {
    const ny = nrm.getY(i);
    const v = Math.max(0, Math.min(1, (pos.getY(i) - minY) / span));
    uv.setY(i, v);
    // Keep shoelace UVs only on front (+Z) faces so top/side/back faces stay clean solid shoe/pants
    if (Math.abs(ny) > 0.6 || nrm.getZ(i) < 0.35) {
      uv.setX(i, 0.02);
    }
  }
  uv.needsUpdate = true;
  return geo;
}

// Shared reusable geometries (created once)
const GEO_TORSO = (() => {
  const g = new RoundedBoxGeometry(TORSO_W, TORSO_H, TORSO_D, 3, 0.045);
  return projectVerticalUV(g, -TORSO_H * 0.5, TORSO_H * 0.5);
})();
const GEO_ARM = (() => {
  const g = new RoundedBoxGeometry(ARM_W, ARM_H, ARM_D, 3, 0.045);
  g.translate(0, -ARM_H * 0.5 + 0.14, 0); // Pivot near top shoulder
  return projectVerticalUV(g, -ARM_H + 0.14, 0.14);
})();
const GEO_LEG = (() => {
  const g = new RoundedBoxGeometry(LEG_W, LEG_H, LEG_D, 3, 0.042);
  g.translate(0, -LEG_H * 0.5, 0); // Pivot at hip
  return projectVerticalUV(g, -LEG_H, 0);
})();

// Smooth Roblox cylinder head with rounded crown and chin fillet
const GEO_HEAD = (() => {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(HEAD_R * 0.72, 0.0),
    new THREE.Vector2(HEAD_R * 0.96, 0.04),
    new THREE.Vector2(HEAD_R, 0.10),
    new THREE.Vector2(HEAD_R, HEAD_H - 0.10),
    new THREE.Vector2(HEAD_R * 0.95, HEAD_H - 0.04),
    new THREE.Vector2(HEAD_R * 0.70, HEAD_H),
    new THREE.Vector2(0.0, HEAD_H),
  ];
  const g = new THREE.LatheGeometry(pts, 28);
  g.computeVertexNormals();
  return g;
})();

// Curved cylindrical face patch centered on +Z (theta = 0 in Three.js CylinderGeometry)
const GEO_FACE = new THREE.CylinderGeometry(
  HEAD_R + 0.005,
  HEAD_R + 0.005,
  HEAD_H * 0.84,
  24,
  1,
  true,
  -0.90,
  1.80,
);
GEO_FACE.translate(0, HEAD_H * 0.48, 0);

const GEO_BADGE_PLANE = new THREE.PlaneGeometry(0.32, 0.14);

const matCache = new Map<string, THREE.Material>();
const texCache = new Map<string, THREE.Texture>();

function makeTorsoTex(o: BlockyOutfit): THREE.Texture {
  const pat: ShirtPattern = o.shirtPattern ?? "solid";
  const key = `torso|${o.shirt}|${o.shirt2 ?? ""}|${o.skin}|${pat}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const tex = makeCanvasTex(256, 256, (g, w, h) => {
    g.fillStyle = pat === "bare" ? o.skin : o.shirt;
    g.fillRect(0, 0, w, h);

    if (pat === "swimsuit") {
      // Scoop neckline showing skin at top
      g.fillStyle = o.skin;
      g.beginPath();
      g.ellipse(w * 0.5, 18, 56, 38, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(255,255,255,0.6)";
      g.lineWidth = 4;
      g.stroke();
    } else if (pat === "tee") {
      // Crew neck skin collar hint
      g.fillStyle = o.skin;
      g.beginPath();
      g.ellipse(w * 0.5, 8, 36, 16, 0, 0, Math.PI * 2);
      g.fill();
    } else if (pat === "polo") {
      g.fillStyle = o.shirt2 ?? "#ffffff";
      g.fillRect(w * 0.34, 0, w * 0.32, 22);
      g.fillRect(w * 0.47, 16, w * 0.06, 62);
      g.fillStyle = "rgba(0,0,0,0.22)";
      g.fillRect(w * 0.49, 26, 4, 12);
      g.fillRect(w * 0.49, 46, 4, 12);
    } else if (pat === "tie") {
      // Crisp shirt + red/colored tie
      g.fillStyle = "#ffffff";
      g.beginPath();
      g.moveTo(w * 0.36, 0);
      g.lineTo(w * 0.50, 26);
      g.lineTo(w * 0.64, 0);
      g.closePath();
      g.fill();
      g.fillStyle = o.shirt2 ?? "#e34a3f";
      g.beginPath();
      g.moveTo(w * 0.45, 22);
      g.lineTo(w * 0.55, 22);
      g.lineTo(w * 0.58, 175);
      g.lineTo(w * 0.50, 212);
      g.lineTo(w * 0.42, 175);
      g.closePath();
      g.fill();
    } else if (pat === "heart") {
      const cx = w * 0.5;
      const cy = h * 0.46;
      g.fillStyle = o.shirt2 ?? "#6da8f2";
      g.beginPath();
      g.moveTo(cx, cy + 44);
      g.bezierCurveTo(cx - 66, cy + 4, cx - 58, cy - 54, cx, cy - 18);
      g.bezierCurveTo(cx + 58, cy - 54, cx + 66, cy + 4, cx, cy + 44);
      g.closePath();
      g.fill();
    } else if (pat === "puffer") {
      g.strokeStyle = "rgba(0,0,0,0.18)";
      g.lineWidth = 4;
      for (let y = 48; y < h; y += 44) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(w * 0.5, 0);
      g.lineTo(w * 0.5, h);
      g.stroke();
    } else if (pat === "striped") {
      g.fillStyle = o.shirt2 ?? "#ffffff";
      g.fillRect(w * 0.25, 0, w * 0.16, h);
      g.fillRect(w * 0.59, 0, w * 0.16, h);
    } else if (pat === "necklace_tee") {
      // Crew neck collar + subtle grey neck trim + black V-cord necklace pendant (Ari's tee)
      g.fillStyle = o.skin;
      g.beginPath();
      g.ellipse(w * 0.5, 6, 40, 18, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "#d0d4da";
      g.lineWidth = 6;
      g.stroke();

      g.strokeStyle = "#181a1e";
      g.lineWidth = 4.5;
      g.beginPath();
      g.moveTo(w * 0.42, 20);
      g.lineTo(w * 0.50, 64);
      g.lineTo(w * 0.58, 20);
      g.stroke();
      g.fillStyle = "#181a1e";
      g.beginPath();
      g.moveTo(w * 0.50, 58);
      g.lineTo(w * 0.535, 76);
      g.lineTo(w * 0.50, 92);
      g.lineTo(w * 0.465, 76);
      g.closePath();
      g.fill();
    } else if (pat === "bare") {
      // Subtle belly button + chest shade line
      g.fillStyle = "rgba(110,60,40,0.28)";
      g.beginPath();
      g.arc(w * 0.5, h * 0.72, 4.5, 0, Math.PI * 2);
      g.fill();
    }
  });
  texCache.set(key, tex);
  return tex;
}

function makeArmTex(o: BlockyOutfit): THREE.Texture {
  const sr = o.sleeveRatio ?? (o.shirtPattern === "bare" || o.shirtPattern === "swimsuit" ? 0 : 0.42);
  const key = `arm|${o.shirt}|${o.skin}|${sr.toFixed(2)}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const tex = makeCanvasTex(128, 256, (g, w, h) => {
    g.fillStyle = o.skin;
    g.fillRect(0, 0, w, h);
    if (sr > 0.01) {
      g.fillStyle = o.shirt;
      g.fillRect(0, 0, w, h * sr);
      g.fillStyle = "rgba(0,0,0,0.08)";
      g.fillRect(0, h * sr - 3, w, 3);
    }
  });
  texCache.set(key, tex);
  return tex;
}

function makeLegTex(o: BlockyOutfit): THREE.Texture {
  const shoes = o.shoes ?? "#24262b";
  const laces = o.shoelaces !== false;
  const bStyle = o.accessories?.bootsStyle ?? "sneakers";
  const pTrim = o.accessories?.pantsTrim ?? "";
  const bAcc = o.accessories?.bootAccent ?? "#df8c3a";
  const key = `leg|${o.pants}|${shoes}|${o.skin}|${laces ? 1 : 0}|${bStyle}|${pTrim}|${bAcc}`;
  const cached = texCache.get(key);
  if (cached) return cached;

  const tex = makeCanvasTex(128, 256, (g, w, h) => {
    g.fillStyle = o.pants;
    g.fillRect(0, 0, w, h);

    if (pTrim) {
      // Slanted pocket accent stripe near top hip
      g.fillStyle = pTrim;
      g.fillRect(0, 0, w, 10);
      g.beginPath();
      g.moveTo(w * 0.14, 14);
      g.lineTo(w * 0.36, 14);
      g.lineTo(w * 0.18, 44);
      g.lineTo(w * 0.14, 44);
      g.closePath();
      g.fill();
    }

    if (o.shirtPattern === "swimsuit" || o.shoes === "barefoot" || bStyle === "barefoot") {
      // Shorts at top, skin legs below
      g.fillStyle = o.skin;
      g.fillRect(0, h * 0.46, w, h * 0.54);
      return;
    }

    if (bStyle === "block_feet") {
      // Solid blocky pants/feet (e.g. classic Roblox Noob green legs with subtle sole shadow)
      g.fillStyle = "rgba(0,0,0,0.14)";
      g.fillRect(0, h - 18, w, 18);
      return;
    }

    if (bStyle === "chunky_boots") {
      const bootTop = h * 0.68;
      g.fillStyle = bAcc;
      g.fillRect(0, bootTop, w, h - bootTop);
      // Dark charcoal ankle cuff & toe sole
      g.fillStyle = shoes;
      g.fillRect(0, bootTop - 10, w, 16);
      g.fillRect(0, h - 24, w, 24);
      return;
    }

    // Dark shoe at bottom 24%
    const shoeTop = h * 0.76;
    g.fillStyle = shoes;
    g.fillRect(0, shoeTop, w, h - shoeTop);
    // White sole stripe
    g.fillStyle = "#e6e8ed";
    g.fillRect(0, h - 10, w, 10);

    // Front-only crisp white criss-cross shoelaces (only inside u in 0.2..0.8 where projectVerticalUV allows)
    if (laces) {
      g.strokeStyle = "#f7f8fa";
      g.lineWidth = 4.5;
      g.lineCap = "round";
      const lx0 = w * 0.28;
      const lx1 = w * 0.72;
      for (let i = 0; i < 2; i++) {
        const y0 = shoeTop + 8 + i * 16;
        const y1 = y0 + 14;
        g.beginPath();
        g.moveTo(lx0, y0);
        g.lineTo(lx1, y1);
        g.moveTo(lx1, y0);
        g.lineTo(lx0, y1);
        g.stroke();
      }
    }
  });
  texCache.set(key, tex);
  return tex;
}

function stdMat(key: string, params: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial {
  const m = matCache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (m) return m;
  const created = new THREE.MeshStandardMaterial({
    roughness: 0.62,
    metalness: 0.04,
    envMapIntensity: 0.55,
    ...params,
  });
  matCache.set(key, created);
  return created;
}

function buildHairCap(hMat: THREE.Material, yBottom = HEAD_H * 0.72, radiusScale = 1.12): THREE.Mesh {
  // Clean helmet cap raised well clear of the head bevel so zero forehead/temple z-fighting occurs
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(HEAD_R * radiusScale, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48),
    hMat,
  );
  cap.position.set(0, yBottom, -0.015);
  cap.castShadow = true;
  return cap;
}

function buildHairMesh(style: HairStyle, hairColor: string, hatColor = "#e8cf97", ribbonColor = "#e87e8e"): THREE.Group {
  const g = new THREE.Group();
  const hMat = stdMat(`hair|${hairColor}`, { color: hairColor, roughness: 0.68 });

  if (style === "none") return g;

  if (style === "ari_swept") {
    // Sleek sculpted chestnut swept curls flowing cleanly over forehead & crown (Ari reference)
    g.add(buildHairCap(hMat, HEAD_H * 0.72, 1.13));

    const bladeGeo = new THREE.ConeGeometry(0.11, 0.34, 7);
    bladeGeo.scale(1.1, 1.0, 0.62);
    bladeGeo.translate(0, 0.12, 0);
    // [x, y, z, rx, ry, rz, sx, sy, sz] — sweeping smoothly toward viewer's left (-X)
    const blades: Array<[number, number, number, number, number, number, number, number, number]> = [
      // Swept forehead bangs pointing left & slightly forward
      [0.16, HEAD_H * 0.88, 0.18, 1.35, -0.25, 1.05, 1.15, 1.12, 0.9],
      [0.02, HEAD_H * 0.92, 0.21, 1.25, -0.10, 1.18, 1.22, 1.22, 0.95],
      [-0.12, HEAD_H * 0.88, 0.19, 1.35, 0.12, 1.32, 1.10, 1.15, 0.9],
      // Upper crown layered sweeps
      [0.14, HEAD_H * 0.98, 0.04, 0.65, -0.35, 1.05, 1.20, 1.22, 1.0],
      [-0.02, HEAD_H * 1.02, 0.04, 0.55, 0.0, 1.15, 1.25, 1.28, 1.05],
      [-0.15, HEAD_H * 0.96, 0.06, 0.70, 0.25, 1.28, 1.12, 1.12, 0.95],
      // Top cowlick curl
      [0.06, HEAD_H * 1.06, -0.06, 0.25, 0.10, 0.85, 1.05, 1.08, 0.95],
      // Sideburns / back fullness
      [-0.25, HEAD_H * 0.72, -0.05, 2.85, 0.0, -0.25, 0.75, 0.85, 0.95],
      [0.25, HEAD_H * 0.72, -0.05, 2.85, 0.0, 0.25, 0.75, 0.85, 0.95],
      [0.0, HEAD_H * 0.76, -0.22, -2.15, 0.0, 0.0, 1.35, 1.10, 0.95],
    ];
    for (const [x, y, z, rx, ry, rz, sx, sy, sz] of blades) {
      const m = new THREE.Mesh(bladeGeo, hMat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.scale.set(sx, sy, sz);
      m.castShadow = true;
      g.add(m);
    }
  } else if (style === "messy") {
    // Crown dome + layered spiky locks fanning outward clear of the face
    g.add(buildHairCap(hMat, HEAD_H * 0.74, 1.13));

    const spikeGeo = new THREE.ConeGeometry(0.088, 0.26, 5);
    spikeGeo.translate(0, 0.08, 0);
    const spikes: Array<[number, number, number, number, number, number, number]> = [
      [-0.18, HEAD_H * 0.88, 0.21, 2.30, 0.15, 0.35, 0.96],
      [-0.08, HEAD_H * 0.90, 0.25, 2.45, 0.05, 0.14, 1.06],
      [0.02, HEAD_H * 0.91, 0.26, 2.48, -0.05, -0.10, 1.12],
      [0.13, HEAD_H * 0.89, 0.23, 2.40, -0.15, -0.28, 1.04],
      [0.22, HEAD_H * 0.84, 0.15, 2.22, -0.25, -0.52, 0.92],
      [-0.24, HEAD_H * 0.82, 0.12, 2.15, 0.25, 0.55, 0.90],
      // Top crown wild spikes
      [-0.11, HEAD_H * 1.00, 0.02, -0.35, 0.2, 0.55, 1.12],
      [0.04, HEAD_H * 1.04, -0.02, -0.45, 0.0, -0.35, 1.20],
      [0.16, HEAD_H * 0.98, 0.03, -0.25, -0.2, -0.65, 1.08],
      [-0.02, HEAD_H * 0.99, -0.15, -1.15, 0.0, 0.10, 1.10],
      // Back & sides
      [-0.22, HEAD_H * 0.78, -0.16, -1.8, 0.3, 0.75, 0.98],
      [0.22, HEAD_H * 0.78, -0.16, -1.8, -0.3, -0.75, 0.98],
      [0.0, HEAD_H * 0.82, -0.24, -2.0, 0.0, 0.0, 1.02],
    ];
    for (const [x, y, z, rx, ry, rz, s] of spikes) {
      const m = new THREE.Mesh(spikeGeo, hMat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.scale.set(s, s, s * 0.75);
      m.castShadow = true;
      g.add(m);
    }
  } else if (style === "pigtails") {
    // Smooth back/top hair cap + chunky rolled forehead bangs + side pigtails with ribbons
    g.add(buildHairCap(hMat, HEAD_H * 0.74, 1.12));

    const bangs = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.13, 0.24, 3, 0.055), hMat);
    bangs.position.set(0, HEAD_H * 0.89, 0.19);
    bangs.castShadow = true;
    g.add(bangs);

    const tieMat = stdMat(`ribbon|${ribbonColor}`, { color: ribbonColor, roughness: 0.45 });
    for (const side of [-1, 1] as const) {
      const tie = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), tieMat);
      tie.position.set(side * 0.31, HEAD_H * 0.75, 0.0);
      g.add(tie);

      const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.18, 6, 10), hMat);
      tail.position.set(side * 0.36, HEAD_H * 0.56, -0.02);
      tail.rotation.z = side * -0.32;
      tail.castShadow = true;
      g.add(tail);
    }
  } else if (style === "swoop") {
    g.add(buildHairCap(hMat, HEAD_H * 0.75, 1.11));

    const loaf = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.15, 0.48, 3, 0.065), hMat);
    loaf.position.set(0.02, HEAD_H * 0.95, 0.06);
    loaf.rotation.z = -0.06;
    loaf.castShadow = true;
    g.add(loaf);
  } else if (style === "bob") {
    g.add(buildHairCap(hMat, HEAD_H * 0.72, 1.14));

    const sideSweep = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.34, 0.30, 2, 0.04), hMat);
    sideSweep.position.set(0.26, HEAD_H * 0.62, 0.06);
    g.add(sideSweep);
  } else if (style === "bald_tufts") {
    for (const side of [-1, 1] as const) {
      const tuft = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.12, 4, 8), hMat);
      tuft.position.set(side * 0.27, HEAD_H * 0.58, -0.02);
      g.add(tuft);
    }
  } else if (style === "straw_hat") {
    const hatMat = stdMat(`straw|${hatColor}`, { color: hatColor, roughness: 0.78 });
    const ribMat = stdMat(`ribbon|${ribbonColor}`, { color: ribbonColor, roughness: 0.52 });
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.035, 24), hatMat);
    brim.position.set(0, HEAD_H * 0.88, 0);
    brim.castShadow = true;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.19, 20), hatMat);
    crown.position.set(0, HEAD_H * 0.98, 0);
    crown.castShadow = true;
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.312, 0.045, 20), ribMat);
    rib.position.set(0, HEAD_H * 0.91, 0);
    g.add(brim, crown, rib);
  } else if (style === "cap") {
    const cMat = stdMat(`cap|${hatColor}`, { color: hatColor, roughness: 0.65 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(HEAD_R * 1.07, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), cMat);
    dome.position.set(0, HEAD_H * 0.64, 0);
    const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.03, 18, 1, false, -0.9, 1.8), cMat);
    visor.position.set(0, HEAD_H * 0.72, 0.16);
    g.add(dome, visor);
  }
  return g;
}

type ActorInstance = {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Mesh;
  headGroup: THREE.Group;
  headMesh: THREE.Mesh;
  faceMesh: THREE.Mesh;
  faceCanvas: HTMLCanvasElement;
  faceTex: THREE.CanvasTexture;
  faceKey: string;
  armL: THREE.Group;
  armLMesh: THREE.Mesh;
  armR: THREE.Group;
  armRMesh: THREE.Mesh;
  legL: THREE.Group;
  legLMesh: THREE.Mesh;
  legR: THREE.Group;
  legRMesh: THREE.Mesh;
  badgeMesh: THREE.Mesh;
  badgeCanvas: HTMLCanvasElement;
  badgeTex: THREE.CanvasTexture;
  badgeKey: string;
  hairGroup: THREE.Group;
  hairKey: string;
  accKey: string;
  accTorso: THREE.Group;
  accArmL: THREE.Group;
  accArmR: THREE.Group;
  accLegL: THREE.Group;
  accLegR: THREE.Group;
};

function rebuildAccessories(inst: ActorInstance, o: BlockyOutfit): void {
  const acc = o.accessories;
  const key = JSON.stringify(acc ?? null) + `|${o.shoes ?? ""}`;
  if (inst.accKey === key) return;
  inst.accKey = key;

  inst.accTorso.clear();
  inst.accArmL.clear();
  inst.accArmR.clear();
  inst.accLegL.clear();
  inst.accLegR.clear();
  if (!acc) return;

  // 1. 3D Sleeveless Hoodie Vest (open front panels, back panel, rolled hood collar, pocket, pouch)
  if (acc.hoodieVest) {
    const vMat = stdMat(`vest|${acc.hoodieVest}`, { color: acc.hoodieVest, roughness: 0.72 });
    const dMat = stdMat(`vestDark|#202226`, { color: "#202226", roughness: 0.55 });
    const panelW = TORSO_W * 0.29;
    const panelH = TORSO_H * 0.84;
    const panelD = TORSO_D + 0.065;
    for (const side of [-1, 1] as const) {
      const panel = new THREE.Mesh(new RoundedBoxGeometry(panelW, panelH, panelD, 2, 0.03), vMat);
      panel.position.set(side * (TORSO_W * 0.5 - panelW * 0.45), TORSO_H * 0.54, 0);
      panel.castShadow = true;
      inst.accTorso.add(panel);
    }
    const back = new THREE.Mesh(new RoundedBoxGeometry(TORSO_W + 0.04, panelH, 0.14, 2, 0.03), vMat);
    back.position.set(0, TORSO_H * 0.54, -TORSO_D * 0.5 + 0.02);
    back.castShadow = true;
    inst.accTorso.add(back);

    // Rolled hood collar around neck
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.09, 10, 22), vMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.set(0, TORSO_H + 0.02, -0.02);
    collar.scale.set(1.22, 1.0, 0.85);
    collar.castShadow = true;
    inst.accTorso.add(collar);

    // Walkie/pouch block on right chest (-X) & pocket flap on left chest (+X)
    const walkie = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.20, 0.09, 2, 0.02), dMat);
    walkie.position.set(-0.22, TORSO_H * 0.62, TORSO_D * 0.5 + 0.04);
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.16, 0.05, 2, 0.015), vMat);
    pocket.position.set(0.24, TORSO_H * 0.62, TORSO_D * 0.5 + 0.03);
    inst.accTorso.add(walkie, pocket);
  }

  // 2. Left Upper Armband (+X arm)
  if (acc.armBandL) {
    const bMat = stdMat(`acc|${acc.armBandL}`, { color: acc.armBandL, roughness: 0.52 });
    const band = new THREE.Mesh(new RoundedBoxGeometry(ARM_W + 0.04, 0.12, ARM_D + 0.04, 2, 0.02), bMat);
    band.position.set(0, -0.18, 0);
    inst.accArmL.add(band);
  }

  // 3. Left Wristwatch (+X arm)
  if (acc.wristWatchL) {
    const wMat = stdMat(`acc|${acc.wristWatchL}`, { color: acc.wristWatchL, roughness: 0.42 });
    const strap = new THREE.Mesh(new RoundedBoxGeometry(ARM_W + 0.045, 0.08, ARM_D + 0.045, 2, 0.02), wMat);
    strap.position.set(0, -ARM_H + 0.24, 0);
    const face = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.11, 0.13, 2, 0.015), wMat);
    face.position.set(ARM_W * 0.5 + 0.02, -ARM_H + 0.24, 0);
    inst.accArmL.add(strap, face);
  }

  // 4. Right Glove + Chunky Wrist Communicator (-X arm, covers full bottom hand tip)
  if (acc.gloveR) {
    const gMat = stdMat(`acc|${acc.gloveR}`, { color: acc.gloveR, roughness: 0.48 });
    const cuff = new THREE.Mesh(new RoundedBoxGeometry(ARM_W + 0.04, 0.31, ARM_D + 0.04, 2, 0.03), gMat);
    cuff.position.set(0, -ARM_H + 0.28, 0);
    const screen = new THREE.Mesh(
      new RoundedBoxGeometry(0.06, 0.17, 0.19, 2, 0.015),
      stdMat("commScreen", { color: "#15181e", roughness: 0.22, metalness: 0.3 }),
    );
    screen.position.set(-ARM_W * 0.5 - 0.02, -ARM_H + 0.33, 0);
    inst.accArmR.add(cuff, screen);
  }

  // 5. Chunky 3D High-Top Boots
  if (acc.bootsStyle === "chunky_boots") {
    const bootCol = acc.bootAccent ?? "#df8c3a";
    const darkCol = o.shoes ?? "#2b2d32";
    const bootMat = stdMat(`boot|${bootCol}`, { color: bootCol, roughness: 0.52 });
    const darkMat = stdMat(`bootD|${darkCol}`, { color: darkCol, roughness: 0.58 });
    for (const grp of [inst.accLegL, inst.accLegR]) {
      const collar = new THREE.Mesh(new RoundedBoxGeometry(LEG_W + 0.055, 0.11, LEG_D + 0.055, 2, 0.03), darkMat);
      collar.position.set(0, -LEG_H * 0.68, 0);
      const upper = new THREE.Mesh(new RoundedBoxGeometry(LEG_W + 0.04, 0.22, LEG_D + 0.08, 3, 0.04), bootMat);
      upper.position.set(0, -LEG_H + 0.13, 0.02);
      const sole = new THREE.Mesh(new RoundedBoxGeometry(LEG_W + 0.06, 0.08, LEG_D + 0.12, 2, 0.025), darkMat);
      sole.position.set(0, -LEG_H + 0.03, 0.03);
      grp.add(collar, upper, sole);
    }
  }
}

function createActorInstance(): ActorInstance {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = LEG_H;
  root.add(bodyPivot);

  const torso = new THREE.Mesh(GEO_TORSO);
  torso.position.y = TORSO_H * 0.5;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  const headGroup = new THREE.Group();
  headGroup.position.y = TORSO_H;
  bodyPivot.add(headGroup);

  const headMesh = new THREE.Mesh(GEO_HEAD);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  const faceCanvas = document.createElement("canvas");
  faceCanvas.width = 512;
  faceCanvas.height = 512;
  const faceTex = new THREE.CanvasTexture(faceCanvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  faceTex.anisotropy = 4;
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    transparent: true,
    alphaTest: 0.04,
    roughness: 0.55,
    depthWrite: false,
  });
  const faceMesh = new THREE.Mesh(GEO_FACE, faceMat);
  headGroup.add(faceMesh);

  const armL = new THREE.Group();
  armL.position.set(TORSO_W * 0.5 + ARM_W * 0.5 + 0.015, TORSO_H - 0.14, 0);
  const armLMesh = new THREE.Mesh(GEO_ARM);
  armLMesh.castShadow = true;
  armLMesh.receiveShadow = true;
  armL.add(armLMesh);
  bodyPivot.add(armL);

  const armR = new THREE.Group();
  armR.position.set(-(TORSO_W * 0.5 + ARM_W * 0.5 + 0.015), TORSO_H - 0.14, 0);
  const armRMesh = new THREE.Mesh(GEO_ARM);
  armRMesh.castShadow = true;
  armRMesh.receiveShadow = true;
  armR.add(armRMesh);
  bodyPivot.add(armR);

  const legL = new THREE.Group();
  legL.position.set(LEG_W * 0.5 + 0.01, 0, 0);
  const legLMesh = new THREE.Mesh(GEO_LEG);
  legLMesh.castShadow = true;
  legLMesh.receiveShadow = true;
  legL.add(legLMesh);
  bodyPivot.add(legL);

  const legR = new THREE.Group();
  legR.position.set(-(LEG_W * 0.5 + 0.01), 0, 0);
  const legRMesh = new THREE.Mesh(GEO_LEG);
  legRMesh.castShadow = true;
  legRMesh.receiveShadow = true;
  legR.add(legRMesh);
  bodyPivot.add(legR);

  // Glowing forearm badge plane (re-parented onto left/right arm as needed)
  const badgeCanvas = document.createElement("canvas");
  badgeCanvas.width = 256;
  badgeCanvas.height = 112;
  const badgeTex = new THREE.CanvasTexture(badgeCanvas);
  badgeTex.colorSpace = THREE.SRGBColorSpace;
  const badgeMat = new THREE.MeshStandardMaterial({
    map: badgeTex,
    emissiveMap: badgeTex,
    emissive: new THREE.Color("#ffffff"),
    emissiveIntensity: 1.45,
    transparent: true,
    alphaTest: 0.05,
    roughness: 0.25,
    depthWrite: false,
  });
  const badgeMesh = new THREE.Mesh(GEO_BADGE_PLANE, badgeMat);
  badgeMesh.visible = false;
  armR.add(badgeMesh);

  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  const accTorso = new THREE.Group();
  const accArmL = new THREE.Group();
  const accArmR = new THREE.Group();
  const accLegL = new THREE.Group();
  const accLegR = new THREE.Group();
  bodyPivot.add(accTorso);
  armL.add(accArmL);
  armR.add(accArmR);
  legL.add(accLegL);
  legR.add(accLegR);

  return {
    root,
    bodyPivot,
    torso,
    headGroup,
    headMesh,
    faceMesh,
    faceCanvas,
    faceTex,
    faceKey: "",
    armL,
    armLMesh,
    armR,
    armRMesh,
    legL,
    legLMesh,
    legR,
    legRMesh,
    badgeMesh,
    badgeCanvas,
    badgeTex,
    badgeKey: "",
    hairGroup,
    hairKey: "",
    accKey: "",
    accTorso,
    accArmL,
    accArmR,
    accLegL,
    accLegR,
  };
}

function updateArmBadge(inst: ActorInstance, spec?: ArmBadgeSpec): void {
  if (!spec) {
    inst.badgeMesh.visible = false;
    return;
  }
  inst.badgeMesh.visible = true;
  const armTarget = spec.arm === "left" ? inst.armL : inst.armR;
  if (inst.badgeMesh.parent !== armTarget) {
    armTarget.add(inst.badgeMesh);
  }
  const face = spec.face ?? "back";
  const rz = spec.rotZ ?? 0;
  if (face === "front") {
    inst.badgeMesh.position.set(0, -0.58, ARM_D * 0.5 + 0.006);
    inst.badgeMesh.rotation.set(0, 0, rz);
  } else if (face === "back") {
    inst.badgeMesh.position.set(0, -0.58, -(ARM_D * 0.5 + 0.006));
    inst.badgeMesh.rotation.set(0, Math.PI, rz);
  } else {
    const s = spec.arm === "left" ? 1 : -1;
    inst.badgeMesh.position.set(s * (ARM_W * 0.5 + 0.006), -0.58, 0);
    inst.badgeMesh.rotation.set(0, s * Math.PI * 0.5, rz);
  }

  const key = `${spec.text}|${spec.color ?? "#ffffff"}|${spec.glowColor ?? "#a8eeff"}`;
  if (inst.badgeKey === key) return;
  inst.badgeKey = key;

  const g = inst.badgeCanvas.getContext("2d")!;
  g.clearRect(0, 0, 256, 112);
  g.font = "900 58px 'Arial Rounded MT Bold', 'Arial Black', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.shadowColor = spec.glowColor ?? "#ffffff";
  g.shadowBlur = 18;
  g.fillStyle = spec.color ?? "#ffffff";
  g.fillText(spec.text, 128, 58);
  g.shadowBlur = 6;
  g.fillText(spec.text, 128, 58);
  inst.badgeTex.needsUpdate = true;
}

function solvePose(
  pose: ActorPosePreset,
  phase: number,
  ov?: ActorPoseOverride,
): Required<ActorPoseOverride> {
  const s = Math.sin(phase);
  const c = Math.cos(phase);
  const res: Required<ActorPoseOverride> = {
    armL: [0, 0, 0.08],
    armR: [0, 0, -0.08],
    legL: [0, 0, 0],
    legR: [0, 0, 0],
    head: [0, 0, 0],
    torso: [0, 0, 0],
    hipY: LEG_H,
  };

  switch (pose) {
    case "idle":
      res.armL = [0.05 * s, 0, 0.08 + 0.02 * c];
      res.armR = [-0.05 * s, 0, -0.08 - 0.02 * c];
      res.head = [0.03 * Math.sin(phase * 0.5), 0, 0];
      break;
    case "walk":
      res.armL = [-0.55 * s, 0, 0.1];
      res.armR = [0.55 * s, 0, -0.1];
      res.legL = [0.62 * s, 0, 0];
      res.legR = [-0.62 * s, 0, 0];
      res.hipY = LEG_H + Math.abs(c) * 0.05;
      break;
    case "run":
      res.armL = [-1.05 * s, 0, 0.18];
      res.armR = [1.05 * s, 0, -0.18];
      res.legL = [1.02 * s, 0, 0];
      res.legR = [-1.02 * s, 0, 0];
      res.torso = [0.16, 0, 0];
      res.hipY = LEG_H + Math.abs(c) * 0.10;
      break;
    case "swim":
      res.torso = [1.38, 0, 0.08 * s];
      res.head = [-0.85, 0, 0];
      res.armL = [-2.5 + 0.65 * s, 0, 0.35];
      res.armR = [-2.5 - 0.65 * s, 0, -0.35];
      res.legL = [0.45 * s, 0, 0];
      res.legR = [-0.45 * s, 0, 0];
      res.hipY = LEG_H + 0.12 * Math.sin(phase * 0.8);
      break;
    case "tread_water":
      res.armL = [-0.4 + 0.35 * s, 0, 0.85 + 0.25 * c];
      res.armR = [-0.4 - 0.35 * s, 0, -0.85 - 0.25 * c];
      res.legL = [0.4 * s, 0, 0];
      res.legR = [-0.4 * s, 0, 0];
      res.hipY = LEG_H + 0.07 * s;
      break;
    case "dive":
      res.torso = [1.75, 0, 0];
      res.head = [-0.65, 0, 0];
      res.armL = [-2.85, 0, 0.18];
      res.armR = [-2.85, 0, -0.18];
      res.legL = [0.12, 0, 0];
      res.legR = [-0.12, 0, 0];
      break;
    case "sit_edge":
      res.legL = [-1.42 + 0.10 * s, 0, 0];
      res.legR = [-1.42 - 0.10 * s, 0, 0];
      res.armL = [0.22, 0, 0.22];
      res.armR = [0.22, 0, -0.22];
      res.hipY = 0.22;
      break;
    case "lie_bed":
      res.torso = [-1.52, 0, 0];
      res.head = [0.35, 0, 0];
      res.armL = [0.1, 0, 0.15];
      res.armR = [-1.15 + 0.06 * s, 0.25, -0.15];
      res.hipY = 0.24;
      break;
    case "panic_wave":
      res.armL = [-2.35 + 0.38 * s, 0, 0.45 + 0.18 * c];
      res.armR = [-2.35 - 0.38 * s, 0, -0.45 - 0.18 * c];
      res.legL = [0.18 * s, 0, 0];
      res.legR = [-0.18 * s, 0, 0];
      res.head = [-0.08, 0.12 * s, 0.06 * c];
      break;
    case "cheer":
      res.armL = [-2.7 + 0.15 * s, 0, 0.28];
      res.armR = [-2.7 - 0.15 * s, 0, -0.28];
      res.hipY = LEG_H + Math.abs(s) * 0.14;
      break;
    case "hold_arm_up":
      res.armL = [0.12, 0, 0.14];
      res.armR = [-1.48 + 0.04 * s, -0.28, -0.14];
      res.head = [0.12, -0.18, 0];
      break;
    case "hold_stack":
      res.armL = [-0.88, -0.35, 0.16];
      res.armR = [-0.88, 0.35, -0.16];
      res.head = [0.18, 0, 0];
      break;
    case "shiver":
      res.armL = [-0.45, -0.25, 0.12 + 0.06 * Math.sin(phase * 5)];
      res.armR = [-0.45, 0.25, -0.12 - 0.06 * Math.sin(phase * 5)];
      res.legL = [0.06 * Math.sin(phase * 6), 0, 0];
      res.legR = [-0.06 * Math.sin(phase * 6), 0, 0];
      res.torso = [0.06, 0, 0.03 * Math.sin(phase * 7)];
      break;
  }

  if (ov) {
    if (ov.armL) res.armL = ov.armL;
    if (ov.armR) res.armR = ov.armR;
    if (ov.legL) res.legL = ov.legL;
    if (ov.legR) res.legR = ov.legR;
    if (ov.head) res.head = ov.head;
    if (ov.torso) res.torso = ov.torso;
    if (ov.hipY !== undefined) res.hipY = ov.hipY;
  }
  return res;
}

export class BlockyCastManager {
  readonly root = new THREE.Group();
  private pool = new Map<string, ActorInstance>();

  update(actors: ActorFrame[]): void {
    const activeIds = new Set<string>();

    for (const a of actors) {
      activeIds.add(a.id);
      let inst = this.pool.get(a.id);
      if (!inst) {
        inst = createActorInstance();
        this.pool.set(a.id, inst);
        this.root.add(inst.root);
      }

      if (a.visible === false) {
        inst.root.visible = false;
        continue;
      }
      inst.root.visible = true;

      const scale = a.outfit.scale ?? 1.0;
      inst.root.position.set(...a.pos);
      inst.root.rotation.set(a.pitch ?? 0, a.yaw ?? 0, a.roll ?? 0, "YXZ");
      inst.root.scale.setScalar(scale);

      // Materials
      const skinMat = stdMat(`skin|${a.outfit.skin}`, { color: a.outfit.skin, roughness: 0.56 });
      const torsoMat = stdMat(`torso|${a.outfit.shirt}|${a.outfit.shirt2 ?? ""}|${a.outfit.skin}|${a.outfit.shirtPattern ?? "solid"}`, {
        map: makeTorsoTex(a.outfit),
        roughness: 0.64,
      });
      const armMat = stdMat(`arm|${a.outfit.shirt}|${a.outfit.skin}|${(a.outfit.sleeveRatio ?? 0.42).toFixed(2)}`, {
        map: makeArmTex(a.outfit),
        roughness: 0.60,
      });
      const bStyle = a.outfit.accessories?.bootsStyle ?? "sneakers";
      const pTrim = a.outfit.accessories?.pantsTrim ?? "";
      const bAcc = a.outfit.accessories?.bootAccent ?? "#df8c3a";
      const legMat = stdMat(`leg|${a.outfit.pants}|${a.outfit.shoes ?? "#24262b"}|${a.outfit.skin}|${a.outfit.shoelaces !== false ? 1 : 0}|${bStyle}|${pTrim}|${bAcc}`, {
        map: makeLegTex(a.outfit),
        roughness: 0.66,
      });

      inst.headMesh.material = skinMat;
      inst.torso.material = torsoMat;
      inst.armLMesh.material = armMat;
      inst.armRMesh.material = armMat;
      inst.legLMesh.material = legMat;
      inst.legRMesh.material = legMat;

      // 3D Outfit Accessories
      rebuildAccessories(inst, a.outfit);

      // Hair / Hat
      const hStyle = a.outfit.hairStyle ?? "none";
      const hCol = a.outfit.hairColor ?? "#5e3d28";
      const hatCol = a.outfit.hatColor ?? "#e8cf97";
      const ribCol = a.outfit.ribbonColor ?? "#e87e8e";
      const hKey = `${hStyle}|${hCol}|${hatCol}|${ribCol}`;
      if (inst.hairKey !== hKey) {
        inst.hairKey = hKey;
        inst.headGroup.remove(inst.hairGroup);
        inst.hairGroup = buildHairMesh(hStyle, hCol, hatCol, ribCol);
        inst.headGroup.add(inst.hairGroup);
      }

      // Expressive 2D Face
      const fOpts = {
        expr: a.expr,
        skin: a.outfit.skin,
        eyeStyle: a.eyeStyle ?? a.outfit.eyeStyle,
        browColor: a.browColor ?? a.outfit.browColor,
        talkOpen: a.talkOpen,
        blink: a.blink,
        lookX: a.lookX,
        lookY: a.lookY,
        glasses: a.outfit.glasses,
        sweat: a.sweat,
      };
      const fKey = faceCacheKey(fOpts);
      if (inst.faceKey !== fKey) {
        inst.faceKey = fKey;
        drawBlockyFace(inst.faceCanvas.getContext("2d")!, fOpts);
        inst.faceTex.needsUpdate = true;
      }

      // Pose
      const p = solvePose(a.pose, a.phase ?? 0, a.poseOverride);
      inst.bodyPivot.position.y = p.hipY;
      inst.bodyPivot.rotation.set(p.torso[0], p.torso[1], p.torso[2]);
      inst.headGroup.rotation.set(p.head[0], p.head[1], p.head[2]);
      inst.armL.rotation.set(p.armL[0], p.armL[1], p.armL[2]);
      inst.armR.rotation.set(p.armR[0], p.armR[1], p.armR[2]);
      inst.legL.rotation.set(p.legL[0], p.legL[1], p.legL[2]);
      inst.legR.rotation.set(p.legR[0], p.legR[1], p.legR[2]);

      // Forearm glowing badge
      updateArmBadge(inst, a.armBadge);
    }

    for (const [id, inst] of this.pool) {
      if (!activeIds.has(id)) {
        inst.root.visible = false;
      }
    }
  }
}
