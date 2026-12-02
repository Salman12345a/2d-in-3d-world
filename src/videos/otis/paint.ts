// Canvas2D textures for Elisha Otis 1854 Crystal Palace + Safety Hoist + 1880s/Manhattan Skyline.
// Reuses HD painters from ../tacoma/paint and adds custom crystal-hall arches, ratchet rails, rope, brass cage, banners & skyscrapers.
import * as THREE from "three";
import { ctex, rng, jit } from "../tacoma/paint";
export {
  ctex, rep, planksHD, stoneHD, brick, cloudHD, CLOUD_DAY, CLOUD_GOLD, facadeHD, roofHD, cobbleHD, grassHD, beam,
} from "../tacoma/paint";

/** Crystal Palace iron-and-glass exhibition arcade wall (cream/sky glass panes + cast-iron arched mullions) */
export const palaceWallTex = (key = "palaceWall") =>
  ctex(key, 1024, 1024, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 0, 1024);
    gr.addColorStop(0, "#e2eef8");
    gr.addColorStop(0.65, "#c5daf0");
    gr.addColorStop(1, "#9eb3c9");
    g.fillStyle = gr;
    g.fillRect(0, 0, 1024, 1024);
    // warm translucent diagonal sky glints
    g.fillStyle = "rgba(255, 250, 235, 0.28)";
    g.beginPath(); g.moveTo(140, 0); g.lineTo(360, 0); g.lineTo(120, 1024); g.lineTo(0, 1024); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(680, 0); g.lineTo(840, 0); g.lineTo(540, 1024); g.lineTo(420, 1024); g.closePath(); g.fill();
    // cast-iron lattice mullions (soft warm charcoal-slate, never solid black)
    g.strokeStyle = "#4d596b";
    g.lineWidth = 14;
    for (const x of [0, 256, 512, 768, 1024]) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 1024); g.stroke();
    }
    g.lineWidth = 10;
    for (let y = 128; y < 1024; y += 180) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke();
    }
    // semicircular Victorian arch heads across bays
    g.lineWidth = 14;
    for (const cx of [128, 384, 640, 896]) {
      g.beginPath(); g.arc(cx, 256, 118, Math.PI, 0); g.stroke();
    }
    // subtle glass dust blotches
    for (let i = 0; i < 16; i++) {
      g.fillStyle = `rgba(255, 255, 255, ${0.06 + r() * 0.06})`;
      g.beginPath(); g.arc(r() * 1024, r() * 1024, 40 + r() * 90, 0, Math.PI * 2); g.fill();
    }
  });

/** Brushed exhibition oak herringbone/parquet floor (bright warm honey planks, thin seams) */
export const hallFloorTex = () =>
  ctex("hallFloor", 1024, 1024, (g, r) => {
    const fills = ["#e8be8b", "#dfb27d", "#eec796", "#d7a974"];
    for (let row = 0; row < 16; row++) {
      const y = row * 64;
      g.fillStyle = fills[row % fills.length];
      g.fillRect(0, y, 1024, 64);
      g.strokeStyle = "rgba(120, 72, 34, 0.14)";
      g.lineWidth = 2;
      for (let k = 0; k < 3; k++) {
        const gy = y + 14 + r() * 36;
        g.beginPath(); g.moveTo(0, gy); g.bezierCurveTo(320, gy + 4, 680, gy - 4, 1024, gy); g.stroke();
      }
      g.fillStyle = "#8a5630";
      g.fillRect(0, y, 1024, 3);
      const cut = ((row * 317) % 900) + 60;
      g.fillRect(cut, y, 3, 64);
    }
  });

/** Braided hempen lifting rope texture */
export const ropeTex = () =>
  ctex("hempRope", 128, 512, (g) => {
    g.fillStyle = "#cfa063";
    g.fillRect(0, 0, 128, 512);
    for (let y = -128; y < 640; y += 36) {
      g.fillStyle = "#9e7039";
      g.beginPath();
      g.moveTo(0, y); g.lineTo(128, y + 48); g.lineTo(128, y + 62); g.lineTo(0, y + 14); g.closePath(); g.fill();
      g.fillStyle = "rgba(255, 240, 210, 0.35)";
      g.fillRect(16, y + 12, 36, 12);
    }
  });

/** Steel toothed guide rail backing texture (paired with 3D physical sawtooth blocks) */
export const steelMetalTex = (key = "steelMatcap", base = "#667185", hi = "#b9c4d6") =>
  ctex(key, 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, base);
    gr.addColorStop(0.28, hi);
    gr.addColorStop(0.45, base);
    gr.addColorStop(1, "#444d5e");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255, 255, 255, 0.25)";
    g.fillRect(58, 0, 18, 256);
  });

/** Vintage 1854 exhibition placard: "1854 CRYSTAL PALACE / OTIS SAFETY HOIST" */
export const bannerTex = () => {
  const t = ctex("otisBanner", 1024, 320, (g) => {
    g.fillStyle = "#8c262b";
    g.fillRect(0, 0, 1024, 320);
    g.strokeStyle = "#f2c968";
    g.lineWidth = 14;
    g.strokeRect(18, 18, 988, 284);
    g.strokeStyle = "#241726";
    g.lineWidth = 6;
    g.strokeRect(30, 30, 964, 260);
    g.fillStyle = "#fff4d6";
    g.font = "bold 76px Georgia, serif";
    g.textAlign = "center";
    g.fillText("1854 CRYSTAL PALACE", 512, 132);
    g.fillStyle = "#ffd66b";
    g.font = "bold 52px Georgia, serif";
    g.fillText("OTIS SAFETY ELEVATOR", 512, 224);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

/** 1880s brass openwork passenger elevator grille */
export const brassCabTex = () =>
  ctex("brassCab", 512, 512, (g) => {
    g.clearRect(0, 0, 512, 512);
    // opaque warm mahogany lower wainscoting
    g.fillStyle = "#8a4626";
    g.fillRect(0, 300, 512, 212);
    g.strokeStyle = "#d9a94e";
    g.lineWidth = 10;
    g.strokeRect(8, 304, 496, 200);
    // open translucent glass upper section with brass diamond bars
    g.fillStyle = "rgba(180, 220, 250, 0.28)";
    g.fillRect(0, 0, 512, 300);
    g.strokeStyle = "#deb354";
    g.lineWidth = 14;
    g.strokeRect(6, 6, 500, 500);
    g.lineWidth = 7;
    for (let x = 64; x < 512; x += 64) {
      g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 300); g.stroke();
    }
  });

/** Skyscraper facade texture (Limestone, Brick, or Art Deco Stone with sunlit window rows) */
export const skyscraperTex = (key: string, wallHex: string, trimHex = "#e8dfc8") =>
  ctex(key, 512, 1024, (g, r) => {
    g.fillStyle = wallHex;
    g.fillRect(0, 0, 512, 1024);
    for (let row = 0; row < 16; row++) {
      const y = row * 64;
      // cornice band every 4 floors
      if (row % 4 === 0) {
        g.fillStyle = trimHex;
        g.fillRect(0, y, 512, 8);
      }
      for (let col = 0; col < 6; col++) {
        const x = 18 + col * 82, wy = y + 14;
        g.fillStyle = trimHex;
        g.fillRect(x - 3, wy - 3, 54, 44);
        const lit = r() > 0.72;
        g.fillStyle = lit ? "#ffe8a3" : jit(r, "#637eb8", 0.14, 8, 0.15);
        g.fillRect(x, wy, 48, 38);
        // diagonal glint
        g.fillStyle = "rgba(255,255,255,0.45)";
        g.beginPath(); g.moveTo(x + 8, wy); g.lineTo(x + 22, wy); g.lineTo(x, wy + 24); g.lineTo(x, wy + 12); g.closePath(); g.fill();
      }
    }
  });
