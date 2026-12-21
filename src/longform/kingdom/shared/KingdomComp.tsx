/**
 * Soft-PBR Long-Form Compositor Wrapper for `kingdom` (`src/longform/kingdom/shared/KingdomComp.tsx`).
 * Enforces `KingdomAssetGate` (preloading all 6 museum curiosity exhibits before frame 0),
 * `cInf = 0` razor-sharp 2D characters at all depths, and all 4 enclosed Soft-PBR worlds.
 */
import React from "react";
import { LF_FPS, LF_HEIGHT, LF_WIDTH, PbrLongformPart, type WorldBuilderMap } from "../../pbr_base/PbrLongformComp";
import type { PartSpec } from "../../pbr_base/types";
import { buildBridgeWorld } from "../worlds/w1_bridge";
import { buildWorkshopWorld } from "../worlds/w2_workshop";
import { buildTreasuryWorld } from "../worlds/w3_treasury";
import { buildSquareFarmWorld } from "../worlds/w4_square_farm";
import { KingdomAssetGate } from "./exhibits";

const WORLD_BUILDERS: WorldBuilderMap = {
  w1_bridge: buildBridgeWorld,
  w2_workshop: buildWorkshopWorld,
  w3_treasury: buildTreasuryWorld,
  w4_square_farm: buildSquareFarmWorld,
};

export const KingdomPart: React.FC<{ spec: PartSpec }> = ({ spec }) => {
  const guardedSpec: PartSpec = {
    ...spec,
    toneMapping: "aces",
    grain: 0.0,
    // Keep all 2D MindDoodlers characters tack-sharp regardless of camera focus depth
    dofAt: (f) => ({ ...spec.dofAt(f), cInf: 0 }),
  };
  return (
    <KingdomAssetGate>
      <PbrLongformPart spec={guardedSpec} worldBuilders={WORLD_BUILDERS} />
    </KingdomAssetGate>
  );
};

export { LF_FPS, LF_HEIGHT, LF_WIDTH };
