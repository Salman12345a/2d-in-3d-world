import React from "react";
import { BlockyStoryComposition } from "../../index";
import { UNDERWATER_DEMO_SPEC } from "./demoData";

export const BLOCKY_DEMO_FRAMES = UNDERWATER_DEMO_SPEC.totalFrames;

export const BlockyUnderwaterDemo: React.FC = () => (
  <BlockyStoryComposition spec={UNDERWATER_DEMO_SPEC} />
);
