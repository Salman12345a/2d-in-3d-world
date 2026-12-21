/**
 * Registry exports for `kingdom` Long-Form Parts (`1920x1080 @ 30fps`, `9,753` frames / `05:25.1`).
 */
import React from "react";
import { KingdomPart } from "./shared/KingdomComp";
import { PART_01_FRAMES, PART_01_SPEC } from "./parts/part_01";
import { PART_02_FRAMES, PART_02_SPEC } from "./parts/part_02";
import { PART_03_FRAMES, PART_03_SPEC } from "./parts/part_03";
import { PART_04_FRAMES, PART_04_SPEC } from "./parts/part_04";
import { PART_05_FRAMES, PART_05_SPEC } from "./parts/part_05";

export {
  PART_01_FRAMES,
  PART_02_FRAMES,
  PART_03_FRAMES,
  PART_04_FRAMES,
  PART_05_FRAMES,
};

export const KingdomPart1: React.FC = () => <KingdomPart spec={PART_01_SPEC} />;
export const KingdomPart2: React.FC = () => <KingdomPart spec={PART_02_SPEC} />;
export const KingdomPart3: React.FC = () => <KingdomPart spec={PART_03_SPEC} />;
export const KingdomPart4: React.FC = () => <KingdomPart spec={PART_04_SPEC} />;
export const KingdomPart5: React.FC = () => <KingdomPart spec={PART_05_SPEC} />;
