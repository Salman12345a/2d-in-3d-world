/**
 * "Gold Vs Shovels" — Upgraded PBR 9:16 2K Short Composition (`src/videos/gold_shovels/GoldShovels.tsx`).
 */
import React from "react";
import { PbrShortComp } from "../../shorts_pbr";
import { GOLD_SHOVELS_SPEC, TOTAL } from "./story";
import { GOLD_WORLDS } from "./worlds";

export const GOLD_SHOVELS_FRAMES = TOTAL;

export const GoldShovelsShort: React.FC = () => (
  <PbrShortComp spec={GOLD_SHOVELS_SPEC} worldBuilders={GOLD_WORLDS} />
);
