import React from "react";
import { BlockyStoryComposition } from "../../index";
import { WRONGSIDE_FRAMES, WRONGSIDE_STORY_SPEC } from "./wrongsideStory";

export const BLOCKY_WRONGSIDE_FRAMES = WRONGSIDE_FRAMES;

export const BlockyWrongsideBus: React.FC = () => (
  <BlockyStoryComposition spec={WRONGSIDE_STORY_SPEC} />
);
