import React from "react";
import { RichPoorPart } from "./shared/RichPoorComp";
import { PART_01_SPEC, PART_01_FRAMES } from "./parts/part_01";
import { PART_02_SPEC, PART_02_FRAMES } from "./parts/part_02";
import { PART_03_SPEC, PART_03_FRAMES } from "./parts/part_03";
import { PART_04_SPEC, PART_04_FRAMES } from "./parts/part_04";
import { PART_05_SPEC, PART_05_FRAMES } from "./parts/part_05";
import { PART_06_SPEC, PART_06_FRAMES } from "./parts/part_06";
import { PART_07_SPEC, PART_07_FRAMES } from "./parts/part_07";
import { PART_08_SPEC, PART_08_FRAMES } from "./parts/part_08";

export {
  PART_01_FRAMES, PART_02_FRAMES, PART_03_FRAMES, PART_04_FRAMES,
  PART_05_FRAMES, PART_06_FRAMES, PART_07_FRAMES, PART_08_FRAMES,
};

export const RichPoorPart1: React.FC = () => <RichPoorPart spec={PART_01_SPEC} />;
export const RichPoorPart2: React.FC = () => <RichPoorPart spec={PART_02_SPEC} />;
export const RichPoorPart3: React.FC = () => <RichPoorPart spec={PART_03_SPEC} />;
export const RichPoorPart4: React.FC = () => <RichPoorPart spec={PART_04_SPEC} />;
export const RichPoorPart5: React.FC = () => <RichPoorPart spec={PART_05_SPEC} />;
export const RichPoorPart6: React.FC = () => <RichPoorPart spec={PART_06_SPEC} />;
export const RichPoorPart7: React.FC = () => <RichPoorPart spec={PART_07_SPEC} />;
export const RichPoorPart8: React.FC = () => <RichPoorPart spec={PART_08_SPEC} />;
