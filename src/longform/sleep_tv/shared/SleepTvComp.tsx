/**
 * Soft-PBR Long-Form Compositor Wrapper for `sleep_tv` (`src/longform/sleep_tv/shared/SleepTvComp.tsx`).
 * Enforces `SleepTvAssetGate` (preloading real scientist portraits before frame 0),
 * `cInf = 0` razor-sharp 2D characters at all depths, and all 4 enclosed Soft-PBR worlds.
 */
import React from "react";
import { LF_FPS, LF_HEIGHT, LF_WIDTH, PbrLongformPart, type WorldBuilderMap } from "../../pbr_base/PbrLongformComp";
import type { PartSpec } from "../../pbr_base/types";
import { buildBedroomWorld } from "../worlds/w1_bedroom";
import { buildDayCityWorld } from "../worlds/w2_daycity";
import { buildLabWorld } from "../worlds/w3_lab";
import { buildTvStageWorld } from "../worlds/w4_tvstage";
import { SleepTvAssetGate } from "./exhibits";

const WORLD_BUILDERS: WorldBuilderMap = {
  w1_bedroom: buildBedroomWorld,
  w2_daycity: buildDayCityWorld,
  w3_lab: buildLabWorld,
  w4_tvstage: buildTvStageWorld,
};

export const SleepTvPart: React.FC<{ spec: PartSpec }> = ({ spec }) => {
  const guardedSpec: PartSpec = {
    ...spec,
    toneMapping: "aces",
    grain: 0.014,
    // Keep all 2D MindDoodlers characters tack-sharp regardless of camera focus depth
    dofAt: (f) => ({ ...spec.dofAt(f), cInf: 0 }),
  };
  return (
    <SleepTvAssetGate>
      <PbrLongformPart spec={guardedSpec} worldBuilders={WORLD_BUILDERS} />
    </SleepTvAssetGate>
  );
};

export { LF_FPS, LF_HEIGHT, LF_WIDTH };
