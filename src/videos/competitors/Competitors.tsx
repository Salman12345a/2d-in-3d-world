/**
 * "Competitors" — Upgraded PBR 9:16 2K Short Composition (`src/videos/competitors/Competitors.tsx`).
 */
import React from "react";
import { PbrShortComp } from "../../shorts_pbr";
import { COMPETITORS_SPEC, TOTAL } from "./story";
import { COMPETITORS_WORLDS } from "./worlds";

export const COMPETITORS_FRAMES = TOTAL;

export const CompetitorsShort: React.FC = () => (
  <PbrShortComp spec={COMPETITORS_SPEC} worldBuilders={COMPETITORS_WORLDS} />
);
