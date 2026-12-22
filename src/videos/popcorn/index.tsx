import React from "react";
import { Composition, registerRoot } from "remotion";
import { PopcornShort, POPCORN_FRAMES } from "./Popcorn";
const Root=()=> <Composition id="PopcornShort" component={PopcornShort}
  durationInFrames={POPCORN_FRAMES} fps={30} width={1440} height={2560}/>;
registerRoot(Root);
