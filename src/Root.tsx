import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/tacoma/Bridge";
import { OtisShort, OTIS_FRAMES } from "./videos/otis/Otis";
import { FreezeShort, FREEZE_FRAMES } from "./videos/freeze/Freeze";
import { FisherShort, FISHER_FRAMES } from "./videos/fisher/Fisher";
import { GreedyShort, GREEDY_FRAMES } from "./videos/greedy3d/Greedy";
import { PipelineShort, PIPELINE_FRAMES } from "./videos/pipeline/Pipeline";
import { CleverShort, CLEVER_FRAMES } from "./videos/clever/Clever";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="TacomaShort"
      component={BridgeShort}
      durationInFrames={BRIDGE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="OtisShort"
      component={OtisShort}
      durationInFrames={OTIS_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="FreezeShort"
      component={FreezeShort}
      durationInFrames={FREEZE_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="FisherShort"
      component={FisherShort}
      durationInFrames={FISHER_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="Greedy3DShort"
      component={GreedyShort}
      durationInFrames={GREEDY_FRAMES}
      fps={30}
      width={1440}
      height={2560}
    />
    <Composition
      id="PipelineShort"
      component={PipelineShort}
      durationInFrames={PIPELINE_FRAMES}
      fps={30}
      width={1440}
      height={2560}
    />
    <Composition
      id="CleverShort"
      component={CleverShort}
      durationInFrames={CLEVER_FRAMES}
      fps={30}
      width={1440}
      height={2560}
    />
  </>
);
