// Canvas2D textures for "The Engineer Who Froze the Ground":
// Quarry earth strata, chilled freeze pipes, cryo snowflake chiller, circular pipe blueprint,
// wet sand & pore ice crystals, foaming flood water, modern concrete tunnel segments & TBM cutterhead.
import * as THREE from "three";
import { ctex } from "../tacoma/paint";
export {
  ctex, rep, planksHD, stoneHD, brick, cloudHD, CLOUD_DAY, CLOUD_GOLD, cobbleHD, beam,
} from "../tacoma/paint";

/** Earth soil & wet gravel strata cross-section texture */
export const soilTex = (key = "soilEarth", base = "#8c5d38", dark = "#5b3921", wet = false) =>
  ctex(key, 512, 512, (g, r) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 512, 512);
    // sedimentary soil horizontal ribbons
    for (let y = 0; y < 512; y += 64) {
      g.fillStyle = y % 128 ? dark : "rgba(182, 132, 82, 0.25)";
      g.globalAlpha = y % 128 ? 0.22 : 0.35;
      g.fillRect(0, y, 512, 22 + r() * 14);
    }
    g.globalAlpha = 1;
    // pebble / sand grain stipple with wet pore glint if wet=true
    for (let i = 0; i < 220; i++) {
      const x = r() * 512, y = r() * 512, rad = 5 + r() * 14;
      g.fillStyle = wet && i % 4 === 0 ? "#4ab8e8" : (i % 2 ? dark : "#a8794f");
      g.globalAlpha = wet && i % 4 === 0 ? 0.55 : 0.45;
      g.beginPath(); g.arc(x, y, rad, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1;
  });

/** Brushed galvanized steel / frozen brine pipe texture with frost rime gradient */
export const steelPipeTex = (key = "steelPipe", frosted = false) =>
  ctex(key, 256, 256, (g) => {
    const gr = g.createLinearGradient(0, 0, 256, 0);
    gr.addColorStop(0, frosted ? "#5b7f9c" : "#5a6678");
    gr.addColorStop(0.28, frosted ? "#e6faff" : "#d0dce8");
    gr.addColorStop(0.45, frosted ? "#74b8d8" : "#7e8b9f");
    gr.addColorStop(1, frosted ? "#39526c" : "#3d4654");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "rgba(255,255,255,0.32)";
    g.fillRect(62, 0, 18, 256);
    if (frosted) {
      g.fillStyle = "rgba(145, 240, 255, 0.26)";
      for (let y = 0; y < 256; y += 24) g.fillRect(0, y, 256, 6);
    }
  });

/** Crystalline ice jacket texture with radial white/cyan fracture seams */
export const iceCrystalTex = () =>
  ctex("iceCrystal", 512, 512, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, "#7ae8ff");
    gr.addColorStop(0.5, "#3dc2f5");
    gr.addColorStop(1, "#1c8bd6");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(240, 252, 255, 0.72)";
    for (let i = 0; i < 42; i++) {
      const cx = r() * 512, cy = r() * 512;
      g.lineWidth = 2 + r() * 3;
      g.beginPath();
      g.moveTo(cx, cy);
      for (let s = 0; s < 3; s++) g.lineTo(cx + (r() - 0.5) * 90, cy + (r() - 0.5) * 90);
      g.stroke();
    }
  });

/** Blueprint easel diagram showing a circular ring of freezing pipes around the mine shaft */
export const blueprintRingTex = () => {
  const t = ctex("bpRing", 512, 384, (g) => {
    g.fillStyle = "#1d4e89";
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = "rgba(180, 224, 255, 0.22)";
    g.lineWidth = 2;
    for (let x = 32; x < 512; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 384); g.stroke(); }
    for (let y = 32; y < 384; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
    g.strokeStyle = "#ffffff";
    g.lineWidth = 5;
    g.strokeRect(14, 14, 484, 356);
    // Isometric ellipses representing excavation shaft + outer freeze ring of vertical pipes
    const cx = 256, cy = 205;
    g.strokeStyle = "rgba(130, 235, 255, 0.85)";
    g.lineWidth = 10;
    g.beginPath(); g.ellipse(cx, cy, 138, 66, 0, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#ffffff";
    g.lineWidth = 4;
    g.beginPath(); g.ellipse(cx, cy, 108, 50, 0, 0, Math.PI * 2); g.stroke();
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      const px = cx + Math.cos(a) * 138, py = cy + Math.sin(a) * 66;
      g.fillStyle = "#b8f4ff";
      g.fillRect(px - 6, py - 46, 12, 54);
      g.strokeStyle = "#ffffff";
      g.lineWidth = 2.5;
      g.strokeRect(px - 6, py - 46, 12, 54);
    }
    g.fillStyle = "#e8f8ff";
    g.font = "bold 30px sans-serif";
    g.textAlign = "center";
    g.fillText("FREEZE PIPE RING", cx, 56);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

/** Glowing cryo snowflake logo plate on side of industrial refrigeration machine */
export const snowflakePanelTex = () => {
  const t = ctex("snowPanel", 256, 256, (g) => {
    g.fillStyle = "#19304d";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#5ee7ff";
    g.lineWidth = 10;
    g.strokeRect(12, 12, 232, 232);
    g.strokeStyle = "#baf7ff";
    g.lineWidth = 10;
    g.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const c = Math.cos(a), s = Math.sin(a);
      g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + c * 74, 128 + s * 74); g.stroke();
      const bx = 128 + c * 46, by = 128 + s * 46;
      for (const side of [-1, 1]) {
        const ba = a + side * 0.7;
        g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(ba) * 24, by + Math.sin(ba) * 24); g.stroke();
      }
    }
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

/** Precast concrete ring-segment tunnel interior lining texture */
export const concreteTunnelTex = () =>
  ctex("concTunnel", 512, 512, (g) => {
    g.fillStyle = "#9da5b0";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#5d6570";
    g.lineWidth = 4;
    for (let y = 0; y < 512; y += 64) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
      const off = (y / 64) % 2 ? 64 : 0;
      for (let x = off; x < 512; x += 128) {
        g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke();
      }
    }
    // warm amber overhead tunnel light band
    g.fillStyle = "rgba(255, 212, 128, 0.35)";
    g.fillRect(220, 0, 72, 512);
  });

/** Massive rotary Tunnel Boring Machine (TBM) face disc cutter wheel */
export const tbmWheelTex = () => {
  const t = ctex("tbmWheel", 512, 512, (g) => {
    g.fillStyle = "#3f4c5e";
    g.fillRect(0, 0, 512, 512);
    g.fillStyle = "#7a8aa0";
    g.beginPath(); g.arc(256, 256, 240, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#2b3340";
    g.beginPath(); g.arc(256, 256, 48, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      g.save();
      g.translate(256, 256);
      g.rotate(a);
      g.fillStyle = "#1f2630";
      g.fillRect(-16, -238, 32, 200);
      g.fillStyle = "#f2b829";
      g.fillRect(-20, -236, 40, 26);
      for (let r = 75; r <= 200; r += 40) {
        g.fillStyle = "#d9e4f0";
        g.fillRect(-24, -r, 12, 22);
        g.fillRect(12, -r, 12, 22);
      }
      g.restore();
    }
    g.strokeStyle = "#1f2430";
    g.lineWidth = 10;
    g.beginPath(); g.arc(256, 256, 238, 0, Math.PI * 2); g.stroke();
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};

/** Foaming blue groundwater texture */
export const floodWaterTex = () =>
  ctex("floodWater", 512, 512, (g, r) => {
    const gr = g.createLinearGradient(0, 0, 512, 512);
    gr.addColorStop(0, "#35b4e8");
    gr.addColorStop(0.5, "#1f8ac4");
    gr.addColorStop(1, "#16689e");
    g.fillStyle = gr;
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 70; i++) {
      g.strokeStyle = "rgba(220, 248, 255, 0.5)";
      g.lineWidth = 3 + r() * 4;
      const x = r() * 512, y = r() * 512, w = 24 + r() * 50;
      g.beginPath(); g.arc(x, y, w * 0.4, 0.2, Math.PI * 0.85); g.stroke();
    }
  });

/** Clean Problem vs Protection technical diagram board */
export const splitBoardTex = () => {
  const t = ctex("splitBoard", 512, 384, (g) => {
    // Left half: BEFORE (wet flowing water & loose pebbles)
    g.fillStyle = "#4c392b";
    g.fillRect(0, 0, 254, 384);
    g.fillStyle = "#298bc4";
    for (let y = 70; y < 340; y += 52) {
      g.fillRect(28, y, 165, 16);
      g.beginPath(); g.moveTo(190, y - 10); g.lineTo(224, y + 8); g.lineTo(190, y + 26); g.closePath(); g.fill();
    }
    // Right half: AFTER (solid glowing crystal ice lock)
    g.fillStyle = "#175e8a";
    g.fillRect(258, 0, 254, 384);
    g.strokeStyle = "#8cf0ff";
    g.lineWidth = 6;
    for (let y = 104; y < 356; y += 68) {
      for (let x = 295; x < 485; x += 64) {
        g.strokeRect(x - 20, y - 20, 40, 40);
      }
    }
    g.fillStyle = "#ffffff";
    g.fillRect(252, 0, 8, 384);
    g.fillStyle = "rgba(10, 18, 30, 0.72)";
    g.fillRect(14, 10, 484, 54);
    g.fillStyle = "#ffd633";
    g.font = "bold 28px sans-serif";
    g.textAlign = "center";
    g.fillText("PROBLEM", 126, 46);
    g.fillStyle = "#9ef7ff";
    g.fillText("PROTECTION", 386, 46);
  });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
};
