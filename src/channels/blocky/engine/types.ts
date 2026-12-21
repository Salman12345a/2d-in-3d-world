/**
 * Core types & channel configuration for the Blocky 3D Story Channel (`src/channels/blocky`).
 */
import * as THREE from "three";

export type V3 = [number, number, number];
export type ChannelAspect = "3:4" | "9:16";

export const CHANNEL_FPS = 30;
export const ASPECT_DIMS: Record<ChannelAspect, { width: number; height: number }> = {
  "3:4": { width: 1080, height: 1440 },
  "9:16": { width: 1080, height: 1920 },
};

export type MoodId = "day" | "underwater" | "storm" | "interior" | "sunset" | "dusk";

export type FaceExpr =
  | "happy"
  | "smile"
  | "laugh"
  | "shocked"
  | "terrified"
  | "sad"
  | "wince"
  | "neutral";

export type HairStyle =
  | "messy"
  | "ari_swept"
  | "pigtails"
  | "swoop"
  | "bob"
  | "bald_tufts"
  | "straw_hat"
  | "cap"
  | "none";

export type EyeStyle = "cartoon" | "pill";

export type ShirtPattern =
  | "solid"
  | "tee"
  | "swimsuit"
  | "polo"
  | "tie"
  | "heart"
  | "puffer"
  | "striped"
  | "necklace_tee"
  | "bare";

export type OutfitAccessories = {
  hoodieVest?: string;
  armBandL?: string;
  wristWatchL?: string;
  gloveR?: string;
  bootsStyle?: "sneakers" | "chunky_boots" | "block_feet" | "barefoot";
  bootAccent?: string;
  pantsTrim?: string;
};

export type BlockyOutfit = {
  skin: string;
  shirt: string;
  shirt2?: string;
  shirtPattern?: ShirtPattern;
  sleeveRatio?: number; // 0 = sleeveless/bare arms, 0.42 = short sleeve, 0.82 = long sleeve
  pants: string;
  shoes?: string;
  shoelaces?: boolean;
  hairStyle?: HairStyle;
  hairColor?: string;
  hatColor?: string;
  ribbonColor?: string;
  eyeStyle?: EyeStyle;
  browColor?: string;
  glasses?: boolean;
  scale?: number; // e.g., 0.82 for younger sibling, 1.0 for main/adult
  accessories?: OutfitAccessories;
};

export type ArmBadgeSpec = {
  text: string;
  arm?: "left" | "right";
  face?: "front" | "outer" | "back";
  rotZ?: number;
  color?: string;
  glowColor?: string;
};

export type ActorPosePreset =
  | "idle"
  | "walk"
  | "run"
  | "swim"
  | "dive"
  | "sit_edge"
  | "lie_bed"
  | "panic_wave"
  | "hold_arm_up"
  | "hold_stack"
  | "cheer"
  | "shiver"
  | "tread_water";

export type ActorPoseOverride = {
  armL?: V3;
  armR?: V3;
  legL?: V3;
  legR?: V3;
  head?: V3;
  torso?: V3;
  hipY?: number;
};

export type ActorFrame = {
  id: string;
  outfit: BlockyOutfit;
  pos: V3;
  yaw?: number;
  pitch?: number;
  roll?: number;
  pose: ActorPosePreset;
  poseOverride?: ActorPoseOverride;
  phase?: number;
  expr: FaceExpr;
  eyeStyle?: EyeStyle;
  browColor?: string;
  talkOpen?: number; // 0..1
  blink?: boolean;
  lookX?: number; // -1..1
  lookY?: number; // -1..1
  armBadge?: ArmBadgeSpec;
  sweat?: boolean;
  visible?: boolean;
};

export type CamEase = "linear" | "smooth" | "easeIn" | "easeOut";

export type ShotCam = {
  fromPos: V3;
  toPos?: V3;
  fromLook: V3;
  toLook?: V3;
  fromFov?: number;
  toFov?: number;
  ease?: CamEase;
  shakeAmp?: number;
  shakeFreq?: number;
  roll?: number;
  dofFocusDist?: number;
  cInf?: number; // 0 = crisp (default 0..4 for subtle toy depth)
};

export type WorldPropPlacement = {
  id: string;
  kind: "towel_stack" | "golf_ball" | "umbrella" | "life_ring";
  pos: V3;
  yaw?: number;
  scale?: number;
};

export type FxSpec = {
  bubblesFrom?: Array<{ pos: V3; rate?: number; spread?: number; riseSpeed?: number }>;
  ripplesAt?: Array<{ pos: V3; radius?: number; speed?: number }>;
  puffsAt?: Array<{ pos: V3; scale?: number; dir?: V3 }>;
  rainIntensity?: number; // 0..1
};

export type ShotSpec = {
  id: string;
  startFrame: number;
  endFrame: number; // exclusive
  world: string;
  mood: MoodId;
  cam: ShotCam;
  /** Optional continuous rail camera evaluator (overrides cam fromPos/toPos). */
  camAt?: (localFrame: number, progress: number) => {
    pos: V3;
    look: V3;
    fov?: number;
    roll?: number;
    cInf?: number;
    dofFocusDist?: number;
  };
  actors: (localFrame: number, progress: number) => ActorFrame[];
  fx?: (localFrame: number, progress: number) => FxSpec;
  worldParams?: (localFrame: number, progress: number) => Record<string, number | string | boolean>;
  captionZone?: "bottom" | "mid" | "top";
};

export type CaptionWord = {
  w: string;
  s: number;
  e: number;
};

export type BlockyWorldHandle = {
  id: string;
  root: THREE.Group;
  update?: (localFrame: number, mood: MoodId, params?: Record<string, number | string | boolean>) => void;
};

export type ScoutKey = {
  frame: number;
  pos: V3;
  look: V3;
  fov?: number;
  roll?: number;
  mood?: MoodId;
};

export type BlockyStorySpec = {
  id: string;
  title: string;
  aspect?: ChannelAspect;
  totalFrames: number;
  audioSrc?: string;
  words?: CaptionWord[];
  showCaptions?: boolean;
  worldOnly?: boolean;
  shots: ShotSpec[];
  buildWorlds: () => Record<string, BlockyWorldHandle>;
};
