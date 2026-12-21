/**
 * Story Cast & 3-Beat Reaction Utilities (`src/longform/sleep_tv/shared/cast.ts`).
 * Uses MindDoodlers 2D `toon.ts` archetypes inside `PbrCastManager` with strictly intentional motion.
 */
import type { Outfit } from "../../pbr_base/toon";
import { clamp01, smooth01 } from "../../pbr_base/types";

export const HERO_HOME: Outfit = {
  jacket: "#3d6a78",   // soft teal-slate evening henley
  sleeves: "#4a7c8b",
  pants: "#3a4052",
  boots: "#48362e",
  hat: "hair",
  hair: "#5a3924",
  skin: "#fcf6ee",
  build: "adult",
};

export const HERO_DAY: Outfit = {
  jacket: "#486b99",   // crisp work shirt / blazer
  sleeves: "#dce4f0",
  tie: "#943a42",
  belt: "#463026",
  beltBuckle: "#d8b454",
  pants: "#32394a",
  boots: "#3e2e28",
  hat: "hair",
  hair: "#5a3924",
  skin: "#fcf6ee",
  build: "adult",
};

export const SITCOM_HOST: Outfit = {
  jacket: "#d9922c",   // warm nostalgic sitcom mustard sweater
  sleeves: "#e8a846",
  pants: "#3f4c62",
  boots: "#463228",
  hat: "hair",
  hair: "#7a4d2c",
  moustache: "#643e24",
  skin: "#fcf6ee",
  build: "stout",
};

export const SITCOM_FRIEND: Outfit = {
  jacket: "#c95868",   // coral-berry sitcom cardigan
  dress: "#b44858",
  scarf: "#f2d688",
  pants: "#3c4356",
  boots: "#44302a",
  hat: "bun",
  hair: "#613822",
  skin: "#fcf6ee",
  build: "adult",
};

export const LAB_RESEARCHER: Outfit = {
  jacket: "#e8eaef",   // bright academic lab jacket
  sleeves: "#f3f5f8",
  tie: "#386894",
  pants: "#384252",
  boots: "#3e302a",
  hat: "bun",
  hair: "#7c5434",
  glasses: true,
  skin: "#fcf6ee",
  build: "adult",
};

export const LAB_VOLUNTEER: Outfit = {
  jacket: "#6b889c",
  sleeves: "#88a2b4",
  pants: "#3c4454",
  boots: "#483830",
  hat: "hair",
  hair: "#4e3426",
  skin: "#fae8d4",
  build: "adult",
};

export const COWORKER_A: Outfit = {
  jacket: "#7b6c94",
  sleeves: "#e6dfee",
  pants: "#3c4252",
  boots: "#403028",
  hat: "hair",
  hair: "#462f22",
  glasses: true,
  skin: "#fcf6ee",
  build: "adult",
};

export const COWORKER_B: Outfit = {
  jacket: "#5b8672",
  sleeves: "#dfece5",
  pants: "#404758",
  boots: "#42322a",
  hat: "bun",
  hair: "#9e5c34",
  skin: "#fcf6ee",
  build: "adult",
};

export const THRILLER_FIGURE: Outfit = {
  jacket: "#2c3448",   // dark noir trench silhouette (L* >= 22)
  sleeves: "#343d54",
  scarf: "#6e2e3a",
  pants: "#282e3e",
  boots: "#2d2830",
  hat: "fedora",
  ribbon: "#8f3242",
  hair: "#3c2a24",
  skin: "#e8d2be",
  build: "adult",
};

/** Smooth 3-beat reaction pulse: 0 -> 1 over `riseF`, holds `holdF`, settles `releaseF`. */
export function beatPulse(f: number, startF: number, riseF: number, holdF: number, releaseF: number): number {
  if (f < startF) return 0;
  const e = f - startF;
  if (e < riseF) return smooth01(e / Math.max(1, riseF));
  if (e < riseF + holdF) return 1;
  const r = e - riseF - holdF;
  if (r < releaseF) return 1 - smooth01(r / Math.max(1, releaseF));
  return 0;
}

/** Smooth anticipation dip (-0.35 -> +1.0 -> 0) for startles, jolts, and emphasis reactions. */
export function recoilEnvelope(f: number, triggerF: number, dur = 34): number {
  const u = clamp01((f - triggerF) / Math.max(1, dur));
  if (u <= 0 || u >= 1) return 0;
  if (u < 0.22) return -0.35 * smooth01(u / 0.22);
  if (u < 0.55) return -0.35 + 1.35 * smooth01((u - 0.22) / 0.33);
  return 1.0 - smooth01((u - 0.55) / 0.45);
}
