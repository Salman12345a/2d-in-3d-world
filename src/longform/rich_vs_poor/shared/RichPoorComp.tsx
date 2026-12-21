/**
 * Soft-PBR Long-Form Compositor Wrapper for `rich_vs_poor` (`src/longform/rich_vs_poor/shared/RichPoorComp.tsx`).
 * Uses `PbrLongformPart` (zero world InkPass, PMREM RoomEnvironment reflections, 2048x2048 PCFSoftShadowMap,
 * Bloom, LensBlur, WhipBlur, GradeEffect, and curved-normal shadow-receiving 2D `toon.ts` characters).
 */
import React from "react";
import { PbrLongformPart, LF_FPS, LF_WIDTH, LF_HEIGHT } from "../../pbr_base/PbrLongformComp";
import { rolesToActors } from "./cast_presets";
import type { PartSpec, WorldHandle, WorldId } from "./types";
import type { PartSpec as PbrPartSpec } from "../../pbr_base/types";
import { buildW1Cemetery } from "../worlds/w1_cemetery";
import { buildW2Camp } from "../worlds/w2_camp";
import { buildW3River } from "../worlds/w3_river";
import { buildW4Farms } from "../worlds/w4_farms";
import { buildW5Citadel } from "../worlds/w5_citadel";
import { buildW6Modern } from "../worlds/w6_modern";

const WORLD_BUILDERS: Record<WorldId, () => WorldHandle> = {
  w1_cemetery: buildW1Cemetery,
  w2_camp: buildW2Camp,
  w3_river: buildW3River,
  w4_farms: buildW4Farms,
  w5_citadel: buildW5Citadel,
  w6_modern: buildW6Modern,
};

export const RichPoorPart: React.FC<{ spec: PartSpec }> = ({ spec }) => {
  const adaptedSpec: PbrPartSpec = {
    id: spec.id,
    totalFrames: spec.totalFrames,
    initialWorld: spec.initialWorld,
    whips: spec.whips,
    camAt: spec.camAt,
    // Keep characters tack-sharp at every depth across foreground/midground/background.
    dofAt: (f) => ({ ...spec.dofAt(f), cInf: 0 }),
    moodAt: spec.moodAt,
    fxAt: spec.fxAt,
    keyOverrideAt: spec.keyOverrideAt,
    actorsAt: (f) => [
      ...spec.actorsAt(f),
      ...(spec.roleActorsAt ? rolesToActors(spec.roleActorsAt(f)) : []),
    ],
  };
  return <PbrLongformPart spec={adaptedSpec} worldBuilders={WORLD_BUILDERS} />;
};

export { LF_FPS, LF_WIDTH, LF_HEIGHT };
