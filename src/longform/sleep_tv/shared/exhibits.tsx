/**
 * Styled Real-Researcher Exhibits (`src/longform/sleep_tv/shared/exhibits.ts`).
 * Preloads verified university headshots from `public/assets/sleep_tv/` via Remotion `delayRender`
 * and composites each portrait onto warm vintage-parchment / brass Soft-PBR research exhibits
 * with study callouts and real-time data visuals matching our storybook 3D aesthetic.
 */
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { continueRender, delayRender, staticFile } from "remotion";
import { pbrBrass, pbrBox, pbrStd } from "../../pbr_base/pbr_kit";

export type ResearcherId = "zoccola" | "harvey" | "surrogacy" | "northwestern";

const PORTRAIT_FILES = {
  zoccola: "assets/sleep_tv/zoccola.jpg",
  harvey: "assets/sleep_tv/harvey.jpg",
  derrick: "assets/sleep_tv/derrick.jpg",
  hugenberg: "assets/sleep_tv/hugenberg.jpg",
  zee_nu: "assets/sleep_tv/zee_nu.jpg",
} as const;

type PortraitKey = keyof typeof PORTRAIT_FILES;
const IMAGE_CACHE = new Map<PortraitKey, HTMLImageElement>();
const TEX_LISTENERS: Array<() => void> = [];

let preloadPromise: Promise<void> | null = null;

export function preloadResearcherPortraits(): Promise<void> {
  if (preloadPromise) return preloadPromise;
  preloadPromise = Promise.all(
    (Object.keys(PORTRAIT_FILES) as PortraitKey[]).map(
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
          img.src = staticFile(PORTRAIT_FILES[k]);
        }),
    ),
  ).then(() => undefined);
  return preloadPromise;
}

export const SleepTvAssetGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(() => IMAGE_CACHE.size >= Object.keys(PORTRAIT_FILES).length);
  const [handle] = useState(() => (ready ? null : delayRender("Preload sleep_tv researcher portraits")));

  useEffect(() => {
    if (ready) return;
    let alive = true;
    preloadResearcherPortraits().then(() => {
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

function drawPortraitCover(
  g: CanvasRenderingContext2D,
  img: HTMLImageElement | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  borderHex = "#785334",
): void {
  g.save();
  // Rounded matte frame crop
  const r = 18;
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
    const dy = y + (h - dh) * 0.22; // bias upward to preserve head/eyes
    g.drawImage(img, dx, dy, dw, dh);
    // Warm storybook parchment tint so real photo shadows harmonize with Soft-PBR world
    g.fillStyle = "rgba(255, 224, 178, 0.14)";
    g.fillRect(x, y, w, h);
    const vig = g.createRadialGradient(x + w * 0.5, y + h * 0.45, Math.min(w, h) * 0.28, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(42, 26, 18, 0.34)");
    g.fillStyle = vig;
    g.fillRect(x, y, w, h);
  } else {
    g.fillStyle = "#cfc3ab";
    g.fillRect(x, y, w, h);
  }
  g.restore();

  g.strokeStyle = borderHex;
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.stroke();
}

export function createExhibitTexture(kind: ResearcherId): THREE.CanvasTexture {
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

    // Warm editorial paper backing calibrated cleanly BELOW 0.84 Bloom threshold!
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#dfcfb0");
    bg.addColorStop(0.55, "#d6c29d");
    bg.addColorStop(1, "#cbb38a");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    // Double architectural border
    g.strokeStyle = "#8a623c";
    g.lineWidth = 10;
    g.strokeRect(24, 24, W - 48, H - 48);
    g.strokeStyle = "#c49b56";
    g.lineWidth = 3;
    g.strokeRect(40, 40, W - 80, H - 80);

    // Top banner pill
    g.fillStyle = "#352822";
    g.fillRect(68, 66, W - 136, 74);
    g.fillStyle = "#f4cb72";
    g.font = "bold 30px Georgia, serif";
    g.textAlign = "center";
    g.textBaseline = "middle";

    if (kind === "zoccola") {
      g.fillText("SLEEP & RUMINATION STUDY", W / 2, 103);
      drawPortraitCover(g, IMAGE_CACHE.get("zoccola"), 162, 174, 700, 560);

      g.fillStyle = "#2c201b";
      g.font = "bold 48px Georgia, serif";
      g.fillText("Dr. Peggy Zoccola", W / 2, 796);
      g.fillStyle = "#6e4e38";
      g.font = "600 28px Arial, sans-serif";
      g.fillText("Ohio University  •  Psychology Dept.", W / 2, 844);

      // Graphic chart bar comparison
      g.fillStyle = "rgba(74, 52, 36, 0.08)";
      g.fillRect(96, 892, W - 192, 286);
      g.textAlign = "left";
      g.fillStyle = "#3b2c24";
      g.font = "bold 28px Arial, sans-serif";
      g.fillText("TIME TO FALL ASLEEP AFTER STRESS:", 128, 942);
      // Calm bar
      g.fillStyle = "#4b8c84";
      g.fillRect(128, 982, 250, 54);
      g.fillStyle = "#2c201b";
      g.font = "bold 25px Arial, sans-serif";
      g.fillText("Let Go -> Fast Sleep", 398, 1010);
      // Rumination bar
      g.fillStyle = "#b84b3e";
      g.fillRect(128, 1068, 560, 54);
      g.fillStyle = "#ffffff";
      g.fillText("Ruminating -> Delayed Onset", 148, 1096);
    } else if (kind === "harvey") {
      g.fillText("INSOMNIA & IMAGERY EXPERIMENT", W / 2, 103);
      drawPortraitCover(g, IMAGE_CACHE.get("harvey"), 142, 174, 740, 540);

      g.fillStyle = "#2c201b";
      g.font = "bold 44px Georgia, serif";
      g.fillText("Dr. Allison Harvey & Suzanna Payne", W / 2, 774);
      g.fillStyle = "#6e4e38";
      g.font = "600 28px Arial, sans-serif";
      g.fillText("University of California, Berkeley", W / 2, 822);

      g.fillStyle = "rgba(74, 52, 36, 0.08)";
      g.fillRect(96, 874, W - 192, 304);
      g.textAlign = "center";
      g.fillStyle = "#2c5a66";
      g.font = "bold 34px Georgia, serif";
      g.fillText("Absorbing Mental Imagery", W / 2, 938);
      g.fillStyle = "#44342c";
      g.font = "28px Arial, sans-serif";
      g.fillText("Gives a tired brain a simple path to follow", W / 2, 998);
      g.fillText("without demanding effort -> faster drift off.", W / 2, 1044);
      g.fillStyle = "#b5523b";
      g.font = "bold 28px Arial, sans-serif";
      g.fillText("(Predictable Comedy > New Thriller Cliffhangers)", W / 2, 1118);
    } else if (kind === "surrogacy") {
      g.fillText("SOCIAL SURROGACY RESEARCH", W / 2, 103);
      drawPortraitCover(g, IMAGE_CACHE.get("derrick"), 92, 176, 398, 490);
      drawPortraitCover(g, IMAGE_CACHE.get("hugenberg"), 534, 176, 398, 490);

      g.fillStyle = "#2c201b";
      g.font = "bold 36px Georgia, serif";
      g.fillText("Dr. Jaye Derrick", 291, 718);
      g.fillText("Dr. Kurt Hugenberg", 733, 718);
      g.fillStyle = "#6e4e38";
      g.font = "600 26px Arial, sans-serif";
      g.fillText("& Dr. Shira Gabriel (Univ. at Buffalo)", W / 2, 782);

      g.fillStyle = "rgba(74, 52, 36, 0.08)";
      g.fillRect(96, 836, W - 192, 342);
      g.fillStyle = "#314f6e";
      g.font = "bold 34px Georgia, serif";
      g.fillText("Beloved TV Shows Buffer Loneliness", W / 2, 902);
      g.fillStyle = "#44342c";
      g.font = "28px Arial, sans-serif";
      g.fillText("Even writing about a favorite show restored", W / 2, 968);
      g.fillText("a temporary sense of belonging after rejection.", W / 2, 1016);
      g.fillStyle = "#527858";
      g.font = "bold 28px Arial, sans-serif";
      g.fillText("Familiar Voices = Bedtime Relaxation Cue", W / 2, 1102);
    } else {
      g.fillText("NORTHWESTERN SLEEP & LIGHT LAB", W / 2, 103);
      drawPortraitCover(g, IMAGE_CACHE.get("zee_nu"), 192, 174, 640, 540);

      g.fillStyle = "#2c201b";
      g.font = "bold 42px Georgia, serif";
      g.fillText("Northwestern University", W / 2, 772);
      g.fillStyle = "#6e4e38";
      g.font = "600 26px Arial, sans-serif";
      g.fillText("Feinberg Sleep & Circadian Medicine (Dr. Phyllis Zee)", W / 2, 820);

      g.fillStyle = "rgba(74, 52, 36, 0.08)";
      g.fillRect(96, 870, W - 192, 310);
      g.textAlign = "left";
      g.fillStyle = "#2b4254";
      g.font = "bold 28px Arial, sans-serif";
      g.fillText("MODERATE ROOM LIGHT DURING SLEEP:", 128, 922);
      g.fillStyle = "#c8523e";
      g.font = "bold 30px Arial, sans-serif";
      g.fillText("▲  Elevated Sleeping Heart Rate", 142, 990);
      g.fillText("▼  Reduced Morning Insulin Sensitivity", 142, 1052);
      g.fillStyle = "#4c3b2f";
      g.font = "25px Arial, sans-serif";
      g.fillText("Eyes closed != Body disconnected from light & sound", 142, 1126);
    }
    tex.needsUpdate = true;
  };

  paint();
  TEX_LISTENERS.push(paint);
  return tex;
}

/** Framed Soft-PBR 3D Exhibit Board (walnut frame, brass corner caps, backlit paper face). */
export function addResearchExhibit(
  parent: THREE.Object3D,
  kind: ResearcherId,
  pos: [number, number, number],
  opts: { yaw?: number; width?: number; height?: number; pedestal?: boolean } = {},
): THREE.Group {
  const w = opts.width ?? 1.72;
  const h = opts.height ?? 2.14;
  const g = new THREE.Group();
  g.position.set(...pos);
  if (opts.yaw) g.rotation.y = opts.yaw;

  const walnut = pbrStd("#4e3322", { roughness: 0.48, metalness: 0.08 });
  const brass = pbrBrass();
  const frameT = 0.08;
  // Backing & perimeter molding
  pbrBox(g, w + frameT * 2, h + frameT * 2, 0.07, walnut, 0, 0, -0.02);
  pbrBox(g, w + frameT * 2 + 0.02, frameT, 0.11, brass, 0, h / 2 + frameT / 2, 0.01);
  pbrBox(g, w + frameT * 2 + 0.02, frameT, 0.11, brass, 0, -h / 2 - frameT / 2, 0.01);
  pbrBox(g, frameT, h, 0.11, walnut, -w / 2 - frameT / 2, 0, 0.01);
  pbrBox(g, frameT, h, 0.11, walnut, w / 2 + frameT / 2, 0, 0.01);

  const tex = createExhibitTexture(kind);
  const faceMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.62,
    metalness: 0.02,
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w, h), faceMat);
  face.position.set(0, 0, 0.022);
  face.receiveShadow = true;
  g.add(face);

  if (opts.pedestal) {
    pbrBox(g, 0.14, Math.max(0.2, pos[1] - h / 2), 0.14, walnut, 0, -(h / 2 + (pos[1] - h / 2) / 2), -0.04);
  }

  parent.add(g);
  return g;
}
