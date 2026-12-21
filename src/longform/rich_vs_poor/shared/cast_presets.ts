/**
 * Shared 2D Cast Outfits & Archetype Adapter for `rich_vs_poor` (`src/longform/rich_vs_poor/shared/cast_presets.ts`).
 * Maps all Lead & Side/Ancestor story roles cleanly to our full-trait 2D `toon.ts` character library
 * (`LEAD_MINDDOODLER` + `SIDE_OUTFITS`) rendered inside Soft-PBR `PbrCastManager`.
 */
import { LEAD_MINDDOODLER, SIDE_OUTFITS } from "../../pbr_base/pbr_actors";
import type { Outfit, Prop } from "../../pbr_base/toon";
import type { ActorFrame, RoleActorFrame, RoleModelId } from "./types";

export { LEAD_MINDDOODLER };

export const ROLE_OUTFITS: Record<RoleModelId, Outfit> = {
  ancestor_prehistoric: SIDE_OUTFITS.ancestor,
  side_ordinary_man: SIDE_OUTFITS.ordinaryMan,
  side_wealthy_man: SIDE_OUTFITS.wealthyMan,
  side_wise_elder: SIDE_OUTFITS.wiseElder,
  side_young_innovator: SIDE_OUTFITS.youngInnovator,
  side_skeptic: SIDE_OUTFITS.skeptic,
  side_powerful_man: SIDE_OUTFITS.powerfulMan,
  side_ordinary_woman: SIDE_OUTFITS.ordinaryWoman,
  side_intelligent_woman: SIDE_OUTFITS.intelligentWoman,
  side_young_boy: SIDE_OUTFITS.youngBoy,
  side_young_girl: SIDE_OUTFITS.youngGirl,
  side_elderly_woman: SIDE_OUTFITS.elderlyWoman,
};

function defaultPropForRole(model: RoleModelId): Prop {
  if (model === "ancestor_prehistoric") return "spear";
  if (model === "side_young_innovator") return "blueprint";
  if (model === "side_ordinary_woman") return "egg_basket";
  if (model === "side_elderly_woman") return "bread_basket";
  if (model === "side_wealthy_man") return "coinBag";
  return null;
}

export function rolesToActors(list: RoleActorFrame[]): ActorFrame[] {
  return list.map((r, idx) => {
    const walking = (r.strideAmp ?? 0) > 0.02;
    const raising = (r.armRaiseR ?? 0) < -0.25 || (r.armRaiseL ?? 0) < -0.25;
    return {
      id: r.id,
      world: r.world,
      outfit: ROLE_OUTFITS[r.model],
      pos: r.pos,
      yaw: r.yaw,
      mode: r.armMode ?? (walking ? "walk" : raising ? "reach" : "stand"),
      prop: r.prop !== undefined ? r.prop : defaultPropForRole(r.model),
      expr: r.expr ?? (r.talk ? "curious" : r.model === "side_skeptic" ? "stern" : "smile"),
      talk: r.talk,
      blink: r.blink,
      phase: walking ? (r.walkPhase ?? 0) * 0.14 : 0,
      tilt: r.bodyTilt,
      squash: r.squash,
      headTilt: r.headPitch,
      look: r.headYaw,
      lookY: r.lookY,
      wave: r.wave,
      sweat: r.sweat,
      swing: r.swing,
      scale: r.scale,
      seed: 10 + idx,
    };
  });
}
