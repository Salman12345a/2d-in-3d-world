/**
 * Showcase Reference Story (`src/channels/blocky/stories/underwater_minute/demoData.ts`)
 * Recreates 5 signature shots from the reference video & framesheet to verify the new channel engine.
 */
import * as THREE from "three";
import { pbrStd } from "../../../../longform/pbr_base/pbr_kit";
import {
  addBedroomSet,
  addBlockyBuilding,
  addBlockyTree,
  addChainLinkFence,
  addSwimmingPool,
  addTowelStack,
  isBlinking,
  talkEnvelope,
  type BlockyOutfit,
  type BlockyStorySpec,
  type BlockyWorldHandle,
} from "../../index";

export const OUTFIT_HERO: BlockyOutfit = {
  skin: "#f2cfb6",
  shirt: "#f5f6f8",
  shirtPattern: "tee",
  sleeveRatio: 0.42,
  pants: "#2354c4",
  shoes: "#1e2024",
  shoelaces: true,
  hairStyle: "messy",
  hairColor: "#78492a",
  scale: 1.0,
};

export const OUTFIT_LILY_SWIM: BlockyOutfit = {
  skin: "#efc7ac",
  shirt: "#e65e9b",
  shirtPattern: "swimsuit",
  sleeveRatio: 0,
  pants: "#e65e9b",
  shoes: "barefoot",
  hairStyle: "pigtails",
  hairColor: "#c47d50",
  ribbonColor: "#ff9cc2",
  scale: 0.88,
};

export const OUTFIT_LILY_HEART: BlockyOutfit = {
  skin: "#efc7ac",
  shirt: "#f5d78e",
  shirt2: "#70a8f0",
  shirtPattern: "heart",
  sleeveRatio: 0.42,
  pants: "#47c4c9",
  shoes: "#23252a",
  shoelaces: true,
  hairStyle: "pigtails",
  hairColor: "#e8b382",
  ribbonColor: "#ff9cc2",
  scale: 0.88,
};

export const OUTFIT_DAD_SWIM: BlockyOutfit = {
  skin: "#e3bda4",
  shirt: "#e3bda4",
  shirtPattern: "bare",
  sleeveRatio: 0,
  pants: "#eb8d44",
  shoes: "barefoot",
  hairStyle: "swoop",
  hairColor: "#424a54",
  glasses: false,
  scale: 1.08,
};

export const OUTFIT_KID_SWIM: BlockyOutfit = {
  skin: "#f2cfb6",
  shirt: "#f2cfb6",
  shirtPattern: "bare",
  sleeveRatio: 0,
  pants: "#8cc5f5",
  shoes: "barefoot",
  hairStyle: "swoop",
  hairColor: "#ebcc7c",
  scale: 0.84,
};

function buildDemoWorlds(): Record<string, BlockyWorldHandle> {
  // 1. School Poolside + Floodable Plaza
  const schoolRoot = new THREE.Group();
  // Grass lawn strips outside the pool basin (leaving the pool opening x in [-4.5..+7.5], z in [-6..+10] open!)
  const grassMat = pbrStd("#6eb54a", { roughness: 0.88 });
  const putGrass = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), grassMat);
    m.position.set(x, -0.08, z);
    m.receiveShadow = true;
    schoolRoot.add(m);
  };
  putGrass(70, 160, -45.5, 0);   // West lawn under & behind school
  putGrass(70, 160, 48.5, 0);    // East lawn
  putGrass(24, 70, 1.5, -47);    // North lawn behind pool deck
  putGrass(24, 70, 1.5, 51);     // South lawn

  // Concrete pool deck aprons around the pool opening (x in [-4.5..+7.5], z in [-6..+10])
  const deckMat = pbrStd("#aeb6bd", { roughness: 0.78 });
  const putDeck = (w: number, d: number, x: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, d), deckMat);
    m.position.set(x, -0.05, z);
    m.receiveShadow = true;
    schoolRoot.add(m);
  };
  putDeck(6.0, 28.0, -7.5, 2.0);   // West apron (in front of school)
  putDeck(6.0, 28.0, 10.5, 2.0);   // East apron
  putDeck(12.0, 6.0, 1.5, -9.0);   // North apron
  putDeck(12.0, 6.0, 1.5, 13.0);   // South apron

  // Red brick Elementary school building on the left/back
  addBlockyBuilding(schoolRoot, {
    x: -14.5,
    z: -4,
    yaw: Math.PI * 0.5,
    w: 22,
    h: 9.2,
    d: 9,
    wallColor: "#9c3228",
    brick: true,
    trimColor: "#e6ebf0",
    windowsX: 4,
    windowsY: 2,
    signText: "ELEMENTARY",
    signBg: "#b8362a",
  });

  // Lollipop trees & chain-link fence
  const treeSpots: Array<[number, number, number]> = [
    [-6, -18, 1.15],
    [1, -21, 0.95],
    [10, -17, 1.25],
    [14, -7, 1.10],
    [-12, -22, 1.3],
    [16, 4, 1.05],
  ];
  for (const [tx, tz, ts] of treeSpots) {
    addBlockyTree(schoolRoot, tx, 0, tz, ts);
  }
  addChainLinkFence(schoolRoot, 4, -14, 15, -14, 2.5);

  const pool = addSwimmingPool(schoolRoot, { x: 1.5, z: 2.0, w: 12, d: 16, depth: 3.8, waterY: -0.2 });

  // Optional rising storm floodwater plane (hidden unless stormWaterY > -0.5)
  const floodMat = new THREE.MeshPhysicalMaterial({
    color: "#3aa9cf",
    roughness: 0.18,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
  });
  const floodPlane = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floodMat);
  floodPlane.rotation.x = -Math.PI * 0.5;
  floodPlane.visible = false;
  schoolRoot.add(floodPlane);

  // Movable towel stack prop attached to school world when protagonist holds it
  const towelProp = addTowelStack(schoolRoot);
  towelProp.visible = false;

  // 2. Bedroom set
  const bedroomRoot = new THREE.Group();
  addBedroomSet(bedroomRoot);

  return {
    school_pool: {
      id: "school_pool",
      root: schoolRoot,
      update: (f, mood, params) => {
        pool.setUnderwater(mood === "underwater", f);
        if (params?.showTowels) {
          towelProp.visible = true;
          towelProp.position.set(
            Number(params.towelX ?? 0),
            Number(params.towelY ?? 1.05),
            Number(params.towelZ ?? 0),
          );
          towelProp.rotation.y = Number(params.towelYaw ?? 0);
        } else {
          towelProp.visible = false;
        }
        if (params?.floodY !== undefined) {
          floodPlane.visible = true;
          floodPlane.position.y = Number(params.floodY);
        } else {
          floodPlane.visible = false;
        }
      },
    },
    bedroom: {
      id: "bedroom",
      root: bedroomRoot,
    },
  };
}

export const UNDERWATER_DEMO_SPEC: BlockyStorySpec = {
  id: "BlockyUnderwaterDemo",
  title: "Underwater Minute - Engine Demo",
  aspect: "3:4",
  totalFrames: 225,
  showCaptions: true,
  words: [
    { w: "everyone", s: 0.1, e: 0.7 },
    { w: "gets one", s: 0.75, e: 1.4 },
    { w: "underwater", s: 1.55, e: 2.3 },
    { w: "to swim", s: 2.35, e: 2.95 },
    { w: "every night", s: 3.1, e: 4.35 },
    { w: "4,015.", s: 4.55, e: 5.7 },
    { w: "the water", s: 6.05, e: 7.45 },
  ],
  buildWorlds: buildDemoWorlds,
  shots: [
    // Shot 1: Sunny School Poolside (Lily sitting on edge)
    {
      id: "s1_poolside",
      startFrame: 0,
      endFrame: 45,
      world: "school_pool",
      mood: "day",
      captionZone: "bottom",
      cam: {
        fromPos: [-0.8, 1.55, 1.4],
        toPos: [-1.4, 1.45, 0.2],
        fromLook: [-3.9, 1.0, -2.5],
        toLook: [-3.9, 1.05, -2.5],
        fromFov: 44,
        ease: "smooth",
      },
      actors: (f) => [
        {
          id: "lily",
          outfit: OUTFIT_LILY_SWIM,
          pos: [-3.9, 0.05, -2.5],
          yaw: 1.15,
          pose: "sit_edge",
          phase: f * 0.16,
          expr: "happy",
          talkOpen: talkEnvelope(f, true) * 0.4,
          blink: isBlinking(f, 1),
        },
      ],
      fx: () => ({
        ripplesAt: [{ pos: [-3.1, -0.18, -2.1], radius: 0.9, speed: 0.03 }],
      }),
    },

    // Shot 2: Underwater Pool (Dad + Kid + Caustics + Bubbles + Glowing 23)
    {
      id: "s2_underwater",
      startFrame: 45,
      endFrame: 90,
      world: "school_pool",
      mood: "underwater",
      captionZone: "top",
      cam: {
        fromPos: [1.4, -2.15, 5.2],
        toPos: [1.0, -2.05, 4.3],
        fromLook: [1.4, -1.9, 1.2],
        toLook: [1.3, -1.85, 1.2],
        fromFov: 44,
        ease: "smooth",
      },
      actors: (f) => [
        {
          id: "dad",
          outfit: OUTFIT_DAD_SWIM,
          pos: [1.75, -3.25 + Math.sin(f * 0.1) * 0.05, 1.6],
          yaw: 0.08,
          pose: "cheer",
          phase: f * 0.14,
          expr: "happy",
          armBadge: { text: "23", arm: "left", face: "front", color: "#ffffff", glowColor: "#a8f2ff" },
        },
        {
          id: "kid",
          outfit: OUTFIT_KID_SWIM,
          pos: [0.35, -3.15 + Math.cos(f * 0.12) * 0.06, 0.5],
          yaw: 0.25,
          pose: "tread_water",
          phase: f * 0.2,
          expr: "laugh",
        },
      ],
      fx: () => ({
        bubblesFrom: [
          { pos: [0.35, -1.6, 0.7], rate: 10, spread: 0.45 },
          { pos: [1.8, -1.4, 1.8], rate: 8, spread: 0.4 },
        ],
      }),
    },

    // Shot 3: Bedroom (Protagonist in bed staring at glowing 4,014 on forearm)
    {
      id: "s3_bedroom",
      startFrame: 90,
      endFrame: 135,
      world: "bedroom",
      mood: "interior",
      captionZone: "bottom",
      cam: {
        fromPos: [-0.65, 2.15, -0.65],
        toPos: [-0.80, 2.08, -0.85],
        fromLook: [-1.72, 1.48, -2.30],
        toLook: [-1.72, 1.48, -2.30],
        fromFov: 46,
        ease: "smooth",
      },
      actors: (f) => [
        {
          id: "hero",
          outfit: OUTFIT_HERO,
          pos: [-1.6, 0.86, -2.35],
          yaw: 0.05,
          pose: "lie_bed",
          phase: f * 0.08,
          expr: "terrified",
          poseOverride: {
            torso: [-1.15, 0.0, 0.0],
            head: [0.50, 0.15, 0.0],
            armR: [-1.45, 0.18, 0.12],
          },
          armBadge: { text: "4,014", arm: "right", face: "back", rotZ: Math.PI, color: "#ffffff", glowColor: "#9ee8ff" },
        },
      ],
    },

    // Shot 4: School Poolside Holding Towel Stack
    {
      id: "s4_towels",
      startFrame: 135,
      endFrame: 180,
      world: "school_pool",
      mood: "day",
      captionZone: "bottom",
      cam: {
        fromPos: [-1.9, 1.75, 2.3],
        toPos: [-2.15, 1.68, 1.75],
        fromLook: [-4.6, 1.42, -1.2],
        toLook: [-4.6, 1.45, -1.2],
        fromFov: 42,
        ease: "smooth",
      },
      worldParams: () => ({
        showTowels: true,
        towelX: -4.15,
        towelY: 0.92,
        towelZ: -0.95,
        towelYaw: 0.45,
      }),
      actors: (f) => [
        {
          id: "hero",
          outfit: OUTFIT_HERO,
          pos: [-4.6, 0, -1.2],
          yaw: 0.68,
          pose: "hold_stack",
          phase: f * 0.1,
          expr: "sad",
          armBadge: { text: "4,015", arm: "right", face: "outer", color: "#ffffff", glowColor: "#b8efff" },
        },
      ],
    },

    // Shot 5: Storm & Rising Water (Panicked Hero + Lily in Diagonal Rain)
    {
      id: "s5_storm",
      startFrame: 180,
      endFrame: 225,
      world: "school_pool",
      mood: "storm",
      captionZone: "top",
      cam: {
        fromPos: [1.5, 1.65, 5.1],
        toPos: [1.2, 1.72, 4.45],
        fromLook: [0.3, 1.45, 0.2],
        toLook: [0.3, 1.48, 0.2],
        fromFov: 40,
        ease: "smooth",
        shakeAmp: 0.025,
        shakeFreq: 1.8,
      },
      worldParams: (_f, p) => ({
        floodY: 0.12 + p * 0.35,
      }),
      actors: (f) => [
        {
          id: "hero",
          outfit: OUTFIT_HERO,
          pos: [-0.2, 0, -0.2],
          yaw: 0.32,
          pose: "panic_wave",
          phase: f * 0.25,
          expr: "shocked",
        },
        {
          id: "lily_heart",
          outfit: OUTFIT_LILY_HEART,
          pos: [0.95, 0, 1.15],
          yaw: 0.15,
          pose: "panic_wave",
          phase: f * 0.28 + 1.2,
          expr: "shocked",
        },
      ],
      fx: () => ({
        rainIntensity: 0.9,
        ripplesAt: [
          { pos: [-0.2, 0.3, -0.2], radius: 1.3, speed: 0.04 },
          { pos: [0.95, 0.3, 1.15], radius: 1.1, speed: 0.045 },
        ],
      }),
    },
  ],
};
