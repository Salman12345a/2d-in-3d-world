/**
 * Character Showcase Scene (`src/channels/blocky/stories/cast_showcase/castShowcaseData.ts`).
 * Renders clean studio & world sample images of Ari, Jo, and Mia via Three.js + Remotion.
 */
import * as THREE from "three";
import { pbrStd } from "../../../../longform/pbr_base/pbr_kit";
import {
  CHAR_ARI,
  CHAR_JO,
  CHAR_MIA,
  addBlockyBuilding,
  addBlockyTree,
  type BlockyStorySpec,
  type BlockyWorldHandle,
} from "../../index";

function buildShowcaseWorlds(): Record<string, BlockyWorldHandle> {
  // 1. Clean bright studio stage for character inspection
  const studio = new THREE.Group();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    pbrStd("#eef2f6", { roughness: 0.85 }),
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.receiveShadow = true;
  const backdrop = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 24),
    pbrStd("#e5ebf2", { roughness: 0.95 }),
  );
  backdrop.position.set(0, 12, -5.5);
  backdrop.receiveShadow = true;
  studio.add(floor, backdrop);

  // 2. Outdoor neighborhood park/school stage for ensemble shot
  const park = new THREE.Group();
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    pbrStd("#6eb54a", { roughness: 0.88 }),
  );
  grass.rotation.x = -Math.PI * 0.5;
  grass.receiveShadow = true;
  const path = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.08, 6.5),
    pbrStd("#c2c9d1", { roughness: 0.8 }),
  );
  path.position.set(0, 0.03, 0.5);
  path.receiveShadow = true;
  park.add(grass, path);

  addBlockyBuilding(park, {
    x: -7.5,
    z: -9.5,
    w: 16,
    h: 8.5,
    d: 8,
    wallColor: "#9c3228",
    brick: true,
    signText: "ELEMENTARY",
    signBg: "#b8362a",
  });
  addBlockyTree(park, 6.5, 0, -7.5, 1.15);
  addBlockyTree(park, 10.5, 0, -5.0, 0.95);
  addBlockyTree(park, -15.5, 0, -4.0, 1.10);

  return {
    studio: { id: "studio", root: studio },
    park: { id: "park", root: park },
  };
}

export const CAST_SHOWCASE_SPEC: BlockyStorySpec = {
  id: "BlockyCastShowcase",
  title: "Blocky Channel Cast Showcase (Ari, Jo, Mia)",
  aspect: "3:4",
  totalFrames: 100,
  showCaptions: false,
  buildWorlds: buildShowcaseWorlds,
  shots: [
    // Shot 1 (f 0..20): ARI full-body studio portrait
    {
      id: "ari_portrait",
      startFrame: 0,
      endFrame: 20,
      world: "studio",
      mood: "day",
      cam: {
        fromPos: [0.05, 1.35, 3.85],
        toPos: [0.0, 1.32, 3.65],
        fromLook: [0, 1.24, 0],
        fromFov: 38,
      },
      actors: (f) => [
        {
          id: "ari",
          outfit: CHAR_ARI,
          pos: [0, 0, 0],
          yaw: 0.06,
          pose: "idle",
          phase: f * 0.1,
          expr: "neutral",
        },
      ],
    },
    // Shot 2 (f 20..40): JO full-body studio portrait
    {
      id: "jo_portrait",
      startFrame: 20,
      endFrame: 40,
      world: "studio",
      mood: "day",
      cam: {
        fromPos: [0.15, 1.35, 3.85],
        toPos: [0.10, 1.32, 3.65],
        fromLook: [0, 1.22, 0],
        fromFov: 38,
      },
      actors: (f) => [
        {
          id: "jo",
          outfit: CHAR_JO,
          pos: [0, 0, 0],
          yaw: 0.14,
          pose: "walk",
          phase: 0.65 + f * 0.04,
          expr: "smile",
        },
      ],
    },
    // Shot 3 (f 40..60): MIA full-body studio portrait
    {
      id: "mia_portrait",
      startFrame: 40,
      endFrame: 60,
      world: "studio",
      mood: "day",
      cam: {
        fromPos: [-0.08, 1.28, 3.65],
        toPos: [-0.04, 1.25, 3.48],
        fromLook: [0, 1.12, 0],
        fromFov: 38,
      },
      actors: (f) => [
        {
          id: "mia",
          outfit: CHAR_MIA,
          pos: [0, 0, 0],
          yaw: -0.08,
          pose: "cheer",
          phase: f * 0.08,
          expr: "happy",
        },
      ],
    },
    // Shot 4 (f 60..80): All 3 Trio Ensemble in Outdoor Set
    {
      id: "trio_ensemble",
      startFrame: 60,
      endFrame: 80,
      world: "park",
      mood: "day",
      cam: {
        fromPos: [0.0, 1.55, 6.85],
        toPos: [0.0, 1.52, 6.55],
        fromLook: [0.0, 1.25, 0.3],
        fromFov: 44,
      },
      actors: (f) => [
        {
          id: "ari",
          outfit: CHAR_ARI,
          pos: [-1.32, 0.07, 0.3],
          yaw: 0.14,
          pose: "idle",
          phase: f * 0.1,
          expr: "neutral",
        },
        {
          id: "jo",
          outfit: CHAR_JO,
          pos: [0.0, 0.07, 0.4],
          yaw: -0.02,
          pose: "idle",
          phase: f * 0.1 + 1,
          expr: "smile",
        },
        {
          id: "mia",
          outfit: CHAR_MIA,
          pos: [1.28, 0.07, 0.3],
          yaw: -0.16,
          pose: "idle",
          phase: f * 0.1 + 2,
          expr: "happy",
        },
      ],
    },
    // Shot 5 (f 80..100): Dynamic Story Expressions Test (Shocked / Panic / Laugh)
    {
      id: "trio_expressions",
      startFrame: 80,
      endFrame: 100,
      world: "park",
      mood: "day",
      cam: {
        fromPos: [0.0, 1.55, 6.55],
        toPos: [0.0, 1.52, 6.25],
        fromLook: [0.0, 1.32, 0.3],
        fromFov: 44,
      },
      actors: (f) => [
        {
          id: "ari",
          outfit: CHAR_ARI,
          pos: [-1.38, 0.07, 0.3],
          yaw: 0.16,
          pose: "panic_wave",
          phase: f * 0.25,
          expr: "shocked",
        },
        {
          id: "jo",
          outfit: CHAR_JO,
          pos: [0.0, 0.07, 0.4],
          yaw: 0.0,
          pose: "cheer",
          phase: f * 0.2,
          expr: "terrified",
        },
        {
          id: "mia",
          outfit: CHAR_MIA,
          pos: [1.34, 0.07, 0.3],
          yaw: -0.16,
          pose: "panic_wave",
          phase: f * 0.25 + 1.5,
          expr: "shocked",
        },
      ],
    },
  ],
};
