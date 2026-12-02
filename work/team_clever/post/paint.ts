// Hand-painted procedural textures drawn on Canvas2D (cached):
// Retains core HD surfaces (stoneHD, cobbleHD, grassHD, planksHD, roofHD, facadeHD, cloudHD)
// and adds warm farm HD textures (hayHD, thatchHD, barnWoodHD, earthPathHD, goldCoinHD)
// with softened olive-sage meadow greens (#74ab4f / #83b85d), M <= 6 texel density, and L* >= 18 dark floor.
import * as THREE from "three";

export const rng = (seed: number) => {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
};

const cache = new Map<string, THREE.CanvasTexture>();
export const ctex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void) => {
  let t = cache.get(key);
  if (!t) {
    const cv = document.createElement("canvas");
    cv.width = w; cv.height = h;
    draw(cv.getContext("2d")!, rng(key.length * 131 + key.charCodeAt(0) + w));
    t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    cache.set(key, t);
  }
  return t;
};

/** clone with its own repeat */
export const rep = (t: THREE.Texture, x: number, y: number) => {
  const c = t.clone(); c.repeat.set(x, y); c.needsUpdate = true; return c;
};

const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const INKL = "rgba(52,38,44,0.82)";
const _jc = new THREE.Color(), _hsl = { h: 0, s: 0, l: 0 };

/** per-tile colour jitter in sRGB HSL: lightness x(1 +- dv), hue +- dh degrees, saturation x(1 +- ds) -> css hex */
export const jit = (r: () => number, hex: string, dv = 0.1, dh = 5, ds = 0.15) => {
  _jc.set(hex).getHSL(_hsl);
  const k = (a: number) => 1 + (r() * 2 - 1) * a;
  _jc.setHSL((_hsl.h + ((r() * 2 - 1) * dh) / 360 + 1) % 1, Math.min(1, _hsl.s * k(ds)), Math.min(0.97, _hsl.l * k(dv)));
  return "#" + _jc.getHexString();
};

const dim = (hex: string, k: number) => {
  _jc.set(hex).getHSL(_hsl);
  _jc.setHSL(_hsl.h, _hsl.s, Math.min(0.92, _hsl.l * k));
  return "#" + _jc.getHexString();
};

/** Softened pastel olive-sage meadow grass (avoids neon green oversaturation) */
export const grass = () => ctex("grass", 512, 512, (g, r) => {
  g.fillStyle = "#74ab4f"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    g.fillStyle = pick(r, ["rgba(104,152,72,.32)", "rgba(131,184,93,.28)"]);
    g.beginPath(); g.ellipse(r() * 512, r() * 512, 30 + r() * 60, 18 + r() * 30, r() * 3, 0, 7); g.fill();
  }
  g.lineCap = "round";
  for (let i = 0; i < 2200; i++) {
    const x = r() * 512, y = r() * 512, l = 5 + r() * 8;
    g.strokeStyle = pick(r, ["#639444", "#83b85d", "#6d9d4b", "#8ec06b"]); g.lineWidth = 2;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 4, y - l); g.stroke();
  }
  for (let i = 0; i < 24; i++) {
    g.fillStyle = pick(r, ["#f7f0db", "#eed170", "#e6b8c4"]);
    g.beginPath(); g.arc(r() * 512, r() * 512, 2.8, 0, 7); g.fill();
  }
});

export const cobble = () => ctex("cobble", 512, 512, (g, r) => {
  g.fillStyle = "#8f7b5c"; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const cx = x * 32 + 16 + (y % 2) * 16 + (r() - 0.5) * 6, cy = y * 32 + 16 + (r() - 0.5) * 6;
    g.fillStyle = pick(r, ["#cbb68f", "#bfa982", "#d6c39c", "#b49f79"]);
    g.strokeStyle = "rgba(70,55,40,.8)"; g.lineWidth = 2.5;
    g.beginPath(); g.ellipse(cx % 512, cy, 13 + r() * 2, 12 + r() * 2, r(), 0, 7); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.18)"; g.beginPath(); g.ellipse((cx % 512) - 4, cy - 4, 5, 3, 0, 0, 7); g.fill();
  }
});

export const stone = (key = "stone", cols = ["#cbbfa6", "#bdb197", "#d4c8ae", "#b3a88f"]) => ctex(key, 512, 512, (g, r) => {
  g.fillStyle = "#625849"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    let x = row % 2 ? -60 : 0;
    while (x < 512) {
      const w = 90 + r() * 70;
      g.fillStyle = pick(r, cols);
      g.fillRect(x + 3, row * 64 + 3, w - 6, 58);
      g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x + 3, row * 64 + 3, w - 6, 8);
      g.fillStyle = "rgba(0,0,0,.08)"; for (let k = 0; k < 6; k++) g.fillRect(x + 6 + r() * (w - 16), row * 64 + 10 + r() * 44, 4, 3);
      x += w;
    }
  }
});

export const planks = () => ctex("planks", 512, 512, (g, r) => {
  for (let i = 0; i < 16; i++) {
    g.fillStyle = pick(r, ["#c68a52", "#b97c46", "#d39a5f", "#bf8550"]);
    g.fillRect(0, i * 32, 512, 32);
    g.strokeStyle = "rgba(120,70,35,.35)"; g.lineWidth = 1.5;
    for (let k = 0; k < 3; k++) { const y = i * 32 + 6 + r() * 20; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(170, y + 4, 340, y - 4, 512, y + (r() - 0.5) * 4); g.stroke(); }
    g.fillStyle = "#4d2f1d"; g.fillRect(0, i * 32, 512, 3);
    const cut = r() * 512; g.fillRect(cut, i * 32, 3, 32);
    g.fillStyle = "#422c1f"; for (const x of [20, 492]) { g.beginPath(); g.arc(x, i * 32 + 16, 2.5, 0, 7); g.fill(); }
  }
});

export const beam = () => ctex("beam", 256, 256, (g, r) => {
  g.fillStyle = "#a8743f"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(85,48,20,.16)"; g.lineWidth = 2.5;
  for (let i = 0; i < 22; i++) { const y = r() * 256; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(90, y + 5, 170, y - 5, 256, y); g.stroke(); }
});

export const water = () => ctex("water", 512, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#4c96cf"); gr.addColorStop(0.5, "#4289c2"); gr.addColorStop(1, "#4c96cf");
  g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const x = r() * 512, y = r() * 512, l = 30 + r() * 70;
    g.strokeStyle = pick(r, ["rgba(140,205,245,.5)", "rgba(110,185,240,.45)", "rgba(220,245,255,.5)"]); g.lineWidth = 3 + r() * 3;
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y - 6, x + l, y); g.stroke();
  }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(255,255,255,.75)"; g.fillRect(r() * 512, r() * 512, 6 + r() * 8, 2); }
});

export const bed = () => ctex("bed", 512, 512, (g, r) => {
  g.fillStyle = "#a88f62"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 260; i++) { g.fillStyle = pick(r, ["#8f7a52", "#bca37a", "#9c8a66", "#7d6c4c"]); g.beginPath(); g.ellipse(r() * 512, r() * 512, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7); g.fill(); }
});

export const roof = (col: string) => ctex("roof" + col, 512, 512, (g, r) => {
  g.fillStyle = "#483534"; g.fillRect(0, 0, 512, 512);
  const base = new THREE.Color(col);
  for (let row = 0; row < 16; row++) for (let i = -1; i < 9; i++) {
    const x = i * 64 + (row % 2) * 32, y = row * 32, c = base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.08);
    g.fillStyle = `#${c.getHexString()}`; g.strokeStyle = INKL; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(x + 2, y); g.lineTo(x + 62, y); g.lineTo(x + 62, y + 22); g.quadraticCurveTo(x + 32, y + 36, x + 2, y + 22); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = "rgba(255,255,255,.12)"; g.fillRect(x + 6, y + 3, 50, 5);
  }
});

const brickCol = (r: () => number) => {
  const c = jit(r, pick(r, ["#c0583a", "#b44f35", "#c8643f", "#a94a33", "#cf6e45", "#b9603f"]), 0.24, 6, 0.15), u = r();
  return u < 0.12 ? dim(c, 0.72) : u > 0.9 ? dim(c, 1.22) : c;
};

export const brick = () => ctex("brick", 512, 512, (g, r) => {
  g.fillStyle = "#e6d3b3"; g.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) for (let i = 0; i < 8; i++) {
    const c = brickCol(r);
    const x = i * 64 + (row % 2) * 32 + 2, y = row * 32 + 2;
    for (const ox of [0, -512]) {
      g.fillStyle = c; g.fillRect(x + ox, y, 60, 28);
      g.fillStyle = "rgba(255,235,210,0.16)"; g.fillRect(x + ox + 2, y, 56, 3);
      g.fillStyle = "rgba(70,30,20,0.14)"; g.fillRect(x + ox + 2, y + 25, 56, 3);
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = r() * 512, y = r() * 512, rad = 30 + r() * 70;
    for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
      g.save(); g.translate(x + ox, y + oy); g.scale(1.3, 1);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
      gr.addColorStop(0, "rgba(70,45,35,0.13)"); gr.addColorStop(1, "rgba(70,45,35,0)");
      g.fillStyle = gr; g.fillRect(-rad, -rad, 2 * rad, 2 * rad); g.restore();
    }
  }
});

export const chainTex = () => ctex("chain", 128, 512, (g) => {
  g.fillStyle = "#3c414b"; g.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = "#626873"; g.lineWidth = 14;
    g.beginPath(); g.ellipse(64, i * 64 + 32, 34, 26, 0, 0, 7); g.stroke();
    g.strokeStyle = "rgba(255,255,255,.22)"; g.lineWidth = 4;
    g.beginPath(); g.ellipse(64, i * 64 + 32, 34, 26, 0, 3.6, 5.4); g.stroke();
  }
});

export const facade = (key: string, wm: number, hm: number, o: { wall: string; shutter: string; door?: boolean; timber?: boolean; brick?: boolean }) =>
  ctex("fac" + key, Math.round(wm * 48), Math.round(hm * 48), (g, r) => {
    const W = Math.round(wm * 48), H = Math.round(hm * 48);
    if (o.brick) { g.fillStyle = g.createPattern(brick().image as HTMLCanvasElement, "repeat")!; g.fillRect(0, 0, W, H); }
    else {
      g.fillStyle = o.wall; g.fillRect(0, 0, W, H);
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},.05)`; g.beginPath(); g.ellipse(r() * W, r() * H, 20 + r() * 40, 10 + r() * 20, 0, 0, 7); g.fill(); }
    }
    const floors = Math.max(1, Math.floor(hm / 2.8));
    if (o.timber) {
      g.fillStyle = "#61402a";
      g.fillRect(0, 0, 10, H); g.fillRect(W - 10, 0, 10, H); g.fillRect(0, 0, W, 10);
      for (let fl = 1; fl < floors; fl++) g.fillRect(0, H - fl * 2.8 * 48 - 5, W, 10);
    }
    g.fillStyle = "rgba(60,45,40,.32)"; g.fillRect(0, H - 22, W, 22);
    const nWin = Math.max(1, Math.floor(wm / 2.2));
    for (let fl = 0; fl < floors; fl++) for (let i = 0; i < nWin; i++) {
      const cx = ((i + 0.5) * W) / nWin, by = H - fl * 2.8 * 48 - 0.9 * 48;
      if (o.door && fl === 0 && i === Math.floor(nWin / 2)) {
        const dw = 1.1 * 48, dh = 2.1 * 48;
        g.fillStyle = "#7a4a2c"; g.strokeStyle = INKL; g.lineWidth = 3;
        g.beginPath(); g.moveTo(cx - dw / 2, H); g.lineTo(cx - dw / 2, H - dh + dw / 2); g.arc(cx, H - dh + dw / 2, dw / 2, Math.PI, 0); g.lineTo(cx + dw / 2, H); g.fill(); g.stroke();
        g.fillStyle = "#e8c45a"; g.beginPath(); g.arc(cx + dw / 3, H - dh / 2, 3.5, 0, 7); g.fill();
        continue;
      }
      const ww = 0.9 * 48, wh = 1.3 * 48, x0 = cx - ww / 2, y0 = by - wh;
      g.fillStyle = o.shutter; g.strokeStyle = INKL; g.lineWidth = 2.5;
      for (const sx of [x0 - ww / 2 - 2, x0 + ww + 2]) { g.fillRect(sx, y0, ww / 2, wh); g.strokeRect(sx, y0, ww / 2, wh); }
      g.fillStyle = "#f4efe2"; g.fillRect(x0 - 4, y0 - 4, ww + 8, wh + 8);
      const gg = g.createLinearGradient(x0, y0, x0 + ww, y0 + wh); gg.addColorStop(0, "#8fd0f5"); gg.addColorStop(1, "#4e80b8");
      g.fillStyle = gg; g.fillRect(x0, y0, ww, wh);
      g.fillStyle = "rgba(255,255,255,.55)"; g.beginPath(); g.moveTo(x0 + 6, y0 + wh * 0.55); g.lineTo(x0 + ww * 0.55, y0 + 6); g.lineTo(x0 + ww * 0.75, y0 + 6); g.lineTo(x0 + 6, y0 + wh * 0.8); g.fill();
      g.fillStyle = "#f4efe2"; g.fillRect(cx - 2, y0, 4, wh); g.fillRect(x0, y0 + wh / 2 - 2, ww, 4);
      g.strokeRect(x0 - 4, y0 - 4, ww + 8, wh + 8);
      g.fillStyle = "#e6dccb"; g.fillRect(x0 - 8, by, ww + 16, 7); g.strokeRect(x0 - 8, by, ww + 16, 7);
    }
  });

// ---------------- HD painters ----------------
type R = () => number;
type G = CanvasRenderingContext2D;
const U = (r: R, a: number, b: number) => a + (b - a) * r();
const TAU = Math.PI * 2;

const wrapX = (W: number, x: number, w: number, fn: (x: number) => void) => {
  fn(x);
  if (x + w > W) fn(x - W);
  if (x < 0) fn(x + W);
};

const wrapY = (H: number, y: number, h: number, fn: (y: number) => void) => {
  fn(y);
  if (y + h > H) fn(y - H);
  if (y < 0) fn(y + H);
};

const wrap2 = (W: number, H: number, x: number, y: number, rad: number, fn: (x: number, y: number) => void) => {
  for (const ox of [0, -W, W]) for (const oy of [0, -H, H]) {
    const X = x + ox, Y = y + oy;
    if (X + rad > 0 && X - rad < W && Y + rad > 0 && Y - rad < H) fn(X, Y);
  }
};

const rr = (g: G, x: number, y: number, w: number, h: number, k: number) => {
  k = Math.max(0, Math.min(k, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k); g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k); g.arcTo(x, y, x + w, y, k);
  g.closePath();
};

const blotch = (g: G, x: number, y: number, rad: number, sx: number, rgb: string, a: number) => {
  g.save(); g.translate(x, y); g.scale(sx, 1);
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
  gr.addColorStop(0, `rgba(${rgb},${a})`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
  g.restore();
};

const grain = (g: G, r: R, W: number, x: number, y: number, len: number, amp: number, lw: number, col: string) => {
  const n = Math.max(2, Math.round(len / 180));
  const dy = Array.from({ length: n + 1 }, () => (r() - 0.5) * 2 * amp);
  wrapX(W, x, len, (xx) => {
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round";
    g.beginPath(); g.moveTo(xx, y + dy[0]);
    for (let i = 1; i <= n; i++) {
      const x1 = xx + (len * i) / n;
      g.quadraticCurveTo(x1 - len / n / 2, y + (dy[i - 1] + dy[i]) / 2 + (i % 2 ? 0.3 : -0.3) * amp, x1, y + dy[i]);
    }
    g.stroke();
  });
};

const grainV = (g: G, r: R, H: number, x: number, y: number, len: number, amp: number, lw: number, col: string) => {
  const n = Math.max(2, Math.round(len / 180));
  const dx = Array.from({ length: n + 1 }, () => (r() - 0.5) * 2 * amp);
  wrapY(H, y, len, (yy) => {
    g.strokeStyle = col; g.lineWidth = lw; g.lineCap = "round";
    g.beginPath(); g.moveTo(x + dx[0], yy);
    for (let i = 1; i <= n; i++) {
      const y1 = yy + (len * i) / n;
      g.quadraticCurveTo(x + (dx[i - 1] + dx[i]) / 2 + (i % 2 ? 0.3 : -0.3) * amp, y1 - len / n / 2, x + dx[i], y1);
    }
    g.stroke();
  });
};

const nail = (g: G, x: number, y: number, rad: number, col = "#402c22") => {
  g.fillStyle = col; g.beginPath(); g.arc(x, y, rad, 0, TAU); g.fill();
  g.fillStyle = "rgba(255,240,215,0.52)"; g.beginPath(); g.arc(x - rad * 0.32, y - rad * 0.32, rad * 0.36, 0, TAU); g.fill();
};

// ---------------------------------------------------------------------------------------------------------------
/** Warm horizontal floorboards, 2048 px = 2 m x 2 m (1024 texels/m, M <= 6 at CU). Dark seams keep L* >= 18. */
export const planksHD = () => ctex("planksHD", 2048, 2048, (g, r) => {
  const S = 2048, B = 256, GAP = 10;
  const fills = ["#c99669", "#c18e64", "#d19f6e", "#bb8961", "#c69466", "#c79b6f"];
  for (let i = 0; i < 8; i++) {
    const y = i * B;
    g.save(); g.beginPath(); g.rect(0, y, S, B); g.clip();
    g.fillStyle = jit(r, pick(r, fills), 0.05, 3, 0.08); g.fillRect(0, y, S, B);
    for (let k = 0; k < 5; k++) {
      const x = U(r, 0, S), rad = U(r, 120, 260), light = r() > 0.5;
      wrapX(S, x - rad * 3, rad * 6, (xx) => blotch(g, xx + rad * 3, y + B / 2, rad, 3, light ? "255,236,200" : "110,60,25", light ? 0.12 : 0.1));
    }
    for (let k = 0; k < 18; k++) {
      const light = r() < 0.25;
      grain(g, r, S, U(r, 0, S), y + U(r, 16, B - 16), U(r, 500, 1600), U(r, 2, 8), U(r, 2, 4),
        light ? "rgba(255,232,195,0.2)" : "rgba(95,48,18,0.28)");
    }
    for (let k = 0; k < 4; k++)
      grain(g, r, S, U(r, 0, S), y + U(r, 30, B - 30), U(r, 900, 1900), U(r, 4, 10), 3.5, "rgba(78,38,16,0.36)");
    if (r() < 0.35) {
      const kx = U(r, 120, S - 120), ky = y + U(r, 70, B - 70), rx = U(r, 14, 24), ry = rx * U(r, 0.45, 0.6);
      g.strokeStyle = "rgba(140,82,36,0.20)"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(kx, ky, rx * 2.3, ry * 1.9, 0, 0, TAU); g.stroke();
      g.fillStyle = "rgba(150,88,38,0.30)"; g.beginPath(); g.ellipse(kx, ky, rx, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(105,55,22,0.55)"; g.lineWidth = 2.5; g.stroke();
    }
    for (let k = 0; k < 3; k++) blotch(g, U(r, 100, S - 100), y + U(r, 40, B - 40), U(r, 40, 110), 1.6, "120,70,30", 0.06);
    g.fillStyle = "rgba(255,238,200,0.35)"; g.fillRect(0, y + GAP / 2 + 1, S, 3);
    const sh = g.createLinearGradient(0, y + B - GAP / 2 - 18, 0, y + B - GAP / 2);
    sh.addColorStop(0, "rgba(80,35,10,0)"); sh.addColorStop(1, "rgba(80,35,10,0.22)");
    g.fillStyle = sh; g.fillRect(0, y + B - GAP / 2 - 18, S, 18);
    const jx = U(r, 90, S - 90);
    g.fillStyle = "#523220"; g.fillRect(jx - 3, y, 6, B);
    g.fillStyle = "rgba(255,238,200,0.30)"; g.fillRect(jx + 3, y, 2, B);
    for (const nx of [jx - 24, jx + 24]) for (const f of [0.28, 0.72]) nail(g, nx, y + B * f, 5, "#4c3020");
    for (const nx of [512, 1536]) for (const f of [0.3, 0.7]) nail(g, nx + U(r, -3, 3), y + B * f, 5, "#4c3020");
    g.restore();
  }
  for (let i = 0; i <= 8; i++) {
    g.fillStyle = "rgba(88,50,28,0.55)"; g.fillRect(0, i * B - GAP / 2 - 2, S, GAP + 4);
    g.fillStyle = "#4e2e1d"; g.fillRect(0, i * B - GAP / 2, S, GAP);
  }
});

/** Sunlit warm honey-cedar interior planks (L* >= 26, crisp M <= 6 grain) for bright cottage walls/floors */
export const honeyCedarHD = () => ctex("honeyCedarHD", 2048, 2048, (g, r) => {
  const S = 2048, B = 256, GAP = 9;
  const fills = ["#d6955f", "#df9f6b", "#c98552", "#da9a65", "#e2a773", "#cf8e5a"];
  for (let i = 0; i < 8; i++) {
    const y = i * B;
    g.save(); g.beginPath(); g.rect(0, y, S, B); g.clip();
    g.fillStyle = jit(r, pick(r, fills), 0.04, 3, 0.06);
    g.fillRect(0, y, S, B);
    for (let k = 0; k < 4; k++) {
      const x = U(r, 0, S), rad = U(r, 120, 250), light = r() > 0.45;
      wrapX(S, x - rad * 3, rad * 6, (xx) =>
        blotch(g, xx + rad * 3, y + B / 2, rad, 3, light ? "255,240,210" : "148,88,46", light ? 0.13 : 0.09));
    }
    for (let k = 0; k < 14; k++) {
      const light = r() < 0.3;
      grain(g, r, S, U(r, 0, S), y + U(r, 18, B - 18), U(r, 550, 1550), U(r, 2, 7), U(r, 2, 3.6),
        light ? "rgba(255,238,205,0.20)" : "rgba(128,72,34,0.22)");
    }
    if (r() < 0.30) {
      const kx = U(r, 120, S - 120), ky = y + U(r, 70, B - 70), rx = U(r, 13, 22), ry = rx * U(r, 0.45, 0.6);
      g.strokeStyle = "rgba(150,90,44,0.22)"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(kx, ky, rx * 2.1, ry * 1.8, 0, 0, TAU); g.stroke();
      g.fillStyle = "rgba(160,96,48,0.26)"; g.beginPath(); g.ellipse(kx, ky, rx, ry, 0, 0, TAU); g.fill();
    }
    g.fillStyle = "rgba(255,242,212,0.34)"; g.fillRect(0, y + GAP / 2 + 1, S, 3);
    const sh = g.createLinearGradient(0, y + B - GAP / 2 - 14, 0, y + B - GAP / 2);
    sh.addColorStop(0, "rgba(110,56,24,0)"); sh.addColorStop(1, "rgba(110,56,24,0.18)");
    g.fillStyle = sh; g.fillRect(0, y + B - GAP / 2 - 14, S, 14);
    const jx = U(r, 100, S - 100);
    g.fillStyle = "#5c351e"; g.fillRect(jx - 3, y, 6, B);
    for (const nx of [jx - 22, jx + 22]) for (const f of [0.28, 0.72]) nail(g, nx, y + B * f, 4.5, "#563420");
    g.restore();
  }
  for (let i = 0; i <= 8; i++) {
    g.fillStyle = "rgba(104,58,32,0.48)"; g.fillRect(0, i * B - GAP / 2 - 2, S, GAP + 4);
    g.fillStyle = "#5c351e"; g.fillRect(0, i * B - GAP / 2, S, GAP);
  }
});

/** Warm weathered cedar / red-oak vertical barn planks, 2048 px = 2 m x 2 m (1024 px/m, seams 3.5-5 px @ 1080p, dL* 40-48, L* >= 18) */
export const barnWoodHD = () => ctex("barnWoodHD", 2048, 2048, (g, r) => {
  const S = 2048, B = 256, GAP = 9;
  const fills = ["#b96f4c", "#ae6442", "#c37a56", "#a55c3c", "#bd7450", "#b36947"];
  for (let i = 0; i < 8; i++) {
    const x = i * B;
    g.save(); g.beginPath(); g.rect(x, 0, B, S); g.clip();
    g.fillStyle = jit(r, pick(r, fills), 0.05, 3, 0.08);
    g.fillRect(x, 0, B, S);
    for (let k = 0; k < 5; k++) {
      const y = U(r, 0, S), rad = U(r, 110, 240), light = r() > 0.5;
      wrapY(S, y - rad * 2.5, rad * 5, (yy) => {
        g.save(); g.translate(x + B / 2, yy + rad * 2.5); g.scale(1, 2.5);
        const gr = g.createRadialGradient(0, 0, 0, 0, 0, rad);
        gr.addColorStop(0, light ? "rgba(255,228,195,0.11)" : "rgba(92,42,22,0.11)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = gr; g.fillRect(-rad, -rad, rad * 2, rad * 2);
        g.restore();
      });
    }
    for (let k = 0; k < 16; k++) {
      const light = r() < 0.25;
      grainV(g, r, S, x + U(r, 16, B - 16), U(r, 0, S), U(r, 500, 1500), U(r, 2, 7), U(r, 2, 3.8),
        light ? "rgba(255,226,190,0.18)" : "rgba(88,38,20,0.28)");
    }
    for (let k = 0; k < 3; k++) {
      grainV(g, r, S, x + U(r, 28, B - 28), U(r, 0, S), U(r, 900, 1800), U(r, 3, 9), 3.2, "rgba(72,30,16,0.34)");
    }
    if (r() < 0.35) {
      const kx = x + U(r, 64, B - 64), ky = U(r, 140, S - 140), ry = U(r, 18, 28), rx = ry * U(r, 0.45, 0.6);
      g.strokeStyle = "rgba(110,54,28,0.22)"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(kx, ky, rx * 1.9, ry * 2.2, 0, 0, TAU); g.stroke();
      g.fillStyle = "rgba(120,58,30,0.30)"; g.beginPath(); g.ellipse(kx, ky, rx, ry, 0, 0, TAU); g.fill();
      g.strokeStyle = "rgba(85,40,20,0.52)"; g.lineWidth = 2.5; g.stroke();
    }
    g.fillStyle = "rgba(255,230,198,0.28)"; g.fillRect(x + GAP / 2 + 1, 0, 3, S);
    const sh = g.createLinearGradient(x + B - GAP / 2 - 16, 0, x + B - GAP / 2, 0);
    sh.addColorStop(0, "rgba(72,32,16,0)"); sh.addColorStop(1, "rgba(72,32,16,0.22)");
    g.fillStyle = sh; g.fillRect(x + B - GAP / 2 - 16, 0, 16, S);
    const jy = U(r, 110, S - 110);
    g.fillStyle = "#542e1d"; g.fillRect(x, jy - 3, B, 6);
    g.fillStyle = "rgba(255,230,198,0.28)"; g.fillRect(x, jy + 3, B, 2);
    for (const ny of [jy - 24, jy + 24]) for (const f of [0.28, 0.72]) nail(g, x + B * f, ny, 5, "#4c3022");
    for (const ny of [512, 1536]) for (const f of [0.3, 0.7]) nail(g, x + B * f, ny + U(r, -3, 3), 5, "#4c3022");
    g.restore();
  }
  for (let i = 0; i <= 8; i++) {
    g.fillStyle = "rgba(86,46,28,0.52)"; g.fillRect(i * B - GAP / 2 - 2, 0, GAP + 4, S);
    g.fillStyle = "#522d1c"; g.fillRect(i * B - GAP / 2, 0, GAP, S);
  }
});

/** Crisp crisscross golden straw nest & hay bale texture, 1024 px = 1 m x 1 m (1024 px/m) */
export const hayHD = () => ctex("hayHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#cca049"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 24; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 80, 200), light = r() > 0.45;
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) =>
      blotch(g, xx, yy, rad, 1.3, light ? "244,212,118" : "152,106,42", light ? 0.28 : 0.22));
  }
  const cols = ["#e9c66a", "#dfb353", "#f3d884", "#c9953c", "#d6a548"];
  g.lineCap = "round";
  for (let i = 0; i < 1600; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), len = U(r, 38, 105), a = U(r, 0, Math.PI), bend = U(r, -12, 12);
    const w = U(r, 2.2, 4.6), col = jit(r, pick(r, cols), 0.08, 4, 0.12);
    wrap2(S, S, x, y, len * 0.65, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a);
      g.strokeStyle = "rgba(116,76,26,0.34)"; g.lineWidth = w + 1.8;
      g.beginPath(); g.moveTo(-len / 2, 1.5); g.quadraticCurveTo(0, bend + 1.5, len / 2, 1.5); g.stroke();
      g.strokeStyle = col; g.lineWidth = w;
      g.beginPath(); g.moveTo(-len / 2, 0); g.quadraticCurveTo(0, bend, len / 2, 0); g.stroke();
      g.strokeStyle = "rgba(255,244,195,0.45)"; g.lineWidth = Math.max(1, w * 0.35);
      g.beginPath(); g.moveTo(-len * 0.4, -w * 0.22); g.quadraticCurveTo(0, bend - w * 0.22, len * 0.35, -w * 0.22); g.stroke();
      g.restore();
    });
  }
});

/** Layered golden-brown cottage roof reeds, 1024 px = 2 m x 2 m (512 px/m) */
export const thatchHD = () => ctex("thatchHD", 1024, 1024, (g, r) => {
  const S = 1024, COURSES = 6, CH = S / COURSES;
  g.fillStyle = "#b8843f"; g.fillRect(0, 0, S, S);
  const reeds = ["#cf9e52", "#dfb365", "#bc8940", "#c79448", "#d6a658", "#a97634"];
  for (let row = 0; row < COURSES; row++) {
    const yTop = row * CH;
    const scallop = (x: number) => Math.sin((x / S) * TAU * 4 + row * 1.7) * 8 + Math.sin((x / S) * TAU * 9 + row) * 3;
    g.save();
    g.beginPath();
    g.moveTo(0, Math.max(0, yTop - 16));
    g.lineTo(S, Math.max(0, yTop - 16));
    for (let x = S; x >= 0; x -= 16) g.lineTo(x, yTop + CH + scallop(x));
    g.closePath();
    g.clip();
    const gr = g.createLinearGradient(0, yTop, 0, yTop + CH);
    gr.addColorStop(0, "#a87635"); gr.addColorStop(0.25, "#c9974c"); gr.addColorStop(0.85, "#dfb466"); gr.addColorStop(1, "#c79447");
    g.fillStyle = gr; g.fillRect(0, yTop - 18, S, CH + 36);
    g.lineCap = "round";
    for (let k = 0; k < 560; k++) {
      const x = U(r, 0, S), y0 = yTop + U(r, -8, CH * 0.35), len = U(r, CH * 0.55, CH * 0.95), sway = U(r, -8, 8);
      const col = jit(r, pick(r, reeds), 0.08, 4, 0.1), lw = U(r, 2.2, 4.2);
      wrapX(S, x - 12, 24, (xx) => {
        g.strokeStyle = col; g.lineWidth = lw;
        g.beginPath(); g.moveTo(xx, y0); g.lineTo(xx + sway, y0 + len); g.stroke();
        if (r() < 0.32) {
          g.strokeStyle = "rgba(255,240,198,0.30)"; g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(xx - 1, y0 + 8); g.lineTo(xx + sway - 1, y0 + len * 0.85); g.stroke();
        }
      });
    }
    g.restore();
    // warm reed course shadow line underneath scallop
    g.strokeStyle = "rgba(96,62,28,0.52)"; g.lineWidth = 7; g.lineCap = "round";
    g.beginPath();
    for (let x = 0; x <= S; x += 16) {
      const yy = yTop + CH + scallop(x);
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
    g.strokeStyle = "rgba(255,235,185,0.28)"; g.lineWidth = 3;
    g.beginPath();
    for (let x = 0; x <= S; x += 16) {
      const yy = yTop + CH + scallop(x) - 4;
      if (x === 0) g.moveTo(x, yy); else g.lineTo(x, yy);
    }
    g.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 45, 110);
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad, 1.3, "135,136,78", 0.08));
  }
});

/** Packed warm ochre farm dirt + scattered pebbles, 1024 px = 4 m x 4 m (256 px/m, low-noise painterly surface) */
export const earthPathHD = () => ctex("earthPathHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#c49c66"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 24; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 90, 240), light = r() > 0.5;
    wrap2(S, S, x, y, rad * 1.5, (xx, yy) =>
      blotch(g, xx, yy, rad, 1.4, light ? "226,196,144" : "154,114,68", light ? 0.22 : 0.18));
  }
  for (let i = 0; i < 45; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), len = U(r, 24, 58), a = U(r, -0.35, 0.35);
    wrap2(S, S, x, y, len, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a);
      g.strokeStyle = "rgba(224,194,124,0.34)"; g.lineWidth = 2.2; g.lineCap = "round";
      g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke();
      g.restore();
    });
  }
  for (let i = 0; i < 160; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rx = U(r, 3, 8.5), ry = rx * U(r, 0.6, 0.9), a = U(r, 0, Math.PI);
    const dark = r() < 0.35;
    wrap2(S, S, x, y, 12, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a);
      g.fillStyle = dark ? "rgba(128,98,66,0.45)" : pick(r, ["#e4d4b6", "#d8c4a0", "#efe3ca"]);
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
      if (!dark) {
        g.fillStyle = "rgba(255,250,235,0.42)";
        g.beginPath(); g.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.45, ry * 0.35, 0, 0, TAU); g.fill();
      }
      g.restore();
    });
  }
});

/** Stamped gleaming gold ingot & embossed coin sheet, 1024 px = 0.6 m x 0.6 m (1700 px/m) */
export const goldCoinHD = () => ctex("goldCoinHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#cfa028"; g.fillRect(0, 0, S, S);
  // Subtle gleaming bullion bars underneath
  for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) {
    const bx = col * 512 + (row % 2) * 140 + 24, by = row * 256 + 24, bw = 440, bh = 196;
    wrapX(S, bx, bw, (xx) => {
      rr(g, xx, by, bw, bh, 22);
      const gr = g.createLinearGradient(xx, by, xx, by + bh);
      gr.addColorStop(0, "#ffe47a"); gr.addColorStop(0.45, "#f5be36"); gr.addColorStop(1, "#c78918");
      g.fillStyle = gr; g.fill();
      g.strokeStyle = "#986310"; g.lineWidth = 6; g.stroke();
      rr(g, xx + 24, by + 22, bw - 48, bh - 44, 14);
      g.fillStyle = "#f9cc4c"; g.fill();
      g.strokeStyle = "rgba(255,248,204,0.65)"; g.lineWidth = 4; g.stroke();
    });
  }
  // Overlapping stamped gleaming gold coins
  for (let i = 0; i < 86; i++) {
    const cx = U(r, 0, S), cy = U(r, 0, S), rad = U(r, 34, 52);
    wrap2(S, S, cx, cy, rad + 8, (xx, yy) => {
      g.fillStyle = "rgba(128,78,12,0.45)";
      g.beginPath(); g.arc(xx + 4, yy + 5, rad, 0, TAU); g.fill();
      const cg = g.createLinearGradient(xx - rad, yy - rad, xx + rad, yy + rad);
      cg.addColorStop(0, "#fff2ad"); cg.addColorStop(0.45, "#ffd24c"); cg.addColorStop(1, "#cf921c");
      g.fillStyle = cg; g.beginPath(); g.arc(xx, yy, rad, 0, TAU); g.fill();
      g.strokeStyle = "#9c6712"; g.lineWidth = 3.5; g.stroke();
      g.strokeStyle = "rgba(255,248,205,0.75)"; g.lineWidth = 2.5;
      g.beginPath(); g.arc(xx, yy, rad * 0.76, 0, TAU); g.stroke();
      // stamped star / crown relief
      g.fillStyle = "#e0a528";
      g.beginPath();
      for (let p = 0; p < 8; p++) {
        const rr2 = p % 2 === 0 ? rad * 0.44 : rad * 0.2;
        const aa = (p * Math.PI) / 4;
        const px = xx + Math.cos(aa) * rr2, py = yy + Math.sin(aa) * rr2;
        if (p === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath(); g.fill();
      g.fillStyle = "rgba(255,255,235,0.85)";
      g.beginPath(); g.arc(xx - rad * 0.34, yy - rad * 0.34, rad * 0.14, 0, TAU); g.fill();
    });
  }
});

export const beamHD = () => ctex("beamHD", 1024, 512, (g, r) => {
  const W = 1024, H = 512, T = H / 7;
  for (let k = 0; k < 7; k++) {
    const y = k * T;
    g.save(); g.beginPath(); g.rect(0, y, W, T); g.clip();
    g.fillStyle = pick(r, ["#a8743f", "#9e6b39", "#b07a44"]); g.fillRect(0, y, W, T);
    for (let i = 0; i < 6; i++) {
      const light = r() < 0.3;
      grain(g, r, W, U(r, 0, W), y + U(r, 8, T - 8), U(r, 250, 700), U(r, 1.5, 4), U(r, 1.5, 3), light ? "rgba(255,232,190,0.12)" : "rgba(85,48,20,0.16)");
    }
    g.fillStyle = "rgba(255,235,195,0.30)"; g.fillRect(0, y + 3, W, 3);
    const sh = g.createLinearGradient(0, y + T - 12, 0, y + T);
    sh.addColorStop(0, "rgba(60,28,8,0)"); sh.addColorStop(1, "rgba(60,28,8,0.26)");
    g.fillStyle = sh; g.fillRect(0, y + T - 12, W, 12);
    const jx = U(r, 120, W - 120);
    g.fillStyle = "#54301b"; g.fillRect(jx - 2, y, 4, T);
    for (const bx of [jx - 30, jx + 30]) nail(g, bx, y + T / 2, 7, "#483632");
    g.restore();
    g.fillStyle = "#54301b"; g.fillRect(0, y - 1.5, W, 3);
  }
});

const STONE_PAL: Record<string, { cols: string[]; mortar: string }> = {
  stoneHD: { cols: ["#d6c4a8", "#cbb89c", "#decfb5", "#c2ae91", "#d0bea2"], mortar: "#a08e76" },
  towerHD: { cols: ["#d6c4a8", "#cbb89c", "#decfb5", "#c2ae91", "#d0bea2"], mortar: "#a08e76" },
  tstoneHD: { cols: ["#e2d5bc", "#d7c8ac", "#e9dec9", "#ccbca1"], mortar: "#a69881" },
  wallHD: { cols: ["#c3b198", "#b8a68b", "#cdbda3", "#af9c83", "#beac94"], mortar: "#887762" },
  copeHD: { cols: ["#e5d9c1", "#dbcdb5", "#ebe1ce", "#d3c4ac"], mortar: "#a99982" },
};
const STONE_BIG = new Set(["towerHD", "tstoneHD", "wallHD", "stoneHD"]);

export const stoneHD = (key = "stoneHD", cols = ["#ddd0bf", "#d3c5b3", "#e5d9c9", "#cabba8"], mortar = "#a39584") => {
  const pal = STONE_PAL[key];
  if (pal) { cols = pal.cols; mortar = pal.mortar; }
  const S = STONE_BIG.has(key) ? 2048 : 1024;
  const t = ctex(key, S, S, (g, r) => {
    const RH = 128, J = 7;
    g.fillStyle = mortar; g.fillRect(0, 0, S, S);
    for (let row = 0; row < S / RH; row++) {
      const y = row * RH, ws: number[] = [];
      let sum = 0;
      while (sum < S) { const w = U(r, 200, 360); ws.push(w); sum += w; }
      const k = S / sum;
      let x = (row % 2) * 140 + U(r, 0, 60);
      for (const w0 of ws) {
        const w = w0 * k, col = jit(r, pick(r, cols), 0.1, 5, 0.18), dl = U(r, -1, 1);
        const sp = Array.from({ length: 16 }, () => [r(), r(), U(r, 1, 2.2), r() < 0.6 ? 1 : 0]);
        const crack = r() < 0.15 ? Array.from({ length: 4 }, () => [r(), r()]) : null;
        wrapX(S, x % S, w, (xx) => {
          const X = xx + J / 2, Y = y + J / 2, BW = w - J, BH = RH - J;
          rr(g, X, Y, BW, BH, 5); g.fillStyle = col; g.fill();
          g.fillStyle = dl > 0 ? `rgba(255,252,245,${0.07 * dl})` : `rgba(70,55,45,${-0.06 * dl})`; g.fill();
          g.fillStyle = "rgba(255,252,245,0.22)"; g.fillRect(X + 3, Y, BW - 6, 6);
          g.fillStyle = "rgba(255,252,245,0.10)"; g.fillRect(X, Y + 4, 4, BH - 8);
          g.fillStyle = "rgba(70,55,45,0.14)"; g.fillRect(X + 3, Y + BH - 5, BW - 6, 5);
          for (const [u, v, s, dark] of sp) {
            g.fillStyle = dark ? "rgba(95,82,72,0.38)" : "rgba(255,255,255,0.35)";
            g.beginPath(); g.arc(X + 6 + u * (BW - 12), Y + 8 + v * (BH - 16), s, 0, TAU); g.fill();
          }
          if (crack) {
            g.strokeStyle = "rgba(110,90,70,0.45)"; g.lineWidth = 1.2; g.beginPath();
            crack.forEach(([u, v], i) => { const px = X + 10 + u * (BW - 20), py = Y + 10 + v * (BH - 20); if (i) g.lineTo(px, py); else g.moveTo(px, py); });
            g.stroke();
          }
        });
        x += w;
      }
    }
    const n = (S / 1024) ** 2;
    for (let i = 0; i < 14 * n; i++) {
      const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 50, 170), dark = r() < 0.75;
      wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad, 1.4, dark ? "105,82,55" : "255,246,225", dark ? U(r, 0.07, 0.13) : 0.09));
    }
    for (let i = 0; i < 8 * n; i++) {
      const x = U(r, 0, S), y = U(r, 0, S * 0.8), w = U(r, 8, 26), h = U(r, 90, 300);
      const gr = g.createLinearGradient(0, y, 0, y + h);
      gr.addColorStop(0, "rgba(95,75,52,0.14)"); gr.addColorStop(1, "rgba(95,75,52,0)");
      wrapX(S, x, w, (xx) => { g.fillStyle = gr; g.fillRect(xx, y, w, h); });
    }
    for (let i = 0; i < 160 * n; i++) {
      const x = U(r, 0, S), y = U(r, 0, S), s = U(r, 1.2, 3), d = r() < 0.65;
      g.fillStyle = d ? "rgba(90,70,50,0.32)" : "rgba(255,248,230,0.35)";
      g.beginPath(); g.arc(x, y, s, 0, TAU); g.fill();
    }
  });
  t.repeat.set(1024 / S, 1024 / S);
  return t;
};

export const cobbleHD = () => {
  const t = ctex("cobbleHD", 2048, 2048, (g, r) => {
    const S = 2048, N = 48, CH = S / N, J = 5;
    g.fillStyle = "#8a7d6a"; g.fillRect(0, 0, S, S);
    const cols = ["#c4b6a0", "#b8aa93", "#cdc1ab", "#af9f88", "#c7baa3", "#bdb19b", "#b8ad9c"];
    for (let row = 0; row < N; row++) {
      const y = row * CH, ws: number[] = [];
      let sum = 0;
      while (sum < S) { const w = U(r, 48, 72); ws.push(w); sum += w; }
      const k = S / sum;
      let x = U(r, 0, 60);
      for (const w0 of ws) {
        const w = w0 * k, col = jit(r, pick(r, cols), 0.1, 6, 0.2), dy = U(r, -1.5, 1.5), rad = U(r, 7, 12);
        const sp = Array.from({ length: 3 }, () => [r(), r(), r() < 0.5 ? 1 : 0]);
        wrapX(S, x % S, w, (xx) => {
          const X = xx + J / 2, Y = y + J / 2 + dy, W = w - J, H = CH - J;
          rr(g, X, Y, W, H, rad); g.fillStyle = col; g.fill();
          g.save(); rr(g, X, Y, W, H, rad); g.clip();
          const gr = g.createLinearGradient(X, Y, X + W * 0.6, Y + H);
          gr.addColorStop(0, "rgba(255,250,240,0.20)"); gr.addColorStop(0.5, "rgba(255,250,240,0)"); gr.addColorStop(1, "rgba(70,58,45,0.16)");
          g.fillStyle = gr; g.fillRect(X, Y, W, H);
          g.restore();
          for (const [u, v, d] of sp) {
            g.fillStyle = d ? "rgba(90,80,68,0.35)" : "rgba(255,255,255,0.3)";
            g.beginPath(); g.arc(X + 5 + u * (W - 10), Y + 5 + v * (H - 10), 1.4, 0, TAU); g.fill();
          }
        });
        x += w;
      }
    }
    for (let i = 0; i < 40; i++) {
      const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 60, 220), d = r() < 0.7;
      wrap2(S, S, x, y, rad * 1.3, (xx, yy) => blotch(g, xx, yy, rad, 1.3, d ? "90,70,48" : "255,244,220", d ? U(r, 0.06, 0.12) : 0.1));
    }
    for (let i = 0; i < 260; i++) {
      const x = U(r, 0, S), y = U(r, 0, S), rx = U(r, 2, 5), d = r() < 0.4;
      wrap2(S, S, x, y, 8, (xx, yy) => {
        g.fillStyle = d ? "rgba(95,78,58,0.55)" : pick(r, ["rgba(245,232,205,0.8)", "rgba(230,214,185,0.8)"]);
        g.beginPath(); g.ellipse(xx, yy, rx, rx * 0.75, 0, 0, TAU); g.fill();
      });
    }
  });
  t.repeat.set(0.5, 0.5);
  return t;
};

export const roofHD = (col: string, slate = false) => ctex("roofHD" + col, 1024, 1024, (g, r) => {
  const S = 1024, C = 64, TW = slate ? 52 : 77;
  g.fillStyle = col; g.fillRect(0, 0, S, S);
  for (let row = 0; row < S / C; row++) {
    const y = row * C, off = (row % 2) * TW / 2 + U(r, -6, 6);
    const n = Math.ceil(S / TW) + 1;
    for (let i = 0; i < n; i++) {
      const x = i * TW - off, tone = U(r, -1, 1);
      const fill = tone > 0 ? `rgba(255,240,225,${0.10 * tone})` : `rgba(60,25,20,${-0.10 * tone})`;
      wrapX(S, x, TW, (xx) => {
        g.fillStyle = fill; g.fillRect(xx, y, TW, C);
        const gr = g.createLinearGradient(xx, 0, xx + TW, 0);
        gr.addColorStop(0, "rgba(255,240,225,0.12)"); gr.addColorStop(0.55, "rgba(255,240,225,0)"); gr.addColorStop(1, slate ? "rgba(35,38,48,0.12)" : "rgba(60,25,20,0.12)");
        g.fillStyle = gr; g.fillRect(xx, y, TW, C);
        g.fillStyle = slate ? "rgba(35,40,50,0.24)" : "rgba(60,25,20,0.22)"; g.fillRect(xx, y, 2, C);
      });
    }
    g.fillStyle = slate ? "rgba(220,230,245,0.18)" : "rgba(255,235,220,0.22)"; g.fillRect(0, y + C - 9, S, 3);
    g.fillStyle = slate ? "rgba(35,40,50,0.28)" : "rgba(55,22,18,0.28)"; g.fillRect(0, y + C - 5, S, 5);
  }
  for (let i = 0; i < 18; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 40, 120);
    wrap2(S, S, x, y, rad * 1.5, (xx, yy) => blotch(g, xx, yy, rad, 1.5, "70,60,40", 0.08));
  }
});

/** Softened pastel olive-sage grass bank (#74ab4f / #83b85d) for Hasler Colourfulness ~78-83 */
export const grassHD = () => ctex("grassHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#74ab4f"; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 18; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 120, 320), k = r();
    const rgb = k < 0.42 ? "131,184,93" : k < 0.78 ? "102,150,70" : "148,175,98";
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad, 1.4, rgb, 0.30));
  }
  g.lineWidth = 2; g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 1200; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), h = U(r, 7, 15), lean = U(r, -3, 3), light = r() < 0.42;
    wrap2(S, S, x, y, 20, (xx, yy) => {
      g.strokeStyle = light ? "rgba(158,200,115,0.30)" : "rgba(86,128,58,0.36)";
      g.beginPath(); g.moveTo(xx - 3 + lean, yy - h); g.lineTo(xx, yy); g.lineTo(xx + 3 + lean, yy - h * 0.8); g.stroke();
    });
  }
  for (let i = 0; i < 14; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), c = pick(r, ["#f5efe0", "#ecd274", "#e3bbc4", "#f5efe0"]);
    wrap2(S, S, x, y, 8, (xx, yy) => {
      g.fillStyle = c; g.beginPath(); g.arc(xx, yy, 3.2, 0, TAU); g.fill();
      g.fillStyle = "rgba(225,180,75,0.85)"; g.beginPath(); g.arc(xx, yy, 1.2, 0, TAU); g.fill();
    });
  }
});

export const facadeHD = (key: string, wm: number, hm: number, o: { wall: string; shutter: string; door?: boolean; timber?: boolean; brick?: boolean }) => {
  const PX = Math.min(96, 2048 / Math.max(wm, hm));
  const W = Math.round(wm * PX), H = Math.round(hm * PX), m = (v: number) => v * PX;
  return ctex("facHD" + key, W, H, (g, r) => {
    if (o.brick) {
      g.fillStyle = "#e9d3b4"; g.fillRect(0, 0, W, H);
      const bw = m(0.25), bh = m(0.085);
      for (let y = 0, row = 0; y < H; y += bh, row++) for (let x = -(row % 2) * bw / 2; x < W; x += bw) {
        g.fillStyle = brickCol(r);
        g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      }
      const n = Math.round((wm * hm) / 12) + 3;
      for (let i = 0; i < n; i++) blotch(g, U(r, 0, W), U(r, 0, H), m(U(r, 0.4, 1.4)), 1.4, "70,40,30", U(r, 0.06, 0.12));
    } else {
      g.fillStyle = o.wall; g.fillRect(0, 0, W, H);
      const n = Math.round((wm * hm) / 3) + 6;
      for (let i = 0; i < n; i++) {
        const light = r() > 0.5;
        blotch(g, U(r, 0, W), U(r, 0, H), m(U(r, 0.4, 1.5)), 1.5, light ? "255,255,255" : "120,90,60", light ? 0.07 : 0.05);
      }
      for (let i = 0; i < 4; i++) {
        let x = U(r, 0, W), y = U(r, 0, H * 0.8);
        g.strokeStyle = "rgba(120,100,80,0.32)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += m(U(r, -0.08, 0.08)); y += m(U(r, 0.04, 0.12)); g.lineTo(x, y); }
        g.stroke();
      }
    }
    const floors = Math.max(1, Math.floor(hm / 2.8));
    const nWin = Math.max(1, Math.floor(wm / 2.2));
    g.fillStyle = "rgba(70,55,45,0.28)"; g.fillRect(0, H - m(0.45), W, m(0.45));
    g.fillStyle = "rgba(70,55,45,0.35)"; g.fillRect(0, H - m(0.45), W, 2);
    const timberBeam = (x: number, y: number, w: number, h: number) => {
      g.fillStyle = "#6e4a30"; g.fillRect(x, y, w, h);
      g.strokeStyle = "rgba(48,30,18,0.5)"; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = "rgba(255,230,200,0.22)"; g.fillRect(x + 2, y + 2, w - 4, 2);
    };
    if (o.timber) {
      const t = m(0.18);
      timberBeam(0, 0, t, H); timberBeam(W - t, 0, t, H); timberBeam(0, 0, W, t);
      for (let fl = 1; fl < floors; fl++) timberBeam(0, H - m(fl * 2.8) - t / 2, W, t);
      for (let i = 1; i < nWin; i++) timberBeam((i * W) / nWin - t / 2, 0, t, H - m(2.8));
    }
    const door = (cx: number) => {
      const dw = m(1.1), dh = m(2.1);
      const path = (k: number) => {
        g.beginPath(); g.moveTo(cx - dw / 2 - k, H); g.lineTo(cx - dw / 2 - k, H - dh + dw / 2);
        g.arc(cx, H - dh + dw / 2, dw / 2 + k, Math.PI, 0); g.lineTo(cx + dw / 2 + k, H); g.closePath();
      };
      path(m(0.1)); g.fillStyle = "#e9e2d4"; g.fill(); g.strokeStyle = "rgba(60,45,40,0.6)"; g.lineWidth = 1.5; g.stroke();
      path(0); g.fillStyle = "#7a4a2c"; g.fill();
      g.save(); path(0); g.clip();
      for (let x = cx - dw / 2 + m(0.14); x < cx + dw / 2; x += m(0.14)) {
        g.fillStyle = "rgba(48,26,14,0.45)"; g.fillRect(x - 1, H - dh, 2, dh);
        g.fillStyle = "rgba(255,225,190,0.15)"; g.fillRect(x + 1, H - dh, 2, dh);
      }
      g.restore();
      path(0); g.strokeStyle = "rgba(48,28,18,0.7)"; g.lineWidth = 2; g.stroke();
      nail(g, cx + dw / 3, H - dh / 2, m(0.035), "#d9b04a");
    };
    for (let fl = 0; fl < floors; fl++) for (let i = 0; i < nWin; i++) {
      const cx = ((i + 0.5) * W) / nWin, by = H - m(fl * 2.8 + 0.9);
      if (o.door && fl === 0 && i === Math.floor(nWin / 2)) { door(cx); continue; }
      const ww = m(0.85), wh = m(1.25), x0 = cx - ww / 2, y0 = by - wh, tr = m(0.08), sw = m(0.45);
      for (const sx of [x0 - tr - sw - m(0.02), x0 + ww + tr + m(0.02)]) {
        g.fillStyle = o.shutter; g.fillRect(sx, y0, sw, wh);
        const lw = Math.max(1.5, m(0.012));
        for (let ly = y0 + m(0.06); ly < y0 + wh - m(0.04); ly += m(0.06)) {
          g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(sx + m(0.04), ly, sw - m(0.08), lw);
          g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(sx + m(0.04), ly + lw, sw - m(0.08), 1);
        }
        g.strokeStyle = "rgba(0,0,0,0.18)"; g.lineWidth = m(0.03); g.strokeRect(sx + m(0.015), y0 + m(0.015), sw - m(0.03), wh - m(0.03));
        g.strokeStyle = "rgba(48,36,44,0.55)"; g.lineWidth = 1.5; g.strokeRect(sx, y0, sw, wh);
      }
      g.fillStyle = "#f7f2e8"; g.fillRect(x0 - tr, y0 - tr, ww + 2 * tr, wh + 2 * tr);
      const gl = g.createLinearGradient(0, y0, 0, y0 + wh);
      gl.addColorStop(0, "#8d9cdb"); gl.addColorStop(1, "#5761a8");
      g.fillStyle = gl; g.fillRect(x0, y0, ww, wh);
      if (r() < 0.35) {
        g.fillStyle = pick(r, ["#f5c4c8", "#f3e3c6", "#d7e6cf"]);
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + ww * 0.42, y0); g.lineTo(x0, y0 + wh * 0.75); g.fill();
        g.beginPath(); g.moveTo(x0 + ww, y0); g.lineTo(x0 + ww * 0.58, y0); g.lineTo(x0 + ww, y0 + wh * 0.75); g.fill();
      }
      g.save(); g.beginPath(); g.rect(x0, y0, ww, wh); g.clip();
      g.fillStyle = "rgba(255,255,255,0.5)";
      for (const [a, b] of [[0.3, m(0.07)], [0.58, m(0.035)]]) {
        g.save(); g.translate(x0 + ww * a, y0 + wh * 0.5); g.rotate(Math.PI / 4); g.fillRect(-b / 2, -wh, b, wh * 2); g.restore();
      }
      g.restore();
      g.fillStyle = "#f7f2e8"; g.fillRect(cx - m(0.02), y0, m(0.04), wh); g.fillRect(x0, y0 + wh * 0.45 - m(0.02), ww, m(0.04));
      g.strokeStyle = "rgba(60,45,40,0.6)"; g.lineWidth = 1.5; g.strokeRect(x0 - tr, y0 - tr, ww + 2 * tr, wh + 2 * tr);
      g.strokeStyle = "rgba(60,45,40,0.45)"; g.strokeRect(x0, y0, ww, wh);
      g.fillStyle = "#ebe3d4"; g.fillRect(x0 - tr - m(0.06), by + tr, ww + 2 * tr + m(0.12), m(0.07));
      g.fillStyle = "rgba(60,45,40,0.35)"; g.fillRect(x0 - tr - m(0.06), by + tr + m(0.07), ww + 2 * tr + m(0.12), m(0.03));
    }
  });
};

export const waterMarks = (key: string, nCrest: number, nGlint: number) => ctex("waterMarks" + key, 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#000"; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = "lighter";
  g.lineCap = "round";
  for (let i = 0; i < nCrest; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), w = U(r, 18, 44), sag = w * U(r, 0.3, 0.45), lw = U(r, 3, 5), a = U(r, 0, Math.PI);
    wrap2(S, S, x, y, w, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a);
      const arc = (dy: number, col: string, k: number) => {
        g.strokeStyle = col; g.lineWidth = lw * k;
        g.beginPath(); g.moveTo(-w / 2, dy); g.quadraticCurveTo(0, dy - sag * 2, w / 2, dy); g.stroke();
      };
      arc(0, "rgb(255,0,0)", 1);
      arc(lw * 1.5, "rgb(0,255,0)", 0.9);
      g.restore();
    });
  }
  for (let i = 0; i < nGlint; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), len = U(r, 40, 140), lw = U(r, 1.2, 2.4), a = U(r, 0, Math.PI);
    wrap2(S, S, x, y, len, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a); g.strokeStyle = "rgb(0,0,255)"; g.lineWidth = lw;
      g.beginPath(); g.moveTo(-len / 2, 0); g.lineTo(len / 2, 0); g.stroke(); g.restore();
    });
  }
  g.globalCompositeOperation = "source-over";
});
export const waterNear = () => waterMarks("near", 28, 5);
export const waterFar = () => waterMarks("far", 220, 30);

export const CLOUD_DAY = { lit: "#fbf8f1", mid: "#e1e5f3", shade: "#c3cbe9" };
export const CLOUD_GOLD = { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" };
export const cloudHD = (seed: number, pal = CLOUD_DAY) => ctex(`cloudHD_${pal.lit}_${seed}`, 1024, 512, (g) => {
  const r = rng(seed * 7919 + 17);
  const W = 1024, H = 512, base = 400;
  const n = 6 + Math.floor(r() * 4), lobes: { x: number; y: number; r: number }[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, rad = (60 + 110 * Math.sin(Math.PI * t) ** 0.8) * U(r, 0.75, 1.15);
    lobes.push({ x: 150 + t * 724 + U(r, -30, 30), y: base - rad * U(r, 0.35, 0.65), r: rad });
  }
  for (let i = 0; i < Math.floor(n / 2); i++) {
    const t = U(r, 0.25, 0.75), rad = U(r, 60, 110);
    lobes.push({ x: 150 + t * 724, y: base - 150 - rad * U(r, 0.3, 0.7), r: rad });
  }
  const layer = (dx: number, dy: number, k: number, col: string, blur: number) => {
    g.save(); g.filter = `blur(${blur}px)`; g.fillStyle = col; g.beginPath();
    for (const l of lobes) { const x = l.x + dx * l.r, y = l.y + dy * l.r; g.moveTo(x + l.r * k, y); g.arc(x, y, l.r * k, 0, TAU); }
    g.fill(); g.restore();
  };
  layer(0, 0, 1.0, pal.shade, 6);
  layer(-0.04, -0.12, 0.9, pal.mid, 8);
  layer(-0.1, -0.26, 0.72, pal.lit, 10);
  g.globalCompositeOperation = "destination-in";
  const m = g.createLinearGradient(0, base - 18, 0, base + 6);
  m.addColorStop(0, "rgba(0,0,0,1)"); m.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = m; g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = "source-over";
});

export const chainHD = () => ctex("chainHD", 256, 1024, (g) => {
  const F = 64, P = 128;
  g.fillStyle = "#4a5160"; g.fillRect(0, 0, 256, 1024);
  for (let f = 0; f < 4; f++) {
    const cx = f * F + F / 2;
    for (let i = 0; i < 1024 / P; i++) {
      const cy = i * P + P / 2;
      if (i % 2 === 0) {
        g.lineWidth = 15; g.strokeStyle = "#8a93a3"; g.beginPath(); g.ellipse(cx, cy, 22, 58, 0, 0, TAU); g.stroke();
        g.lineWidth = 2.5; g.strokeStyle = "#3a404d";
        for (const d of [-7.5, 7.5]) { g.beginPath(); g.ellipse(cx, cy, 22 + d, 58 + d, 0, 0, TAU); g.stroke(); }
        g.lineWidth = 5; g.strokeStyle = "#e4e6ea"; g.beginPath(); g.ellipse(cx, cy, 22, 58, 0, Math.PI * 1.05, Math.PI * 1.55); g.stroke();
        g.fillStyle = "#fbfaf4"; g.beginPath(); g.arc(cx - 15, cy - 40, 2.5, 0, TAU); g.fill();
      } else {
        rr(g, cx - 8, cy - 62, 16, 124, 8); g.fillStyle = "#7d8696"; g.fill();
        g.strokeStyle = "#3a404d"; g.lineWidth = 2.5; g.stroke();
        g.fillStyle = "#d9dce3"; g.fillRect(cx - 5, cy - 52, 3, 104);
      }
    }
  }
});

/** Brushed & riveted warm copper pipeline texture (1024x1024, crisp cartoon contrast <= 6 steps) */
export const copperHD = () => ctex("copperHD", 1024, 1024, (g, r) => {
  const S = 1024;
  const gr = g.createLinearGradient(0, 0, S, 0);
  gr.addColorStop(0, "#c87143");
  gr.addColorStop(0.28, "#de8c5a");
  gr.addColorStop(0.5, "#eb9f6e");
  gr.addColorStop(0.75, "#d27948");
  gr.addColorStop(1, "#c87143");
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  // Subtle brushed copper streaks
  for (let i = 0; i < 42; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), w = U(r, 40, 140);
    g.fillStyle = r() > 0.45 ? "rgba(255,224,185,0.12)" : "rgba(135,62,32,0.10)";
    wrapX(S, x, w, (xx) => g.fillRect(xx, y, w, 4));
  }
  // Welded collar seam bands + copper rivets
  for (const sy of [64, 512, 960]) {
    g.fillStyle = "rgba(110,48,24,0.34)";
    g.fillRect(0, sy - 6, S, 12);
    g.fillStyle = "rgba(255,228,195,0.28)";
    g.fillRect(0, sy + 6, S, 4);
    for (let rx = 48; rx < S; rx += 96) {
      nail(g, rx, sy - 20, 6, "#8c4625");
      nail(g, rx, sy + 20, 6, "#8c4625");
    }
  }
});

/** Sparkling translucent turquoise-blue crystal spring water (restrained crisp white foam crests <= 0.9%) */
export const springWaterHD = () => ctex("springWaterHD", 1024, 1024, (g, r) => {
  const S = 1024;
  const gr = g.createLinearGradient(0, 0, 0, S);
  gr.addColorStop(0, "#4eb9d8");
  gr.addColorStop(0.5, "#42a8c8");
  gr.addColorStop(1, "#4eb9d8");
  g.fillStyle = gr;
  g.fillRect(0, 0, S, S);
  // Soft sunlit caustic ribbons
  for (let i = 0; i < 18; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 70, 170);
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) =>
      blotch(g, xx, yy, rad, 1.5, r() > 0.4 ? "135,232,250" : "48,140,178", 0.16));
  }
  // Restrained crisp cartoon ripple arcs
  g.lineCap = "round";
  for (let i = 0; i < 36; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), len = U(r, 34, 86);
    wrap2(S, S, x, y, len, (xx, yy) => {
      g.strokeStyle = i % 3 === 0 ? "rgba(244,252,255,0.58)" : "rgba(175,240,255,0.40)";
      g.lineWidth = i % 3 === 0 ? 3.0 : 2.5;
      g.beginPath();
      g.moveTo(xx - len / 2, yy);
      g.quadraticCurveTo(xx, yy - 6, xx + len / 2, yy);
      g.stroke();
    });
  }
  // Subtle sparkle glints
  for (let i = 0; i < 16; i++) {
    const x = U(r, 0, S), y = U(r, 0, S);
    g.fillStyle = "rgba(255,255,255,0.72)";
    g.beginPath(); g.arc(x, y, 2.8, 0, TAU); g.fill();
  }
});

/** Cozy patchwork quilt blanket for Man B's sunlit cottage bed */
export const quiltHD = () => ctex("quiltHD", 1024, 1024, (g, r) => {
  const S = 1024, N = 8, Q = S / N;
  const cols = ["#d66852", "#6ea378", "#e8c066", "#f2e4c8", "#6598b5", "#de8a5c"];
  for (let row = 0; row < N; row++) {
    for (let col = 0; col < N; col++) {
      const x = col * Q, y = row * Q;
      g.fillStyle = cols[(row * 3 + col * 2) % cols.length];
      g.fillRect(x, y, Q, Q);
      g.strokeStyle = "rgba(250,242,226,0.55)";
      g.lineWidth = 3;
      g.setLineDash([10, 8]);
      g.strokeRect(x + 8, y + 8, Q - 16, Q - 16);
      g.setLineDash([]);
      if ((row + col) % 2 === 0) {
        g.fillStyle = "rgba(255,248,232,0.35)";
        g.beginPath();
        g.moveTo(x + Q / 2, y + 24);
        g.lineTo(x + Q - 24, y + Q / 2);
        g.lineTo(x + Q / 2, y + Q - 24);
        g.lineTo(x + 24, y + Q / 2);
        g.closePath();
        g.fill();
      }
    }
  }
  // Soft warm fabric shading
  for (let i = 0; i < 10; i++) {
    blotch(g, U(r, 0, S), U(r, 0, S), U(r, 100, 220), 1.2, "255,244,216", 0.08);
  }
});

/** Painted wooden village square market signboard (front-facing text) */
export const villageSignTex = () => ctex("villageSignTex", 512, 256, (g) => {
  g.fillStyle = "#6d472c"; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#48424e"; g.fillRect(18, 18, 476, 220);
  g.strokeStyle = "#e2bb6a"; g.lineWidth = 6; g.strokeRect(24, 24, 464, 208);
  g.fillStyle = "#f9f0dc"; g.textAlign = "center"; g.font = "bold 48px Georgia, serif";
  g.fillText("VILLAGE SQUARE", 256, 108);
  g.fillStyle = "#ffd86b"; g.font = "bold 32px Georgia, serif";
  g.fillText("FRESH WATER  •  MARKET", 256, 174);
});

/** Open tally ledger page texture for Man A's counting table */
export const ledgerTex = () => ctex("ledgerTex", 512, 512, (g) => {
  g.fillStyle = "#f4ead4"; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#c8b38c"; g.fillRect(252, 0, 8, 512);
  g.strokeStyle = "rgba(128,96,68,0.42)"; g.lineWidth = 2;
  for (let y = 52; y < 480; y += 36) {
    g.beginPath(); g.moveTo(28, y); g.lineTo(232, y); g.stroke();
    g.beginPath(); g.moveTo(280, y); g.lineTo(484, y); g.stroke();
  }
  g.fillStyle = "#5c422c";
  for (let y = 44; y < 380; y += 36) {
    g.fillRect(36, y - 8, 92, 5);
    g.fillRect(160, y - 8, 48, 5);
    g.fillRect(288, y - 8, 86, 5);
  }
});

/** Sun-baked cracked dry ochre earth for Zone A Barren Field (1024 px = 4 m x 4 m, crisp beveled cracks, L* >= 24) */
export const dryEarthHD = () => ctex("dryEarthHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#cba26a";
  g.fillRect(0, 0, S, S);

  // Broad sun-parched ochre/sandstone variation
  for (let i = 0; i < 28; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 90, 230), light = r() > 0.45;
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) =>
      blotch(g, xx, yy, rad, 1.4, light ? "232,202,150" : "162,116,66", light ? 0.24 : 0.20));
  }

  // Polygonal drying-earth crack plates (Voronoi-style jittered grid with light bevel + dark fissure)
  const N = 8, cell = S / N;
  const pts: [number, number][][] = [];
  for (let gy = 0; gy <= N; gy++) {
    pts[gy] = [];
    for (let gx = 0; gx <= N; gx++) {
      const wrapGx = gx === N ? pts[gy][0][0] + S : (gx + 0.25 + r() * 0.5) * cell;
      const wrapGy = gy === N ? pts[0][gx][1] + S : (gy + 0.25 + r() * 0.5) * cell;
      pts[gy][gx] = [wrapGx, wrapGy];
    }
  }
  const drawCrack = (x0: number, y0: number, x1: number, y1: number) => {
    const mx = (x0 + x1) * 0.5 + U(r, -12, 12);
    const my = (y0 + y1) * 0.5 + U(r, -12, 12);
    wrap2(S, S, (x0 + x1) * 0.5, (y0 + y1) * 0.5, cell, (cx, cy) => {
      const dx = cx - (x0 + x1) * 0.5, dy = cy - (y0 + y1) * 0.5;
      // Sunlit top bevel (+5 L*)
      g.strokeStyle = "rgba(245,218,168,0.42)";
      g.lineWidth = 4.5;
      g.lineCap = "round";
      g.beginPath(); g.moveTo(x0 + dx, y0 + dy - 2); g.quadraticCurveTo(mx + dx, my + dy - 2, x1 + dx, y1 + dy - 2); g.stroke();
      // Crisp dark crack seam (L* >= 22)
      g.strokeStyle = "rgba(92,62,38,0.68)";
      g.lineWidth = 3.2;
      g.beginPath(); g.moveTo(x0 + dx, y0 + dy); g.quadraticCurveTo(mx + dx, my + dy, x1 + dx, y1 + dy); g.stroke();
    });
  };
  for (let gy = 0; gy < N; gy++) {
    for (let gx = 0; gx < N; gx++) {
      const [ax, ay] = pts[gy][gx];
      const [bx, by] = pts[gy][gx + 1];
      const [cx, cy] = pts[gy + 1][gx];
      drawCrack(ax, ay, bx, by);
      drawCrack(ax, ay, cx, cy);
    }
  }

  // Scattered sun-bleached gravel pebbles
  for (let i = 0; i < 150; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rx = U(r, 3.5, 9), ry = rx * U(r, 0.55, 0.88), a = U(r, 0, Math.PI);
    wrap2(S, S, x, y, 12, (xx, yy) => {
      g.save(); g.translate(xx, yy); g.rotate(a);
      g.fillStyle = pick(r, ["#dfc9a4", "#d2b890", "#ebe0c4", "#a9855a"]);
      g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
      g.fillStyle = "rgba(255,248,230,0.4)";
      g.beginPath(); g.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.4, ry * 0.3, 0, 0, TAU); g.fill();
      g.restore();
    });
  }
});

/** Dry warm olive-sage meadow grass surrounding the barren field & valley */
export const dryGrassHD = () => ctex("dryGrassHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#88ab54";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 20; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 110, 300), k = r();
    const rgb = k < 0.45 ? "162,178,92" : k < 0.8 ? "118,154,72" : "188,176,102";
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad, 1.4, rgb, 0.30));
  }
  g.lineWidth = 2; g.lineCap = "round"; g.lineJoin = "round";
  for (let i = 0; i < 1100; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), h = U(r, 7, 15), lean = U(r, -3, 3), light = r() < 0.45;
    wrap2(S, S, x, y, 20, (xx, yy) => {
      g.strokeStyle = light ? "rgba(204,198,118,0.34)" : "rgba(102,134,62,0.36)";
      g.beginPath(); g.moveTo(xx - 3 + lean, yy - h); g.lineTo(xx, yy); g.lineTo(xx + 3 + lean, yy - h * 0.8); g.stroke();
    });
  }
});

/** Dusty rutted cart track along z = -5.5 prior to King's Highway construction */
export const dustyTrailHD = () => ctex("dustyTrailHD", 1024, 1024, (g, r) => {
  const S = 1024;
  g.fillStyle = "#c9a672";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 20; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 80, 220), light = r() > 0.5;
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) =>
      blotch(g, xx, yy, rad, 1.5, light ? "230,202,155" : "165,128,82", 0.22));
  }
  // Twin wagon wheel ruts running along U (X)
  for (const ry of [310, 714]) {
    const gr = g.createLinearGradient(0, ry - 52, 0, ry + 52);
    gr.addColorStop(0, "rgba(130,96,58,0)");
    gr.addColorStop(0.5, "rgba(130,96,58,0.32)");
    gr.addColorStop(1, "rgba(130,96,58,0)");
    g.fillStyle = gr;
    g.fillRect(0, ry - 52, S, 104);
    g.fillStyle = "rgba(242,216,172,0.22)";
    g.fillRect(0, ry - 60, S, 10);
    g.fillRect(0, ry + 50, S, 10);
  }
  for (let i = 0; i < 120; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rx = U(r, 3, 7), ry = rx * 0.7;
    wrap2(S, S, x, y, 10, (xx, yy) => {
      g.fillStyle = pick(r, ["#e4d2b2", "#cbb48e", "#9e7e56"]);
      g.beginPath(); g.ellipse(xx, yy, rx, ry, U(r, 0, Math.PI), 0, TAU); g.fill();
    });
  }
});

/** Moss-flecked granite boulder surface for Zone A rock clusters */
export const mossStoneHD = () => ctex("mossStoneHD", 512, 512, (g, r) => {
  const S = 512;
  g.fillStyle = "#b5aba0";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 22; i++) {
    const x = U(r, 0, S), y = U(r, 0, S), rad = U(r, 30, 95);
    const kind = r();
    const rgb = kind < 0.36 ? "128,150,86" : kind < 0.68 ? "214,204,190" : "118,108,98";
    wrap2(S, S, x, y, rad * 1.4, (xx, yy) => blotch(g, xx, yy, rad, 1.3, rgb, kind < 0.36 ? 0.36 : 0.24));
  }
  for (let i = 0; i < 16; i++) {
    g.strokeStyle = "rgba(76,68,62,0.34)";
    g.lineWidth = 2;
    const x = U(r, 20, S - 20), y = U(r, 20, S - 20);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + U(r, -45, 45), y + U(r, -35, 35)); g.stroke();
  }
});

/** Burlap grain sack texture */
export const sackTex = () => ctex("cleverSack", 256, 256, (g, r) => {
  g.fillStyle = "#cda978"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(128,96,58,0.28)"; g.lineWidth = 2;
  for (let i = 0; i < 256; i += 10) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  g.fillStyle = "#b55242"; g.fillRect(0, 108, 256, 18);
  g.fillStyle = "#4c6f88"; g.fillRect(0, 134, 256, 10);
  for (let i = 0; i < 12; i++) {
    g.fillStyle = "rgba(110,80,45,0.14)";
    g.beginPath(); g.ellipse(r() * 256, r() * 256, 14 + r() * 24, 10 + r() * 18, 0, 0, TAU); g.fill();
  }
});

/** Oak barrel staves & iron hoops texture */
export const barrelTex = () => ctex("cleverBarrel", 256, 256, (g) => {
  g.fillStyle = "#a36d40"; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 32) {
    g.fillStyle = (x / 32) % 2 ? "#ae784a" : "#986339";
    g.fillRect(x, 0, 30, 256);
    g.fillStyle = "#54301d"; g.fillRect(x + 30, 0, 2, 256);
  }
  for (const y of [32, 118, 204]) {
    g.fillStyle = "#4d4a54"; g.fillRect(0, y, 256, 20);
    g.fillStyle = "rgba(255,255,255,0.22)"; g.fillRect(0, y + 2, 256, 3);
  }
});

/** Striped market stall awning texture */
export const awningTex = (stripe = "#c6503e") => ctex("cleverAwning_" + stripe, 512, 512, (g) => {
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? "#f4ead4" : stripe;
    g.fillRect(i * 64, 0, 64, 512);
    g.fillStyle = "rgba(60,30,20,0.08)";
    g.fillRect(i * 64 + 58, 0, 6, 512);
  }
  g.fillStyle = "rgba(65,35,25,0.16)";
  g.fillRect(0, 488, 512, 24);
});
