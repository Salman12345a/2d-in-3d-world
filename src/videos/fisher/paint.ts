// Canvas2D textures for "The Three Fishermen":
// Woven willow baskets, gleaming silver-blue fish piles, grilled golden fish, striped market awning,
// brass-clasped treasure chest, coastal lighthouse stripes, woven fishing net mesh, boat hull & morning sign.
import * as THREE from "three";
import { ctex } from "../tacoma/paint";
export {
  ctex, rep, planksHD, stoneHD, brick, cloudHD, CLOUD_DAY, CLOUD_GOLD, cobbleHD, facadeHD, roofHD, grassHD, water, beam,
} from "../tacoma/paint";

/** Woven wicker fish basket texture */
export const basketTex = () =>
  ctex("wickerBasket", 256, 256, (g) => {
    g.fillStyle = "#b88246";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 24) {
      for (let x = 0; x < 256; x += 32) {
        const odd = ((x / 32 + y / 24) | 0) % 2;
        g.fillStyle = odd ? "#cf9757" : "#96632c";
        g.fillRect(x + 2, y + 2, 28, 20);
        g.strokeStyle = "#4d2f12";
        g.lineWidth = 2;
        g.strokeRect(x + 2, y + 2, 28, 20);
      }
    }
  });

/** Silver-blue freshly caught fish cluster mound texture */
export const fishPileTex = () =>
  ctex("fishPile", 256, 256, (g, r) => {
    g.fillStyle = "#477ea3";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 42; i++) {
      const cx = 20 + r() * 216, cy = 20 + r() * 216, ang = (r() - 0.5) * 1.4;
      g.save();
      g.translate(cx, cy);
      g.rotate(ang);
      g.fillStyle = i % 3 ? "#b8e2f5" : "#80bede";
      g.beginPath(); g.ellipse(0, 0, 26, 11, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#223447"; g.lineWidth = 2.5; g.stroke();
      g.beginPath(); g.moveTo(22, 0); g.lineTo(36, -10); g.lineTo(36, 10); g.closePath();
      g.fillStyle = "#629abf"; g.fill(); g.stroke();
      g.fillStyle = "#16202b"; g.beginPath(); g.arc(-14, -2, 2.5, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  });

/** Red-and-cream striped market stall canopy */
export const awningTex = () =>
  ctex("marketAwning", 256, 256, (g) => {
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#f7ecd9" : "#d44638";
      g.fillRect(i * 32, 0, 32, 256);
      g.fillStyle = "rgba(0,0,0,0.08)";
      g.fillRect(i * 32 + 28, 0, 4, 256);
    }
  });

/** Red-and-white coastal lighthouse tower stripes */
export const lighthouseTex = () =>
  ctex("lighthouseStr", 256, 512, (g) => {
    for (let i = 0; i < 6; i++) {
      g.fillStyle = i % 2 ? "#f4f2eb" : "#cf3c32";
      g.fillRect(0, i * 86, 256, 86);
    }
    g.strokeStyle = "#3b2c2a";
    g.lineWidth = 3;
    for (let i = 1; i < 6; i++) {
      g.beginPath(); g.moveTo(0, i * 86); g.lineTo(256, i * 86); g.stroke();
    }
  });

/** Braided rope fishing net mesh texture */
export const netMeshTex = () =>
  ctex("netMesh", 256, 256, (g) => {
    g.fillStyle = "#b0844c";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#4f3618";
    g.lineWidth = 5;
    for (let k = -256; k < 512; k += 28) {
      g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke();
      g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke();
    }
    g.fillStyle = "rgba(255, 232, 188, 0.25)";
    for (let k = 0; k < 256; k += 28) g.fillRect(0, k, 256, 3);
  });

/** Heavy brass-strapped oak savings chest texture */
export const chestTex = () =>
  ctex("chestOak", 256, 256, (g) => {
    g.fillStyle = "#7a4d28";
    g.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 36) {
      g.fillStyle = "#593418"; g.fillRect(0, y, 256, 4);
    }
    g.fillStyle = "#e0b341";
    for (const bx of [18, 214]) g.fillRect(bx, 0, 24, 256);
    g.fillStyle = "#ffd66b";
    g.fillRect(108, 92, 40, 56);
    g.strokeStyle = "#36200c"; g.lineWidth = 4;
    g.strokeRect(108, 92, 40, 56);
  });

/** Painted boat hull planks (ocean navy / warm cream / ochre trim) */
export const boatHullTex = (hull = "#2e6ba6", stripe = "#f2ebe0") =>
  ctex("hull" + hull, 256, 256, (g) => {
    g.fillStyle = hull;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = stripe;
    g.fillRect(0, 44, 256, 34);
    g.fillStyle = "#c94338";
    g.fillRect(0, 200, 256, 56);
    g.strokeStyle = "#1f252e";
    g.lineWidth = 3;
    for (let y = 24; y < 256; y += 32) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    }
  });

/** Unlit pier sign ("NEXT MORNING") and fish stand sign ("FRESH FISH") */
export const harborSignTex = (key: string, line1: string, line2 = "", bg = "#f2dec0", ink = "#2e1f14") => {
  const t = ctex(key, 512, 256, (g) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, 512, 256);
    g.strokeStyle = "#6e4728";
    g.lineWidth = 18;
    g.strokeRect(10, 10, 492, 236);
    g.fillStyle = ink;
    g.font = "bold 64px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (line2) {
      g.fillText(line1, 256, 86);
      g.fillText(line2, 256, 170);
    } else {
      g.fillText(line1, 256, 128);
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

// ======================== UPGRADED SET-DRESSING TEXTURES ========================

/** Coiled hemp rope texture for dockside bollards and coils */
export const ropeTex = () =>
  ctex("ropeCoil", 256, 256, (g) => {
    g.fillStyle = "#bfa06a";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#7a5228";
    g.lineWidth = 6;
    for (let y = 4; y < 256; y += 16) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 4); g.stroke();
    }
    // Twist highlights
    g.strokeStyle = "rgba(255,230,180,0.3)";
    g.lineWidth = 3;
    for (let y = 10; y < 256; y += 16) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y + 2); g.stroke();
    }
  });

/** Rustic wooden barrel texture with iron hoops */
export const barrelTex = () =>
  ctex("barrelWood", 256, 256, (g) => {
    g.fillStyle = "#8a5a34";
    g.fillRect(0, 0, 256, 256);
    // Plank lines
    g.strokeStyle = "#5a3418";
    g.lineWidth = 3;
    for (let x = 0; x < 256; x += 36) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke();
    }
    // Iron hoops
    g.fillStyle = "#4d5a68";
    g.fillRect(0, 20, 256, 14);
    g.fillRect(0, 110, 256, 14);
    g.fillRect(0, 222, 256, 14);
    // Hoop highlights
    g.fillStyle = "rgba(200,210,220,0.25)";
    g.fillRect(0, 22, 256, 4);
    g.fillRect(0, 112, 256, 4);
    g.fillRect(0, 224, 256, 4);
  });

/** Cloth sack texture for piled burlap/grain sacks */
export const sackTex = () =>
  ctex("burlap", 256, 256, (g) => {
    g.fillStyle = "#c9a86c";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#8a6a3c";
    g.lineWidth = 2;
    for (let y = 0; y < 256; y += 10) {
      g.beginPath();
      for (let x = 0; x <= 256; x += 4) g.lineTo(x, y + Math.sin(x * 0.1 + y) * 1.5);
      g.stroke();
    }
    for (let x = 0; x < 256; x += 10) {
      g.beginPath();
      for (let y2 = 0; y2 <= 256; y2 += 4) g.lineTo(x + Math.sin(y2 * 0.12) * 1.2, y2);
      g.stroke();
    }
  });

/** Hanging lantern body — warm glowing amber */
export const lanternTex = () =>
  ctex("lantern", 128, 128, (g) => {
    // Metal frame
    g.fillStyle = "#2e2a24";
    g.fillRect(48, 0, 32, 128);
    // Glass pane glow
    g.fillStyle = "#ffcf5a";
    g.beginPath(); g.arc(64, 64, 36, 0, Math.PI * 2); g.fill();
    // Inner bright core
    g.fillStyle = "#ffe8a0";
    g.beginPath(); g.arc(64, 64, 18, 0, Math.PI * 2); g.fill();
    // Frame lines
    g.strokeStyle = "#1e1a14";
    g.lineWidth = 4;
    g.strokeRect(28, 10, 72, 108);
    g.beginPath(); g.moveTo(28, 64); g.lineTo(100, 64); g.stroke();
  });

/** Canvas/fabric texture for flags and sails */
export const fabricTex = (col1 = "#e8d8b8", col2 = "#d4c098") =>
  ctex("fabric" + col1, 256, 256, (g) => {
    g.fillStyle = col1;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = col2;
    g.lineWidth = 2;
    for (let y = 0; y < 256; y += 8) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke();
    }
  });
