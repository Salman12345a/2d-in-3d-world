// Usage: node scripts/blocky/stills.mjs <compId> <outPrefix> <frame,frame,...> [scale] [--world-only]
import fs from "node:fs";
import path from "node:path";

if (process.env.REMOTION_TMP) {
  fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true });
  process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP;
}

import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";

const rawArgs = process.argv.slice(2);
const worldOnly = rawArgs.includes("--world-only");
const posArgs = rawArgs.filter((a) => !a.startsWith("--"));
const [compId = "BlockyUnderwaterDemo", prefix = "out/blocky_demo/s_", frames = "10,45,85,125,165", scale = "0.5"] = posArgs;

fs.mkdirSync(path.dirname(prefix), { recursive: true });

const browserExecutable = "C:/Program Files/Google/Chrome/Application/chrome.exe";
const chromiumOptions = { gl: "angle" };
const inputProps = worldOnly ? { worldOnly: true } : {};
const serveUrl = await bundle({
  entryPoint: path.resolve("src/index.ts"),
  publicDir: path.resolve("public"),
});
const composition = await selectComposition({
  serveUrl,
  id: compId,
  inputProps,
  browserExecutable,
  chromiumOptions,
});

for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    inputProps,
    output: `${prefix}${f}.jpg`,
    imageFormat: "jpeg",
    jpegQuality: 90,
    scale: Number(scale),
    browserExecutable,
    chromiumOptions,
    timeoutInMilliseconds: 180000,
  });
  console.log(`still f=${f} -> ${prefix}${f}.jpg (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
}
