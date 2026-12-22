import React from "react";
import { PbrShortComp } from "../../shorts_pbr";
import { spec, TOTAL } from "./story";
import { lobby } from "./worlds";

const builders = {lobby};
export const POPCORN_FRAMES=TOTAL;
export const PopcornShort=()=> <PbrShortComp spec={spec} worldBuilders={builders}/>;
