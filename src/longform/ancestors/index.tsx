import React from "react";
import { AncestorsPart } from "./shared/AncestorsComp";
import { PART_01_SPEC, PART_01_FRAMES } from "./parts/part_01";
import { PART_02_SPEC, PART_02_FRAMES } from "./parts/part_02";
import { PART_03_SPEC, PART_03_FRAMES } from "./parts/part_03";
import { PART_04_SPEC, PART_04_FRAMES } from "./parts/part_04";
import { PART_05_SPEC, PART_05_FRAMES } from "./parts/part_05";
import { PART_06_SPEC, PART_06_FRAMES } from "./parts/part_06";

export {
  PART_01_FRAMES, PART_02_FRAMES, PART_03_FRAMES,
  PART_04_FRAMES, PART_05_FRAMES, PART_06_FRAMES,
};

export const AncestorsPart1: React.FC = () => <AncestorsPart spec={PART_01_SPEC} />;
export const AncestorsPart2: React.FC = () => <AncestorsPart spec={PART_02_SPEC} />;
export const AncestorsPart3: React.FC = () => <AncestorsPart spec={PART_03_SPEC} />;
export const AncestorsPart4: React.FC = () => <AncestorsPart spec={PART_04_SPEC} />;
export const AncestorsPart5: React.FC = () => <AncestorsPart spec={PART_05_SPEC} />;
export const AncestorsPart6: React.FC = () => <AncestorsPart spec={PART_06_SPEC} />;
