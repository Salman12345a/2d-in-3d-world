// High-craft procedural Canvas2D texture suite modeled strictly on `references/reports/textures.md`:
// - Individual plank/stone light top bevels (+5 L*) & dark bottom lips (-3 L*)
// - Thin crisp 3-5 px dark joints (zero muddy blurred smudges)
// - Reflective tinted window glass with curtains, hand-lettered stencil crates, damask walls, and open book/bill graphics.
import * as THREE from "three";

export const kitRng = (seed: number) => {
  let s = seed | 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const texCache = new Map<string, THREE.CanvasTexture>();

export const makeKitTex = (
  key: string,
  w: number,
  h: number,
  draw: (g: CanvasRenderingContext2D, r: () => number) => void,
  seed = 101,
  repeat?: [number, number],
): THREE.CanvasTexture => {
  const fullKey = repeat ? `${key}|${repeat[0]}x${repeat[1]}` : key;
  const hit = texCache.get(fullKey);
  if (hit) return hit;

  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const g = cv.getContext("2d")!;
  draw(g, kitRng(seed));

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  texCache.set(fullKey, tex);
  return tex;
};

/** Beveled wood planks (`textures.md` §3.1: +5 L* top lip, -3 L* lower lip, crisp 4 px seam, subtle knots & nails). */
export const beveledPlanksHD = (
  key: string,
  opts: {
    baseHex?: string;
    seamHex?: string;
    rows?: number;
    cols?: number;
    repeat?: [number, number];
    vertical?: boolean;
  } = {},
): THREE.CanvasTexture => {
  const {
    baseHex = "#dfa55e",
    seamHex = "#572107",
    rows = 10,
    cols = 4,
    repeat,
    vertical = false,
  } = opts;

  return makeKitTex(
    `bevelPlanks_${key}`,
    1024,
    1024,
    (g, r) => {
      const base = new THREE.Color(baseHex);
      g.fillStyle = "#" + base.getHexString();
      g.fillRect(0, 0, 1024, 1024);

      if (vertical) {
        g.save();
        g.translate(1024, 0);
        g.rotate(Math.PI / 2);
      }

      const rh = 1024 / rows;
      for (let row = 0; row < rows; row++) {
        const y = row * rh;
        const offset = (row % 2) * (512 / cols) + (r() - 0.5) * 48;
        const bw = 1024 / cols;

        for (let ci = -1; ci <= cols; ci++) {
          const x = ci * bw + offset;
          const dl = (r() - 0.5) * 0.04;
          const plankCol = base.clone().offsetHSL((r() - 0.5) * 0.012, (r() - 0.5) * 0.03, dl);
          const topLip = plankCol.clone().offsetHSL(0, 0, 0.055);
          const botLip = plankCol.clone().offsetHSL(0, 0.01, -0.045);

          g.fillStyle = "#" + plankCol.getHexString();
          g.fillRect(x, y, bw + 1, rh + 1);

          // Top light bevel (+5 L*) and bottom shaded lip (-3 L*)
          g.fillStyle = "#" + topLip.getHexString();
          g.fillRect(x, y + 3, bw + 1, 6);
          g.fillStyle = "#" + botLip.getHexString();
          g.fillRect(x, y + rh - 6, bw + 1, 5);

          // Soft organic wood grain sweeps (wide & subtle, never busy stripe noise)
          g.strokeStyle = "rgba(87, 33, 7, 0.10)";
          g.lineWidth = 2.2;
          for (let gi = 0; gi < 3; gi++) {
            const gy = y + rh * (0.25 + gi * 0.24) + (r() - 0.5) * 6;
            g.beginPath();
            g.moveTo(x + 6, gy);
            g.bezierCurveTo(x + bw * 0.35, gy + (r() - 0.5) * 8, x + bw * 0.65, gy + (r() - 0.5) * 8, x + bw - 6, gy);
            g.stroke();
          }

          // Rare wood knot
          if (r() < 0.28) {
            const kx = x + bw * (0.25 + r() * 0.5);
            const ky = y + rh * (0.35 + r() * 0.3);
            g.strokeStyle = "rgba(87, 33, 7, 0.22)";
            g.lineWidth = 1.8;
            g.beginPath();
            g.ellipse(kx, ky, 14, 7, 0, 0, Math.PI * 2);
            g.stroke();
          }

          // Two crisp nails near each butt joint
          g.fillStyle = seamHex;
          for (const nx of [x + 14, x + bw - 14]) {
            for (const ny of [y + rh * 0.28, y + rh * 0.72]) {
              g.beginPath();
              g.arc(nx, ny, 3.0, 0, Math.PI * 2);
              g.fill();
            }
          }

          // Crisp thin vertical butt joint (~3.5 px)
          g.fillStyle = seamHex;
          g.fillRect(x - 1.5, y, 3.5, rh);
        }

        // Crisp thin horizontal seam line (~4 px)
        g.fillStyle = seamHex;
        g.fillRect(0, y - 2, 1024, 4);
      }

      if (vertical) g.restore();
    },
    2026 + key.length * 19,
    repeat,
  );
};

/** Irregular beveled ashlar stone / flagstones (`textures.md` §3.3 — NO polka-dot cobbles!). */
export const flagstoneHD = (
  key: string,
  opts: { baseHex?: string; mortarHex?: string; rows?: number; cols?: number; repeat?: [number, number] } = {},
): THREE.CanvasTexture => {
  const {
    baseHex = "#cbc0b6",
    mortarHex = "#786a62",
    rows = 7,
    cols = 5,
    repeat,
  } = opts;

  return makeKitTex(
    `flagstone_${key}`,
    1024,
    1024,
    (g, r) => {
      g.fillStyle = mortarHex;
      g.fillRect(0, 0, 1024, 1024);
      const base = new THREE.Color(baseHex);
      const rh = 1024 / rows;

      for (let row = 0; row < rows; row++) {
        const bw = 1024 / cols;
        const off = (row % 2) * (bw * 0.5);
        for (let ci = -1; ci <= cols; ci++) {
          const x = ci * bw + off + 3;
          const y = row * rh + 3;
          const w = bw - 6;
          const h = rh - 6;
          const c = base.clone().offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.04, (r() - 0.5) * 0.06);
          const hi = c.clone().offsetHSL(0, 0, 0.055);
          const lo = c.clone().offsetHSL(0, 0, -0.04);

          // Chamfered block path
          const rad = 8;
          g.beginPath();
          g.roundRect(x, y, w, h, rad);
          g.fillStyle = "#" + c.getHexString();
          g.fill();

          // Top sunlit bevel & lower shadow lip
          g.fillStyle = "#" + hi.getHexString();
          g.fillRect(x + 4, y + 2, w - 8, 5);
          g.fillStyle = "#" + lo.getHexString();
          g.fillRect(x + 4, y + h - 7, w - 8, 5);

          // Hairline surface crack or speckle
          g.fillStyle = "rgba(70, 56, 52, 0.22)";
          for (let si = 0; si < 5; si++) {
            g.fillRect(x + 12 + r() * (w - 24), y + 10 + r() * (h - 20), 2.5 + r() * 2, 2.5);
          }
          if (r() < 0.35) {
            const cx = x + w * (0.3 + r() * 0.4);
            const cy = y + h * (0.3 + r() * 0.4);
            g.strokeStyle = "rgba(80, 68, 62, 0.32)";
            g.lineWidth = 1.6;
            g.beginPath();
            g.moveTo(cx, cy);
            g.lineTo(cx + (r() - 0.5) * 28, cy + (r() - 0.5) * 22);
            g.stroke();
          }
        }
      }
    },
    3031 + key.length * 13,
    repeat,
  );
};

/** Mid-tone reflected glass with diagonal sun glare + draped side curtains (`textures.md` §3.4). */
export const windowGlassHD = (
  key: string,
  opts: { glassHex?: string; glareHex?: string; curtainHex?: string | null } = {},
): THREE.CanvasTexture => {
  const { glassHex = "#6c76a8", glareHex = "#b9d3e8", curtainHex = "#f2cdd6" } = opts;
  return makeKitTex(
    `winGlass_${key}`,
    256,
    256,
    (g) => {
      const grad = g.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, glassHex);
      grad.addColorStop(1, "#505784");
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);

      // Diagonal crisp window sky glints
      g.save();
      g.globalAlpha = 0.42;
      g.fillStyle = glareHex;
      g.beginPath();
      g.moveTo(28, 256);
      g.lineTo(130, 0);
      g.lineTo(162, 0);
      g.lineTo(60, 256);
      g.closePath();
      g.fill();
      g.beginPath();
      g.moveTo(118, 256);
      g.lineTo(205, 0);
      g.lineTo(222, 0);
      g.lineTo(135, 256);
      g.closePath();
      g.fill();
      g.restore();

      if (curtainHex) {
        const shade = "#" + new THREE.Color(curtainHex).offsetHSL(0, 0.04, -0.10).getHexString();
        for (const isRight of [false, true]) {
          g.beginPath();
          if (!isRight) {
            g.moveTo(0, 0);
            g.lineTo(66, 0);
            g.quadraticCurveTo(52, 130, 24, 155);
            g.quadraticCurveTo(54, 210, 62, 256);
            g.lineTo(0, 256);
          } else {
            g.moveTo(256, 0);
            g.lineTo(190, 0);
            g.quadraticCurveTo(204, 130, 232, 155);
            g.quadraticCurveTo(202, 210, 194, 256);
            g.lineTo(256, 256);
          }
          g.closePath();
          g.fillStyle = curtainHex;
          g.fill();
          g.strokeStyle = shade;
          g.lineWidth = 3;
          g.stroke();
        }
      }
    },
    411,
  );
};

/** Aged hand-lettered stencil wood plaque (modeled after `short12_0180` crate / `short02` signage). */
export const stencilSignTex = (
  key: string,
  headline: string,
  subline = "",
  opts: { bgHex?: string; inkHex?: string } = {},
): THREE.CanvasTexture => {
  const { bgHex = "#d89a56", inkHex = "#2e1a12" } = opts;
  return makeKitTex(
    `stencil_${key}_${headline}`,
    512,
    256,
    (g, r) => {
      const base = new THREE.Color(bgHex);
      g.fillStyle = bgHex;
      g.fillRect(0, 0, 512, 256);

      // 3 crisp beveled planks across the crate/sign face
      for (let i = 0; i < 3; i++) {
        const y = i * (256 / 3);
        const pc = base.clone().offsetHSL(0, 0, (r() - 0.5) * 0.04);
        g.fillStyle = "#" + pc.getHexString();
        g.fillRect(0, y, 512, 256 / 3);
        g.fillStyle = "#" + pc.clone().offsetHSL(0, 0, 0.05).getHexString();
        g.fillRect(0, y + 2, 512, 5);
        g.fillStyle = "#572107";
        g.fillRect(0, y, 512, 3.5);
      }

      // Bold stenciled headline + optional subline
      g.fillStyle = inkHex;
      g.textAlign = "center";
      g.textBaseline = "middle";
      const cy = subline ? 104 : 128;
      g.font = "900 66px Georgia, 'Times New Roman', serif";
      g.fillText(headline, 256, cy, 460);
      if (subline) {
        g.font = "700 28px Georgia, 'Times New Roman', serif";
        g.fillText(subline, 256, 174, 450);
      }

      // Light distressed stencil grain specks
      g.fillStyle = "rgba(220, 165, 95, 0.25)";
      for (let i = 0; i < 24; i++) {
        g.fillRect(40 + r() * 430, 50 + r() * 150, 3 + r() * 4, 2 + r() * 3);
      }
    },
    512 + headline.length * 7,
  );
};

/** Quilted damask velvet interior wall (`short02_0180` crimson parlor style). */
export const quiltedWallTex = (
  key: string,
  baseHex = "#8c2c38",
  tuftHex = "#5b1720",
  repeat: [number, number] = [3, 2],
): THREE.CanvasTexture =>
  makeKitTex(
    `quiltWall_${key}`,
    512,
    512,
    (g) => {
      const base = new THREE.Color(baseHex);
      g.fillStyle = baseHex;
      g.fillRect(0, 0, 512, 512);
      const step = 64;
      g.strokeStyle = "#" + base.clone().offsetHSL(0, 0, -0.09).getHexString();
      g.lineWidth = 3;
      for (let d = -512; d <= 1024; d += step) {
        g.beginPath();
        g.moveTo(d, 0);
        g.lineTo(d + 512, 512);
        g.stroke();
        g.beginPath();
        g.moveTo(d, 512);
        g.lineTo(d + 512, 0);
        g.stroke();
      }
      for (let y = 0; y <= 512; y += step) {
        for (let x = 0; x <= 512; x += step) {
          g.fillStyle = tuftHex;
          g.beginPath();
          g.arc(x + ((y / step) % 2) * (step / 2), y, 5, 0, Math.PI * 2);
          g.fill();
        }
      }
    },
    619,
    repeat,
  );

/** Warm storybook framed art / Polaroid keepsake texture (`short05_0180`, `short02_0180`). */
export const framedArtTex = (
  key: string,
  caption: string,
  opts: { skyHex?: string; groundHex?: string; accentHex?: string } = {},
): THREE.CanvasTexture => {
  const { skyHex = "#f6c989", groundHex = "#5c9e64", accentHex = "#d65d48" } = opts;
  return makeKitTex(
    `framedArt_${key}`,
    256,
    256,
    (g) => {
      // Polaroid / gallery mat paper border
      g.fillStyle = "#f4ede0";
      g.fillRect(0, 0, 256, 256);
      // Inner painted scene
      const sky = g.createLinearGradient(0, 18, 0, 140);
      sky.addColorStop(0, "#75a6dd");
      sky.addColorStop(1, skyHex);
      g.fillStyle = sky;
      g.fillRect(20, 20, 216, 174);

      g.fillStyle = groundHex;
      g.beginPath();
      g.ellipse(128, 186, 125, 42, 0, Math.PI, Math.PI * 2);
      g.fill();
      g.fillRect(20, 152, 216, 42);

      // Sun & simple storybook cottage / boat silhouette
      g.fillStyle = "#fff1c2";
      g.beginPath();
      g.arc(178, 70, 20, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = accentHex;
      g.fillRect(72, 114, 54, 42);
      g.beginPath();
      g.moveTo(66, 116);
      g.lineTo(99, 86);
      g.lineTo(132, 116);
      g.closePath();
      g.fill();

      // Handwritten caption along bottom mat
      g.fillStyle = "#2d1e1c";
      g.textAlign = "center";
      g.font = "italic 700 26px Georgia, serif";
      g.fillText(caption, 128, 228, 210);
    },
    733 + caption.length,
  );
};

/** Open book spread pages (`lines` & warm ivory paper margin). */
export const openBookTex = (key: string, title = "LEDGER"): THREE.CanvasTexture =>
  makeKitTex(
    `openBook_${key}`,
    512,
    256,
    (g) => {
      g.fillStyle = "#f6edd8";
      g.fillRect(0, 0, 512, 256);
      // Center spine crease shading
      const gr = g.createLinearGradient(232, 0, 280, 0);
      gr.addColorStop(0, "rgba(120,85,55,0)");
      gr.addColorStop(0.5, "rgba(95,62,40,0.34)");
      gr.addColorStop(1, "rgba(120,85,55,0)");
      g.fillStyle = gr;
      g.fillRect(228, 0, 56, 256);

      g.fillStyle = "#3a251c";
      g.font = "700 24px Georgia, serif";
      g.textAlign = "center";
      g.fillText(title, 128, 42);
      g.fillStyle = "#6e4e3a";
      for (let side = 0; side < 2; side++) {
        const x0 = side === 0 ? 34 : 284;
        for (let line = 0; line < 8; line++) {
          const w = 135 + ((line * 37 + side * 23) % 50);
          g.fillRect(x0, 66 + line * 20, w, 4);
        }
      }
    },
    809,
  );
