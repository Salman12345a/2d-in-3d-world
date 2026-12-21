/**
 * Single-Bundle Long-Form Stills & Full Part Renderer (`longform/scripts/render_longform.mjs`).
 * Bundles `src/index.ts` ONCE on D:\remotion-tmp, then renders either:
 *   1) Cross-part stills: `node longform/scripts/render_longform.mjs stills <outDir> "AncestorsPart1:30,295;AncestorsPart2:45,1245"`
 *   2) Full 1920x1080 parts: `node longform/scripts/render_longform.mjs parts <proj> 1,2,3,4,5,6 [--comp-prefix AncestorsPart]`
 */
import fs from "node:fs";
import path from "node:path";

const tmpDir = process.env.REMOTION_TMP || "D:/remotion-tmp";
fs.mkdirSync(tmpDir, { recursive: true });
process.env.TEMP = process.env.TMP = tmpDir;

import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const [mode, arg2, arg3, ...rest] = process.argv.slice(2);
const flagVal = (flag, fallback) => {
  const i = rest.indexOf(flag);
  return i >= 0 && rest[i + 1] ? rest[i + 1] : fallback;
};
const arg4 = flagVal("--comp-prefix", rest[0] && !rest[0].startsWith("--") ? rest[0] : undefined);
const renderConc = Number(flagVal("--concurrency", "2")) || 2;
if (!mode) {
  console.error("Usage: node longform/scripts/render_longform.mjs <stills|parts> ...");
  process.exit(1);
}

const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chromiumOptions = { gl: "angle" };

console.log("[render_longform] Bundling src/index.ts once (TEMP=" + tmpDir + ")...");
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});

const browser = await openBrowser("chrome", { browserExecutable, chromiumOptions });
try {
if (mode === "stills") {
  const outDir = path.resolve(arg2);
  fs.mkdirSync(outDir, { recursive: true });
  const specs = (arg3 || "").split(";").filter(Boolean);
  for (const item of specs) {
    const [compId, frameCsv] = item.split(":");
    const comp = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser });
    for (const fStr of (frameCsv || "0").split(",")) {
      const f = Number(fStr);
      const outPath = path.join(outDir, `${compId}_f${String(f).padStart(4, "0")}.jpg`);
      const t0 = Date.now();
      await renderStill({
        composition: comp,
        serveUrl,
        frame: f,
        output: outPath,
        imageFormat: "jpeg",
        jpegQuality: 88,
        scale: 0.5,
        puppeteerInstance: browser,
        timeoutInMilliseconds: 180000,
      });
      console.log(`  still ${compId} f=${f} -> ${path.basename(outPath)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
  }
} else if (mode === "parts") {
  const proj = arg2;
  const partNums = (arg3 || "1,2,3,4,5,6").split(",").map(Number);
  const compPrefix = arg4 || "AncestorsPart";
  const outPartsDir = path.resolve("out_longform", proj, "parts");
  fs.mkdirSync(outPartsDir, { recursive: true });

  for (const pNum of partNums) {
    const compId = `${compPrefix}${pNum}`;
    const outMp4 = path.join(outPartsDir, `part_${String(pNum).padStart(2, "0")}_raw.mp4`);
    const comp = await selectComposition({ serveUrl, id: compId, puppeteerInstance: browser });
    const t0 = Date.now();
    let lastPct = -1;
    await renderMedia({
      composition: comp,
      serveUrl,
      codec: "h264",
      crf: 16,
      pixelFormat: "yuv420p",
      outputLocation: outMp4,
      concurrency: renderConc,
      puppeteerInstance: browser,
      timeoutInMilliseconds: 180000,
      onProgress: ({ progress }) => {
        const pct = Math.floor(progress * 20) * 5;
        if (pct > lastPct) {
          lastPct = pct;
          console.log(`  [${compId}] ${pct}% (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
        }
      },
    });
    console.log(`  DONE ${compId} -> ${path.basename(outMp4)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  }
}
} finally {
  await browser.close({ silent: true });
}
