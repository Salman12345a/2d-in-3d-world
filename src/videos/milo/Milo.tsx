import React from "react";
import {PbrShortComp} from "../../shorts_pbr";
import {spec,TOTAL} from "./story";
import {all} from "./worlds";
const builders={all},primary=spec(),secondary=spec(true);
export const MILO_FRAMES=TOTAL;
export const MiloShort=()=> <PbrShortComp spec={primary} worldBuilders={builders}/>;
export const MiloAlternative=()=> <PbrShortComp spec={secondary} worldBuilders={builders}/>;
