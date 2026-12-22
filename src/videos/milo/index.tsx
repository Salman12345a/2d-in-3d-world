import React from "react";
import {Composition,registerRoot} from "remotion";
import {MiloShort,MiloAlternative,MILO_FRAMES} from "./Milo";
const Root=()=> <>
 <Composition id="MiloShort" component={MiloShort} durationInFrames={MILO_FRAMES} fps={30} width={1080} height={1920}/>
 <Composition id="MiloAlt" component={MiloAlternative} durationInFrames={150} fps={30} width={1080} height={1920}/>
</>;
registerRoot(Root);
