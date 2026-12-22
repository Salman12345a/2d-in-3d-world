/**
 * Unified Upgraded Shorts PBR Engine (`src/shorts_pbr/index.ts`).
 * Re-exports all long-form PBR improvements for 9:16 2K Shorts:
 *   - RoundedBoxGeometry (`pbrBox`)
 *   - RoomEnvironment PMREM HDRI (`scene.environment`)
 *   - MeshPhysicalMaterial presets (`pbrGlass`, `pbrFabric`, `pbrLacquer`, `pbrGold`)
 *   - Real PCFSoftShadowMap directional & SpotLight shadows + volumetric cones
 *   - ACESFilmicToneMapping + Bloom + LensBlur DOF + WhipBlur + GradeEffect + Vignette/Grain
 *   - Curved-normal 2D actors with intent-path locomotion & gaze hysteresis
 *   - Modeled hero props & organic clutter/imperfection builders
 */
import React from "react";
import { PbrLongformPart, type WorldBuilderMap } from "../longform/pbr_base/PbrLongformComp";
import type { PartSpec } from "../longform/pbr_base/types";

export const PbrShortComp: React.FC<{ spec: PartSpec; worldBuilders: WorldBuilderMap }> = ({ spec, worldBuilders }) =>
  React.createElement(PbrLongformPart, {
    spec: {
      ...spec,
      toneMapping: spec.toneMapping ?? "aces",
      grain: spec.grain ?? 0.014,
    },
    worldBuilders,
  });

export * from "../longform/pbr_base/pbr_kit";
export * from "../longform/pbr_base/pbr_lights";
export * from "../longform/pbr_base/pbr_actors";
export * from "../longform/pbr_base/types";
export * from "../longform/pbr_base/world_transition";
export * from "../longform/rich_vs_poor/shared/ref_props";
export {
  BROTHER,
  type Outfit,
  type BodyMode,
  type Prop,
  type Expr,
} from "../longform/pbr_base/toon";
export * from "../shared/surfaces";
export * from "./short_props";
export * from "../longform/pbr_base/performance";
export type { MouthK } from "../longform/pbr_base/toon";
