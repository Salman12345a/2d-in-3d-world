/**
 * Story Cast & Expressive Acting Helpers for "Milo & the Five Kingdoms"
 * (`src/longform/kingdom/shared/cast.ts`).
 * Distinct silhouettes & colors across Milo, Bridge Keeper, Builder Daughter & Mother,
 * Clerks, King, Father, and Market Cart Drivers — zero .glb models.
 */
import type { Outfit } from "../../pbr_base/toon";
import { clamp01, smooth01 } from "../../pbr_base/types";

export const MILO_FARMER: Outfit = {
  jacket: "#178b8e",
  sleeves: "#efe3c9",
  overalls: "#8b5c34",
  belt: "#4d311f",
  beltBuckle: "#d6ad4e",
  pants: "#3a4558",
  boots: "#423026",
  hat: "hair",
  hair: "#734422",
  glasses: true,
  skin: "#fcfaf7",
  build: "adult",
};

export const BRIDGE_KEEPER: Outfit = {
  jacket: "#4f6278",
  sleeves: "#d6dce4",
  belt: "#362820",
  beltBuckle: "#d8b454",
  pants: "#2d3545",
  boots: "#3b2c25",
  hat: "cap",
  cap: "#2c3c4f",
  moustache: "#5c4636",
  skin: "#f8dfc2",
  build: "stout",
} as Outfit;

export const BUILDER_DAUGHTER: Outfit = {
  jacket: "#b45e3d",
  sleeves: "#f3e2c6",
  apron: "#7b5a3c",
  belt: "#482f1e",
  pants: "#3d4656",
  boots: "#463228",
  hat: "bun",
  hair: "#5a3822",
  skin: "#fcf6ee",
  build: "adult",
};

export const BUILDER_MOTHER: Outfit = {
  jacket: "#5d6f55",
  sleeves: "#e8d9bd",
  apron: "#63422b",
  belt: "#3e281a",
  pants: "#3e424e",
  boots: "#44322a",
  hat: "grandma_bun",
  hair: "#dbd6cf",
  skin: "#faeee0",
  build: "adult",
};

export const TREASURY_CLERK_A: Outfit = {
  jacket: "#3d557a",
  sleeves: "#dce4f0",
  tie: "#b48a36",
  pants: "#2f3748",
  boots: "#3c2e28",
  hat: "hair",
  hair: "#4d3525",
  glasses: true,
  skin: "#fcf6ee",
  build: "adult",
};

export const TREASURY_CLERK_B: Outfit = {
  jacket: "#6b4f78",
  sleeves: "#e5dce8",
  belt: "#463024",
  pants: "#33394a",
  boots: "#3e2e28",
  hat: "hair",
  hair: "#7a5838",
  skin: "#f8dfc2",
  build: "adult",
};

export const KING_ROYAL: Outfit = {
  jacket: "#a41e38",
  sleeves: "#c4354e",
  royalCape: "#a41e38",
  sash: "#ecc048",
  belt: "#4a2c24",
  beltBuckle: "#f2ca52",
  buttons: "#f2ca52",
  pants: "#2d3448",
  boots: "#382824",
  hat: "crown",
  hair: "#4a2a19",
  beard: "#5c3b28",
  skin: "#fcf6ee",
  build: "stout",
};

export const MILO_FATHER: Outfit = {
  jacket: "#8f6b48",
  sleeves: "#e8dac2",
  suspenders: "#5c3824",
  belt: "#462e20",
  pants: "#434c5e",
  boots: "#443228",
  hat: "straw_cap",
  ribbon: "#7b4331",
  beard: "#d9d4cd",
  moustache: "#d9d4cd",
  skin: "#faeee0",
  build: "adult",
};

export const DRIVER_A: Outfit = {
  jacket: "#c97b38",
  sleeves: "#f0e2c8",
  ropeBelt: "#8e6b46",
  pants: "#41495b",
  boots: "#3d2d28",
  hat: "straw",
  skin: "#fcf6ee",
  build: "adult",
};

export const DRIVER_B: Outfit = {
  jacket: "#587d92",
  sleeves: "#dce4ea",
  pants: "#3b4252",
  boots: "#3c2e28",
  hat: "cap",
  cap: "#4d382c",
  skin: "#f8dfc2",
  build: "adult",
};

export function beatPulse(f: number, start: number, rise: number, hold: number, decay: number): number {
  if (f < start) return 0;
  const dt = f - start;
  if (dt < rise) return smooth01(dt / Math.max(1, rise));
  if (dt < rise + hold) return 1;
  const after = dt - rise - hold;
  if (after < decay) return 1 - smooth01(after / Math.max(1, decay));
  return 0;
}

export function recoilEnvelope(f: number, start: number, duration = 26): number {
  if (f < start || f > start + duration) return 0;
  const u = clamp01((f - start) / duration);
  return Math.sin(u * Math.PI) * (1 - u * 0.45);
}
