/**
 * Expressive 2D Cartoon Face Renderer for Blocky Roblox-style 3D Heads (`src/channels/blocky/engine/faces.ts`).
 * Supports both classic Roblox pill eyes ("pill" for Ari & Jo) and wide cartoon eyes ("cartoon").
 */
import type { EyeStyle, FaceExpr } from "./types";

const INK = "#121216";
const WHITE = "#ffffff";
const MOUTH_BG = "#1f161a";
const TONGUE = "#eb8898";
const TEETH = "#fcfcfc";

export type FaceDrawOpts = {
  expr: FaceExpr;
  skin: string;
  eyeStyle?: EyeStyle;
  browColor?: string;
  talkOpen?: number;
  blink?: boolean;
  lookX?: number;
  lookY?: number;
  glasses?: boolean;
  sweat?: boolean;
};

export function faceCacheKey(o: FaceDrawOpts): string {
  const talkQ = Math.round((o.talkOpen ?? 0) * 6);
  const lxQ = Math.round((o.lookX ?? 0) * 4);
  const lyQ = Math.round((o.lookY ?? 0) * 4);
  return `${o.expr}|${o.eyeStyle ?? "cartoon"}|${o.browColor ?? ""}|${o.skin}|t${talkQ}|b${o.blink ? 1 : 0}|x${lxQ}|y${lyQ}|g${o.glasses ? 1 : 0}|s${o.sweat ? 1 : 0}`;
}

export function drawBlockyFace(g: CanvasRenderingContext2D, o: FaceDrawOpts, w = 512, h = 512): void {
  g.clearRect(0, 0, w, h);

  const cx = w * 0.5;
  const eyeY = h * 0.43;
  const eyeDX = o.eyeStyle === "pill" ? w * 0.125 : w * 0.165;
  const mouthY = h * 0.71;
  const talk = Math.max(0, Math.min(1, o.talkOpen ?? 0));
  const pxOff = (o.lookX ?? 0) * 12;
  const pyOff = (o.lookY ?? 0) * 9;
  const browCol = o.browColor ?? INK;

  g.lineCap = "round";
  g.lineJoin = "round";

  const drawPillEye = (ex: number) => {
    g.fillStyle = INK;
    g.beginPath();
    g.roundRect(ex - 20 + pxOff * 0.5, eyeY - 34 + pyOff * 0.5, 40, 68, 20);
    g.fill();
    // Subtle toy catchlight
    g.fillStyle = "rgba(255,255,255,0.28)";
    g.beginPath();
    g.arc(ex - 6 + pxOff * 0.5, eyeY - 14 + pyOff * 0.5, 5, 0, Math.PI * 2);
    g.fill();
  };

  const drawWideEye = (ex: number, rX: number, rY: number, pupilR: number, droop = 0, stressLines = 0) => {
    g.fillStyle = WHITE;
    g.beginPath();
    g.ellipse(ex, eyeY, rX, rY, 0, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = INK;
    g.beginPath();
    g.arc(ex + pxOff, eyeY + pyOff + droop * 10, pupilR, 0, Math.PI * 2);
    g.fill();

    if (droop > 0.01) {
      g.save();
      g.beginPath();
      g.ellipse(ex, eyeY, rX, rY, 0, 0, Math.PI * 2);
      g.clip();
      g.fillStyle = o.skin;
      const lidY = eyeY - rY + droop * rY * 1.15;
      g.fillRect(ex - rX - 6, eyeY - rY - 6, rX * 2 + 12, lidY - (eyeY - rY) + 6);
      g.strokeStyle = INK;
      g.lineWidth = 8.5;
      g.beginPath();
      g.moveTo(ex - rX - 3, lidY);
      g.quadraticCurveTo(ex, lidY + 5, ex + rX + 3, lidY);
      g.stroke();
      g.restore();
    }

    g.strokeStyle = INK;
    g.lineWidth = 9.5;
    g.beginPath();
    g.ellipse(ex, eyeY, rX, rY, 0, 0, Math.PI * 2);
    g.stroke();

    if (stressLines > 0) {
      g.strokeStyle = "rgba(18,18,22,0.72)";
      g.lineWidth = 4.6;
      for (let s = 1; s <= stressLines; s++) {
        g.beginPath();
        g.arc(ex, eyeY + 4, rX * (0.78 - s * 0.08), 0.35 + s * 0.08, Math.PI - 0.35 - s * 0.08);
        g.stroke();
      }
    }
  };

  const drawBrow = (ex: number, side: -1 | 1, style: "neutral" | "worried" | "shocked" | "happy" | "sad" | "flat") => {
    g.strokeStyle = browCol;
    g.lineWidth = style === "flat" ? 13 : 8.5;
    g.beginPath();
    if (style === "flat") {
      g.moveTo(ex - 28, eyeY - 62);
      g.lineTo(ex + 28, eyeY - 62);
    } else if (style === "happy") {
      g.arc(ex, eyeY - 48, 36, Math.PI * 1.15, Math.PI * 1.85);
    } else if (style === "shocked") {
      g.moveTo(ex - 34 * side, eyeY - 80);
      g.quadraticCurveTo(ex, eyeY - 98, ex + 34 * side, eyeY - 76);
    } else if (style === "worried" || style === "sad") {
      const innerY = style === "sad" ? eyeY - 82 : eyeY - 76;
      const outerY = style === "sad" ? eyeY - 56 : eyeY - 62;
      g.moveTo(ex - 42 * side, innerY);
      g.quadraticCurveTo(ex, (innerY + outerY) * 0.5 - 6, ex + 42 * side, outerY);
    } else {
      g.moveTo(ex - 36, eyeY - 64);
      g.quadraticCurveTo(ex, eyeY - 72, ex + 36, eyeY - 64);
    }
    g.stroke();
  };

  // ---------------- EYES & BROWS ----------------
  const usePill = o.eyeStyle === "pill";

  if (o.blink) {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      g.strokeStyle = INK;
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(ex - 36, eyeY + 6);
      g.quadraticCurveTo(ex, eyeY + 16, ex + 36, eyeY + 6);
      g.stroke();
      if (o.browColor) drawBrow(ex, s, "flat");
    }
  } else if (o.expr === "happy" || o.expr === "laugh") {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      if (usePill) {
        drawPillEye(ex);
        if (o.browColor) drawBrow(ex, s, "happy");
      } else {
        g.strokeStyle = INK;
        g.lineWidth = 9.5;
        g.beginPath();
        g.arc(ex, eyeY + 16, 42, Math.PI * 1.12, Math.PI * 1.88);
        g.stroke();
        if (o.expr === "laugh") drawBrow(ex, s, "happy");
      }
    }
  } else if (o.expr === "wince") {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      g.strokeStyle = INK;
      g.lineWidth = 9.5;
      g.beginPath();
      g.moveTo(ex - 30 * s, eyeY - 22);
      g.lineTo(ex + 28 * s, eyeY);
      g.lineTo(ex - 30 * s, eyeY + 22);
      g.stroke();
      drawBrow(ex, s, "worried");
    }
  } else if (o.expr === "shocked") {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      drawWideEye(ex, 62, 66, 7.5, 0, 1);
      drawBrow(ex, s, "worried");
    }
  } else if (o.expr === "terrified") {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      drawWideEye(ex, 60, 64, 7.0, 0, 2);
      drawBrow(ex, s, "worried");
    }
  } else if (o.expr === "sad") {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      if (usePill) {
        drawPillEye(ex);
        drawBrow(ex, s, "sad");
      } else {
        drawWideEye(ex, 54, 52, 8.5, 0.45, 2);
        drawBrow(ex, s, "sad");
      }
    }
  } else if (o.expr === "smile") {
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      if (usePill) {
        drawPillEye(ex);
        if (o.browColor) drawBrow(ex, s, "flat");
      } else {
        drawWideEye(ex, 48, 52, 8.0, 0, 0);
        drawBrow(ex, s, "neutral");
      }
    }
  } else {
    // neutral
    for (const s of [-1, 1] as const) {
      const ex = cx + s * eyeDX;
      if (usePill) {
        drawPillEye(ex);
        if (o.browColor) drawBrow(ex, s, "flat");
      } else {
        drawWideEye(ex, 44, 48, 8.0, 0, 0);
        drawBrow(ex, s, "neutral");
      }
    }
  }

  // ---------------- GLASSES ----------------
  if (o.glasses) {
    const gw = 136;
    const gh = 92;
    const gy = eyeY - gh * 0.48;
    g.strokeStyle = "#242830";
    g.lineWidth = 8;
    for (const s of [-1, 1] as const) {
      const gx = cx + s * eyeDX - gw * 0.5;
      g.strokeRect(gx, gy, gw, gh);
      g.strokeStyle = "rgba(255,255,255,0.48)";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(gx + 16, gy + 22);
      g.lineTo(gx + 40, gy + 10);
      g.stroke();
      g.strokeStyle = "#242830";
      g.lineWidth = 8;
    }
    g.beginPath();
    g.moveTo(cx - eyeDX + gw * 0.5, eyeY - 10);
    g.lineTo(cx + eyeDX - gw * 0.5, eyeY - 10);
    g.moveTo(cx - eyeDX - gw * 0.5, eyeY - 8);
    g.lineTo(cx - eyeDX - gw * 0.5 - 48, eyeY - 10);
    g.moveTo(cx + eyeDX + gw * 0.5, eyeY - 8);
    g.lineTo(cx + eyeDX + gw * 0.5 + 48, eyeY - 10);
    g.stroke();
  }

  // ---------------- MOUTHS ----------------
  const openBoost = talk * 18;
  if (usePill && (o.expr === "smile" || o.expr === "happy" || o.expr === "laugh")) {
    // Classic Roblox Noob smile (crescent D-mouth with dark red/pink tongue)
    const mw = 82;
    const mh = 54 + openBoost * 0.7;
    const topY = mouthY - 12;
    g.save();
    g.beginPath();
    g.moveTo(cx - mw, topY);
    g.quadraticCurveTo(cx, topY + 26, cx + mw, topY);
    g.quadraticCurveTo(cx + mw * 0.75, topY + mh * 1.55, cx, topY + mh * 1.55);
    g.quadraticCurveTo(cx - mw * 0.75, topY + mh * 1.55, cx - mw, topY);
    g.closePath();
    g.fillStyle = MOUTH_BG;
    g.fill();
    g.clip();

    g.fillStyle = "#d95b72";
    g.beginPath();
    g.ellipse(cx, topY + mh * 1.32, mw * 0.52, mh * 0.45, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.strokeStyle = INK;
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(cx - mw, topY);
    g.quadraticCurveTo(cx, topY + 26, cx + mw, topY);
    g.quadraticCurveTo(cx + mw * 0.75, topY + mh * 1.55, cx, topY + mh * 1.55);
    g.quadraticCurveTo(cx - mw * 0.75, topY + mh * 1.55, cx - mw, topY);
    g.closePath();
    g.stroke();
  } else if (o.expr === "happy" || o.expr === "laugh" || o.expr === "smile") {
    const mw = o.expr === "laugh" ? 106 : o.expr === "happy" ? 98 : 84;
    const mh = (o.expr === "laugh" ? 68 : o.expr === "happy" ? 56 : 44) + openBoost;
    const topY = mouthY - 16;
    g.save();
    g.beginPath();
    g.moveTo(cx - mw, topY);
    g.quadraticCurveTo(cx, topY + 12, cx + mw, topY);
    g.quadraticCurveTo(cx + mw * 0.85, topY + mh * 1.45, cx, topY + mh * 1.45);
    g.quadraticCurveTo(cx - mw * 0.85, topY + mh * 1.45, cx - mw, topY);
    g.closePath();
    g.fillStyle = MOUTH_BG;
    g.fill();
    g.clip();

    g.fillStyle = TEETH;
    g.fillRect(cx - mw, topY - 4, mw * 2, 28);

    g.fillStyle = TONGUE;
    g.beginPath();
    g.ellipse(cx, topY + mh * 1.28, mw * 0.55, mh * 0.48, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.strokeStyle = INK;
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(cx - mw, topY);
    g.quadraticCurveTo(cx, topY + 12, cx + mw, topY);
    g.quadraticCurveTo(cx + mw * 0.85, topY + mh * 1.45, cx, topY + mh * 1.45);
    g.quadraticCurveTo(cx - mw * 0.85, topY + mh * 1.45, cx - mw, topY);
    g.closePath();
    g.stroke();
  } else if (o.expr === "shocked") {
    const mw = 58;
    const mh = 78 + openBoost * 0.6;
    const my = mouthY + 8;
    g.save();
    g.beginPath();
    g.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    g.fillStyle = MOUTH_BG;
    g.fill();
    g.clip();

    g.fillStyle = TEETH;
    g.fillRect(cx - mw, my - mh, mw * 2, 26);
    g.fillRect(cx - mw, my + mh - 22, mw * 2, 26);

    g.fillStyle = TONGUE;
    g.beginPath();
    g.ellipse(cx, my + mh * 0.44, mw * 0.68, mh * 0.34, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.strokeStyle = INK;
    g.lineWidth = 9.5;
    g.beginPath();
    g.ellipse(cx, my, mw, mh, 0, 0, Math.PI * 2);
    g.stroke();
  } else if (o.expr === "terrified" || o.expr === "wince") {
    const mw = 98;
    const mh = 42 + openBoost * 0.6;
    const my = mouthY + 6;
    g.save();
    g.beginPath();
    g.moveTo(cx - mw, my + 10);
    g.bezierCurveTo(cx - mw * 0.4, my - mh, cx + mw * 0.4, my - mh, cx + mw, my + 10);
    g.bezierCurveTo(cx + mw * 0.55, my + mh * 0.85, cx + mw * 0.15, my + 6, cx, my + 15);
    g.bezierCurveTo(cx - mw * 0.15, my + 6, cx - mw * 0.55, my + mh * 0.85, cx - mw, my + 10);
    g.closePath();
    g.fillStyle = MOUTH_BG;
    g.fill();
    g.clip();

    g.fillStyle = TEETH;
    g.fillRect(cx - mw, my - mh, mw * 2, 28);
    g.fillStyle = TONGUE;
    g.beginPath();
    g.ellipse(cx, my + 24, mw * 0.48, 20, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.strokeStyle = INK;
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(cx - mw, my + 10);
    g.bezierCurveTo(cx - mw * 0.4, my - mh, cx + mw * 0.4, my - mh, cx + mw, my + 10);
    g.bezierCurveTo(cx + mw * 0.55, my + mh * 0.85, cx + mw * 0.15, my + 6, cx, my + 15);
    g.bezierCurveTo(cx - mw * 0.15, my + 6, cx - mw * 0.55, my + mh * 0.85, cx - mw, my + 10);
    g.closePath();
    g.stroke();
  } else if (o.expr === "sad") {
    const mw = 84;
    const my = mouthY + 12;
    g.save();
    g.beginPath();
    g.moveTo(cx - mw, my + 14);
    g.quadraticCurveTo(cx, my - 34 - openBoost * 0.4, cx + mw, my + 14);
    g.quadraticCurveTo(cx, my + 6 + openBoost * 0.5, cx - mw, my + 14);
    g.closePath();
    g.fillStyle = MOUTH_BG;
    g.fill();
    g.clip();
    g.fillStyle = TEETH;
    g.fillRect(cx - mw, my - 34, mw * 2, 22);
    g.fillStyle = TONGUE;
    g.beginPath();
    g.ellipse(cx, my + 10, mw * 0.45, 16, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();

    g.strokeStyle = INK;
    g.lineWidth = 8.5;
    g.beginPath();
    g.moveTo(cx - mw, my + 14);
    g.quadraticCurveTo(cx, my - 34 - openBoost * 0.4, cx + mw, my + 14);
    g.quadraticCurveTo(cx, my + 6 + openBoost * 0.5, cx - mw, my + 14);
    g.closePath();
    g.stroke();
  } else {
    // neutral / Ari's crisp flat mouth line
    g.strokeStyle = usePill ? "#693b25" : INK;
    g.lineWidth = usePill ? 12 : 8.5;
    if (talk > 0.18) {
      g.fillStyle = MOUTH_BG;
      g.beginPath();
      g.ellipse(cx, mouthY + 4, 28, 10 + talk * 18, 0, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = INK;
      g.stroke();
    } else if (usePill) {
      g.beginPath();
      g.moveTo(cx - 42, mouthY + 4);
      g.lineTo(cx + 42, mouthY + 4);
      g.stroke();
    } else {
      g.beginPath();
      g.moveTo(cx - 40, mouthY);
      g.quadraticCurveTo(cx, mouthY + 14, cx + 40, mouthY);
      g.stroke();
    }
  }

  if (o.sweat) {
    const sx = cx + eyeDX + 72;
    const sy = eyeY - 40;
    g.fillStyle = "#8fe2ff";
    g.strokeStyle = "#206485";
    g.lineWidth = 4.5;
    g.beginPath();
    g.moveTo(sx, sy - 24);
    g.quadraticCurveTo(sx + 20, sy + 8, sx, sy + 20);
    g.quadraticCurveTo(sx - 20, sy + 8, sx, sy - 24);
    g.closePath();
    g.fill();
    g.stroke();
  }
}
