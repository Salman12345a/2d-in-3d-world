/**
 * Realistic Curiosity Wall Exhibits (`src/longform/kingdom/shared/exhibits.tsx`).
 * Follows `.agents/skills/realistic-wall-exhibits/SKILL.md`:
 *   - Preloads all 6 `public/assets/kingdom/*.jpg` exhibits via Remotion `delayRender` + `staticFile`.
 *   - Composites each painting onto a `1024x1280` warm parchment/linen mat below the `0.84` Bloom limit.
 *   - Mounts inside physical mahogany & brushed brass gallery frames with zero z-fighting.
 */
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import { pbrBox, pbrBrass, pbrLacquer, pbrStd } from "../../pbr_base/pbr_kit";

export type KingdomExhibitId =
  | "five_kingdoms"
  | "ferry_disaster"
  | "builder_mother"
  | "two_tables"
  | "rich_vs_poor"
  | "wheat_seal";

const EXHIBIT_FILES: Record<KingdomExhibitId, string> = {
  five_kingdoms: "assets/kingdom/five_kingdoms_map.jpg",
  ferry_disaster: "assets/kingdom/ferry_disaster.jpg",
  builder_mother: "assets/kingdom/builder_mother.jpg",
  two_tables: "assets/kingdom/two_tables_rollover.jpg",
  rich_vs_poor: "assets/kingdom/rich_vs_poor_ports.jpg",
  wheat_seal: "assets/kingdom/wheat_stalks_seal.jpg",
};

const EXHIBIT_META: Record<
  KingdomExhibitId,
  { tag: string; title: string; subtitle: string; clue: string; accent: string }
> = {
  five_kingdoms: {
    tag: "ROYAL DEBT ARCHIVE",
    title: "FIVE KINGDOMS IN DEBT",
    subtitle: "The Richest Owed More Than 4 Combined",
    clue: "WHO ON EARTH LENT THEM ALL THAT GOLD?",
    accent: "#9c2d25",
  },
  ferry_disaster: {
    tag: "RIVER CROSSING RECORD",
    title: "BEFORE THE STONE BRIDGE",
    subtitle: "The Old Wooden Ferry & Harvest Rapids",
    clue: "ONE SLIP TOOK AN ENTIRE HARVEST",
    accent: "#2d6066",
  },
  builder_mother: {
    tag: "MASTER MASON GUILD",
    title: "THE BRIDGE BUILDER'S MOTHER",
    subtitle: "Paid For 3 Feet — 100-Coin Royal Bond",
    clue: "SHE STILL KEPT HER IRON HAMMER",
    accent: "#7a4e26",
  },
  two_tables: {
    tag: "TREASURY COURTYARD LEDGER",
    title: "ROLLING OVER THE DEBT",
    subtitle: "Table 1 Gold -> Pays Table 2 Old Bonds",
    clue: "WHY TAXES KEEP GOING AFTER 12 HARVESTS",
    accent: "#485e74",
  },
  rich_vs_poor: {
    tag: "ROYAL FAIR TRUST STUDY",
    title: "WHY LENDERS CHOSE ONE KING",
    subtitle: "Busy Harbors vs. Missed Payments",
    clue: "CREDIT LIVES ON PAID PROMISES",
    accent: "#7c5a24",
  },
  wheat_seal: {
    tag: "SECRET MAJOR BONDHOLDER",
    title: "50 BRIDGE BONDS SOLD",
    subtitle: "Three Stalks of Wheat Tied With String",
    clue: "WHOSE COINS ARE ACTUALLY INSIDE?",
    accent: "#8f651d",
  },
};

const IMAGE_CACHE = new Map<KingdomExhibitId, HTMLImageElement>();
const TEX_LISTENERS: Array<() => void> = [];
let preloadPromise: Promise<void> | null = null;

export function preloadKingdomExhibits(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  preloadPromise = Promise.all(
    (Object.keys(EXHIBIT_FILES) as KingdomExhibitId[]).map(
      (k) =>
        new Promise<void>((resolve) => {
          if (IMAGE_CACHE.has(k)) {
            resolve();
            return;
          }
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            const done = () => {
              IMAGE_CACHE.set(k, img);
              for (const cb of TEX_LISTENERS) cb();
              resolve();
            };
            if (typeof img.decode === "function") img.decode().then(done, done);
            else done();
          };
          img.onerror = () => resolve();
          img.src = staticFile(EXHIBIT_FILES[k]);
        }),
    ),
  ).then(() => undefined);
  return preloadPromise;
}

export const KingdomAssetGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(() => IMAGE_CACHE.size >= Object.keys(EXHIBIT_FILES).length);
  const [handle] = useState(() => (ready ? null : delayRender("Preload kingdom wall exhibits")));

  useEffect(() => {
    if (ready) return;
    let alive = true;
    preloadKingdomExhibits().then(() => {
      if (!alive) return;
      setReady(true);
      if (handle !== null) continueRender(handle);
    });
    return () => {
      alive = false;
    };
  }, [ready, handle]);

  if (!ready) return null;
  return <>{children}</>;
};

function drawArtworkCover(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  borderHex = "#724e2f",
): void {
  g.save();
  const r = 14;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.clip();

  if (img && img.naturalWidth > 0) {
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    const scale = Math.max(w / iw, h / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = x + (w - dw) * 0.5;
    const dy = y + (h - dh) * 0.25;
    g.drawImage(img, dx, dy, dw, dh);
    // Warm museum varnish glaze + subtle contrast deepen keeping highlights well below 0.84 Bloom
    g.fillStyle = "rgba(180, 130, 75, 0.14)";
    g.fillRect(x, y, w, h);
    const vig = g.createRadialGradient(
      x + w * 0.5,
      y + h * 0.45,
      Math.min(w, h) * 0.30,
      x + w * 0.5,
      y + h * 0.5,
      Math.max(w, h) * 0.72,
    );
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(38, 24, 16, 0.32)");
    g.fillStyle = vig;
    g.fillRect(x, y, w, h);
  } else {
    g.fillStyle = "#c9b899";
    g.fillRect(x, y, w, h);
  }
  g.restore();

  g.strokeStyle = borderHex;
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.stroke();
}

export function createKingdomExhibitTexture(kind: KingdomExhibitId): THREE.CanvasTexture {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 1280;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const paint = () => {
    const g = cv.getContext("2d")!;
    const W = cv.width;
    const H = cv.height;
    const meta = EXHIBIT_META[kind];

    // Warm antique mat calibrated safely under 0.84 Bloom threshold
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#dac8a5");
    bg.addColorStop(0.55, "#cfba92");
    bg.addColorStop(1, "#c3aa7f");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Outer gilt and wood mat trim
    g.strokeStyle = "#7e5936";
    g.lineWidth = 10;
    g.strokeRect(24, 24, W - 48, H - 48);
    g.strokeStyle = "#b8904e";
    g.lineWidth = 3;
    g.strokeRect(42, 42, W - 84, H - 84);

    // Top archival ribbon banner
    g.fillStyle = "#31241e";
    g.fillRect(66, 62, W - 132, 68);
    g.fillStyle = "#f0c96f";
    g.font = "bold 28px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(meta.tag, W / 2, 96);

    // Hero realistic painting / illustration centered cleanly
    drawArtworkCover(g, IMAGE_CACHE.get(kind), 92, 152, W - 184, 830);

    // Lower gallery title & curiosity clue plaque
    g.fillStyle = "#2b1f19";
    g.font = "bold 46px Georgia, serif";
    g.fillText(meta.title, W / 2, 1044);

    g.fillStyle = "#5c4330";
    g.font = "600 28px Arial, sans-serif";
    g.fillText(meta.subtitle, W / 2, 1098);

    // Curiosity question bar
    g.fillStyle = meta.accent;
    g.fillRect(92, 1142, W - 184, 72);
    g.fillStyle = "#faecd0";
    g.font = "bold 26px Arial, sans-serif";
    g.fillText(meta.clue, W / 2, 1178);

    tex.needsUpdate = true;
  };

  paint();
  TEX_LISTENERS.push(paint);
  return tex;
}

export function addKingdomWallExhibit(
  parent: THREE.Object3D,
  kind: KingdomExhibitId,
  x: number,
  y: number,
  z: number,
  width = 2.05,
  height = 2.56,
  ry = 0,
  tiltDeg = 0,
): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  g.rotation.z = THREE.MathUtils.degToRad(tiltDeg);

  const woodFrame = pbrLacquer("#4a2d1b", { roughness: 0.44, clearcoat: 0.35 });
  const brass = pbrBrass("#c89b44", 0.30);

  // Outer carved oak molding
  pbrBox(g, width + 0.18, height + 0.18, 0.08, woodFrame, 0, 0, 0, { radius: 0.018 });
  // Inner brushed brass bezel
  pbrBox(g, width + 0.05, height + 0.05, 0.09, brass, 0, 0, 0.006, { cast: false, radius: 0.01 });

  // Matte canvas exhibit plane cleanly proud of brass bezel (no z-fighting!)
  const tex = createKingdomExhibitTexture(kind);
  const faceMat = pbrStd("#efe5d0", {
    map: tex,
    roughness: 0.96,
    metalness: 0.0,
    envMapIntensity: 0.08,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), faceMat);
  face.position.set(0, 0, 0.055);
  face.receiveShadow = true;
  g.add(face);

  // Brass picture light hood above frame
  pbrBox(g, width * 0.56, 0.06, 0.12, brass, 0, height * 0.5 + 0.14, 0.08, { cast: false, radius: 0.015 });

  parent.add(g);
  return g;
}
