import { MiloShort, MILO_FRAMES } from "./videos/milo/Milo";
import { PopcornShort, POPCORN_FRAMES } from "./videos/popcorn/Popcorn";
import React from "react";
import { Composition, Folder } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/tacoma/Bridge";
import { OtisShort, OTIS_FRAMES } from "./videos/otis/Otis";
import { FreezeShort, FREEZE_FRAMES } from "./videos/freeze/Freeze";
import { FisherShort, FISHER_FRAMES } from "./videos/fisher/Fisher";
import { GreedyShort, GREEDY_FRAMES } from "./videos/greedy3d/Greedy";
import { PipelineShort, PIPELINE_FRAMES } from "./videos/pipeline/Pipeline";
import { CleverShort, CLEVER_FRAMES } from "./videos/clever/Clever";
import { GoldShovelsShort, GOLD_SHOVELS_FRAMES } from "./videos/gold_shovels/GoldShovels";
import { CompetitorsShort, COMPETITORS_FRAMES } from "./videos/competitors/Competitors";
import {
  AncestorsPart1, PART_01_FRAMES,
  AncestorsPart2, PART_02_FRAMES,
  AncestorsPart3, PART_03_FRAMES,
  AncestorsPart4, PART_04_FRAMES,
  AncestorsPart5, PART_05_FRAMES,
  AncestorsPart6, PART_06_FRAMES,
} from "./longform/ancestors";
import { RealisticTest } from "./longform/preview/RealisticTest";
import { LongPbrShowcase, ShortPbrShowcase } from "./longform/preview/ShowcasePreview";
import {
  RichPoorPart1, PART_01_FRAMES as RP_01_F,
  RichPoorPart2, PART_02_FRAMES as RP_02_F,
  RichPoorPart3, PART_03_FRAMES as RP_03_F,
  RichPoorPart4, PART_04_FRAMES as RP_04_F,
  RichPoorPart5, PART_05_FRAMES as RP_05_F,
  RichPoorPart6, PART_06_FRAMES as RP_06_F,
  RichPoorPart7, PART_07_FRAMES as RP_07_F,
  RichPoorPart8, PART_08_FRAMES as RP_08_F,
} from "./longform/rich_vs_poor";
import {
  SleepTvPart1, PART_01_FRAMES as ST_01_F,
  SleepTvPart2, PART_02_FRAMES as ST_02_F,
  SleepTvPart3, PART_03_FRAMES as ST_03_F,
  SleepTvPart4, PART_04_FRAMES as ST_04_F,
  SleepTvPart5, PART_05_FRAMES as ST_05_F,
  SleepTvPart6, PART_06_FRAMES as ST_06_F,
} from "./longform/sleep_tv";
import {
  KingdomPart1, PART_01_FRAMES as KG_01_F,
  KingdomPart2, PART_02_FRAMES as KG_02_F,
  KingdomPart3, PART_03_FRAMES as KG_03_F,
  KingdomPart4, PART_04_FRAMES as KG_04_F,
  KingdomPart5, PART_05_FRAMES as KG_05_F,
} from "./longform/kingdom";
import { BlockyUnderwaterDemo, BLOCKY_DEMO_FRAMES } from "./channels/blocky/stories/underwater_minute/UnderwaterDemo";
import { BlockyCastShowcase, BLOCKY_CAST_FRAMES } from "./channels/blocky/stories/cast_showcase/CastShowcase";
import { BlockyWrongsideBus, BLOCKY_WRONGSIDE_FRAMES } from "./channels/blocky/stories/wrongside_bus/WrongsideBus";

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
    <Composition
      id="GoldShovelsShort"
      component={GoldShovelsShort}
      durationInFrames={GOLD_SHOVELS_FRAMES}
      fps={30}
      width={1440}
      height={2560}
    />
    <Composition
      id="CompetitorsShort"
      component={CompetitorsShort}
      durationInFrames={COMPETITORS_FRAMES}
      fps={30}
      width={1440}
      height={2560}
    />
    <Folder name="LongForm">
      <Composition id="MiloShort" component={MiloShort}
        durationInFrames={MILO_FRAMES} fps={30} width={1080} height={1920} />
      <Composition id="PopcornShort" component={PopcornShort}
        durationInFrames={POPCORN_FRAMES} fps={30} width={1440} height={2560} />
      <Composition id="AncestorsPart1" component={AncestorsPart1} durationInFrames={PART_01_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="AncestorsPart2" component={AncestorsPart2} durationInFrames={PART_02_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="AncestorsPart3" component={AncestorsPart3} durationInFrames={PART_03_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="AncestorsPart4" component={AncestorsPart4} durationInFrames={PART_04_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="AncestorsPart5" component={AncestorsPart5} durationInFrames={PART_05_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="AncestorsPart6" component={AncestorsPart6} durationInFrames={PART_06_FRAMES} fps={30} width={1920} height={1080} />
      <Composition id="RealisticTest" component={RealisticTest} durationInFrames={1} fps={30} width={1920} height={1080} />
      <Composition id="LongPbrShowcase" component={LongPbrShowcase} durationInFrames={60} fps={30} width={1920} height={1080} />
      <Composition id="ShortPbrShowcase" component={ShortPbrShowcase} durationInFrames={60} fps={30} width={1080} height={1920} />
      <Composition id="RichPoorPart1" component={RichPoorPart1} durationInFrames={RP_01_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart2" component={RichPoorPart2} durationInFrames={RP_02_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart3" component={RichPoorPart3} durationInFrames={RP_03_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart4" component={RichPoorPart4} durationInFrames={RP_04_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart5" component={RichPoorPart5} durationInFrames={RP_05_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart6" component={RichPoorPart6} durationInFrames={RP_06_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart7" component={RichPoorPart7} durationInFrames={RP_07_F} fps={30} width={1920} height={1080} />
      <Composition id="RichPoorPart8" component={RichPoorPart8} durationInFrames={RP_08_F} fps={30} width={1920} height={1080} />
      <Composition id="SleepTvPart1" component={SleepTvPart1} durationInFrames={ST_01_F} fps={30} width={1920} height={1080} />
      <Composition id="SleepTvPart2" component={SleepTvPart2} durationInFrames={ST_02_F} fps={30} width={1920} height={1080} />
      <Composition id="SleepTvPart3" component={SleepTvPart3} durationInFrames={ST_03_F} fps={30} width={1920} height={1080} />
      <Composition id="SleepTvPart4" component={SleepTvPart4} durationInFrames={ST_04_F} fps={30} width={1920} height={1080} />
      <Composition id="SleepTvPart5" component={SleepTvPart5} durationInFrames={ST_05_F} fps={30} width={1920} height={1080} />
      <Composition id="SleepTvPart6" component={SleepTvPart6} durationInFrames={ST_06_F} fps={30} width={1920} height={1080} />
      <Composition id="KingdomPart1" component={KingdomPart1} durationInFrames={KG_01_F} fps={30} width={1920} height={1080} />
      <Composition id="KingdomPart2" component={KingdomPart2} durationInFrames={KG_02_F} fps={30} width={1920} height={1080} />
      <Composition id="KingdomPart3" component={KingdomPart3} durationInFrames={KG_03_F} fps={30} width={1920} height={1080} />
      <Composition id="KingdomPart4" component={KingdomPart4} durationInFrames={KG_04_F} fps={30} width={1920} height={1080} />
      <Composition id="KingdomPart5" component={KingdomPart5} durationInFrames={KG_05_F} fps={30} width={1920} height={1080} />
    </Folder>
    <Folder name="BlockyChannel">
      <Composition id="BlockyUnderwaterDemo" component={BlockyUnderwaterDemo} durationInFrames={BLOCKY_DEMO_FRAMES} fps={30} width={1080} height={1440} />
      <Composition id="BlockyCastShowcase" component={BlockyCastShowcase} durationInFrames={BLOCKY_CAST_FRAMES} fps={30} width={1080} height={1440} />
      <Composition id="BlockyWrongsideBus" component={BlockyWrongsideBus} durationInFrames={BLOCKY_WRONGSIDE_FRAMES} fps={30} width={1080} height={1920} />
    </Folder>
  </>
);
