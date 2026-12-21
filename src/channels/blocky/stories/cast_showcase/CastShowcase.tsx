import React from "react";
import { BlockyStoryComposition } from "../../index";
import { CAST_SHOWCASE_SPEC } from "./castShowcaseData";

export const BLOCKY_CAST_FRAMES = CAST_SHOWCASE_SPEC.totalFrames;

export const BlockyCastShowcase: React.FC = () => (
  <BlockyStoryComposition spec={CAST_SHOWCASE_SPEC} />
);
