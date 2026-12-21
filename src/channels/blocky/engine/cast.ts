/**
 * Reusable Core Channel Cast Library (`src/channels/blocky/engine/cast.ts`).
 * Derived from Blocky/Charachters/ reference sheets:
 *  - CHAR_ARI: Ari (Jo's friend & Mia's brother) — swept brown hair, golden tee, charcoal hoodie vest, tech glove/watch, chunky orange-black boots.
 *  - CHAR_JO:  Jo (Ari's friend) — classic yellow/blue/green Roblox Noob look with classic pill-eye smile.
 *  - CHAR_MIA: Mia (Ari's sister) — peach-tan pigtails with pink ribbons, bright pink swimsuit/top, happy expression.
 */
import type { BlockyOutfit } from "./types";

export const CHAR_ARI: BlockyOutfit = {
  skin: "#f6cdb0",
  shirt: "#f7b538",
  shirtPattern: "necklace_tee",
  sleeveRatio: 0.48,
  pants: "#2e3036",
  shoes: "#2b2d32",
  shoelaces: false,
  hairStyle: "ari_swept",
  hairColor: "#78411f",
  eyeStyle: "pill",
  browColor: "#4d2914",
  scale: 1.0,
  accessories: {
    hoodieVest: "#34363b",
    armBandL: "#1e2024",
    wristWatchL: "#1e2024",
    gloveR: "#222428",
    bootsStyle: "chunky_boots",
    bootAccent: "#e08e3c",
    pantsTrim: "#f5b335",
  },
};

export const CHAR_JO: BlockyOutfit = {
  skin: "#f2c118",
  shirt: "#1680ba",
  shirtPattern: "solid",
  sleeveRatio: 0.0,
  pants: "#249c38",
  shoes: "#1e8530",
  shoelaces: false,
  hairStyle: "none",
  eyeStyle: "pill",
  scale: 1.0,
  accessories: {
    bootsStyle: "block_feet",
  },
};

export const CHAR_MIA: BlockyOutfit = {
  skin: "#efc7ac",
  shirt: "#e65698",
  shirtPattern: "swimsuit",
  sleeveRatio: 0.0,
  pants: "#e65698",
  shoes: "barefoot",
  hairStyle: "pigtails",
  hairColor: "#d68d54",
  ribbonColor: "#f79ec2",
  eyeStyle: "cartoon",
  scale: 0.90,
  accessories: {
    bootsStyle: "barefoot",
  },
};

/** Optional casual everyday outfit for Mia (yellow heart tee + teal pants + sneakers). */
export const CHAR_MIA_CASUAL: BlockyOutfit = {
  skin: "#efc7ac",
  shirt: "#f5d78e",
  shirt2: "#70a8f0",
  shirtPattern: "heart",
  sleeveRatio: 0.42,
  pants: "#47c4c9",
  shoes: "#23252a",
  shoelaces: true,
  hairStyle: "pigtails",
  hairColor: "#d68d54",
  ribbonColor: "#f79ec2",
  eyeStyle: "cartoon",
  scale: 0.90,
};

export const CHANNEL_CAST = {
  ari: CHAR_ARI,
  jo: CHAR_JO,
  mia: CHAR_MIA,
  miaCasual: CHAR_MIA_CASUAL,
} as const;
