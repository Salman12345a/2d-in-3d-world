/**
 * Registry exports for `sleep_tv` Long-Form Parts (`1920x1080 @ 30fps`, `11,727` frames total / `06:30.9`).
 */
import React from "react";
import { SleepTvPart } from "./shared/SleepTvComp";
import { PART_01_SPEC, PART_01_FRAMES } from "./parts/part_01";
import { PART_02_SPEC, PART_02_FRAMES } from "./parts/part_02";
import { PART_03_SPEC, PART_03_FRAMES } from "./parts/part_03";
import { PART_04_SPEC, PART_04_FRAMES } from "./parts/part_04";
import { PART_05_SPEC, PART_05_FRAMES } from "./parts/part_05";
import { PART_06_SPEC, PART_06_FRAMES } from "./parts/part_06";

export const SleepTvPart1: React.FC = () => <SleepTvPart spec={PART_01_SPEC} />;
export const SleepTvPart2: React.FC = () => <SleepTvPart spec={PART_02_SPEC} />;
export const SleepTvPart3: React.FC = () => <SleepTvPart spec={PART_03_SPEC} />;
export const SleepTvPart4: React.FC = () => <SleepTvPart spec={PART_04_SPEC} />;
export const SleepTvPart5: React.FC = () => <SleepTvPart spec={PART_05_SPEC} />;
export const SleepTvPart6: React.FC = () => <SleepTvPart spec={PART_06_SPEC} />;

export {
  PART_01_FRAMES,
  PART_02_FRAMES,
  PART_03_FRAMES,
  PART_04_FRAMES,
  PART_05_FRAMES,
  PART_06_FRAMES,
};
