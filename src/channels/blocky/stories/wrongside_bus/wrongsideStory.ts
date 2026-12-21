/**
 * Complete Continuous-Follow Story Spec: "The Last Bus in Wrongside Town"
 * (`src/channels/blocky/stories/wrongside_bus/wrongsideStory.ts`).
 *
 * 1,201 frames @ 30 fps (40.021 s), synced word-for-word to Blocky/Blocky-input/bang.mp3.
 * 100% continuous single-take camera & aim rail (zero hard cuts) with proper framing distance (3.8m - 9.0m),
 * continuous physical character choreography, and glass-safe cabin entry/exit.
 */
import {
  CHAR_ARI,
  CHAR_JO,
  applyEase,
  evalScoutRail,
  isBlinking,
  lerp,
  talkEnvelope,
  type ActorFrame,
  type BlockyStorySpec,
  type BlockyWorldHandle,
  type ScoutKey,
} from "../../index";
import {
  CHAR_KID_1,
  CHAR_KID_2,
  CHAR_KID_3,
  CHAR_KID_4,
  CHAR_MIA_STREET,
  CHAR_OLD_WOMAN,
} from "./castExtras";
import { buildWrongsideTownWorld } from "./wrongsideWorld";
import wordsData from "./words.json";

export const WRONGSIDE_FRAMES = 1201;

// ---------------- Continuous Bus Physics ----------------
function busZAt(f: number): number {
  if (f <= 165) return lerp(-10.0, 6.4, applyEase(f / 165, "easeOut"));
  if (f <= 275) return 6.4; // Stopped at Stop 1 while Jo falls off curb & Ari laughs
  if (f <= 568) return lerp(6.4, 24.5, applyEase((f - 275) / 293, "linear"));
  if (f <= 645) return lerp(24.5, 44.5, applyEase((f - 568) / 77, "easeIn")); // Bus speeds up!
  if (f <= 755) return lerp(44.5, 51.0, applyEase((f - 645) / 110, "easeOut")); // Screeches to Stop 2
  if (f <= 864) return 51.0; // Stopped at Stop 2 while Mia, Ari & Old Woman jump off
  if (f <= 1125) return lerp(51.0, 87.5, applyEase((f - 864) / 261, "smooth")); // Pulls away, stops at 87.5
  return 87.5;
}

function busWheelSpinAt(f: number): number {
  return (busZAt(f) + 10) * 1.35;
}

function busDoorsAt(f: number): { left: number; right: number; brake: boolean } {
  let left = 0;
  let right = 0;
  let brake = false;

  if (f >= 180 && f < 290) {
    left = f < 196 ? (f - 180) / 16 : f > 272 ? Math.max(0, 1 - (f - 272) / 18) : 1;
  }
  if (f >= 776 && f < 880) {
    left = f < 792 ? (f - 776) / 16 : f > 862 ? Math.max(0, 1 - (f - 862) / 18) : 1;
  }
  if (f >= 1142) {
    const u = Math.min(1, (f - 1142) / 22);
    left = u;
    right = u;
  }

  if ((f >= 145 && f <= 275) || (f >= 732 && f <= 864) || f >= 1098) {
    brake = true;
  }
  return { left, right, brake };
}

// ---------------- Continuous Single-Take Camera & Aim Rail ----------------
function evalContinuousCam(f: number): { pos: [number, number, number]; look: [number, number, number]; fov: number; roll: number } {
  const rail: ScoutKey[] = [
    // 0..105: Wide street establishing shot capturing full avenue, Stop 1 shelter, Ari, Jo & approaching bus
    { frame: 0, pos: [9.5, 3.10, 22.5], look: [2.2, 1.60, 4.0], fov: 54 },
    { frame: 85, pos: [8.8, 2.75, 20.5], look: [2.8, 1.50, 8.0], fov: 54 },
    // 105..180: Wide 3/4 view from road-side edge capturing Jo yelling, Ari beside him, shelter & bus front arriving
    { frame: 145, pos: [6.2, 2.50, 17.6], look: [3.2, 1.48, 9.5], fov: 54 },
    // 180..255: Doors snap open, Jo tumbles off curb in full view
    { frame: 205, pos: [8.4, 2.55, 18.8], look: [3.2, 1.35, 9.8], fov: 54 },
    // 255..294: Ari laughing beside fallen Jo & open bus door
    { frame: 272, pos: [7.8, 2.45, 18.2], look: [4.2, 1.38, 10.6], fov: 52 },
    // 294..393: Behind departing bus showing full rear bus + Mia banging on back window
    { frame: 315, pos: [3.4, 2.55, busZAt(315) - 11.8], look: [1.75, 2.00, busZAt(315) - 4.5], fov: 52 },
    { frame: 365, pos: [2.2, 2.45, busZAt(365) - 10.2], look: [1.75, 2.05, busZAt(365) - 4.0], fov: 52 },
    // 393..510: Glide cleanly through rear window bay to back of cabin -> full Old Woman + Mia + "TELL THE TRUTH" sign
    { frame: 410, pos: [1.75, 2.18, busZAt(410) - 5.1], look: [1.75, 2.25, busZAt(410) + 2.5], fov: 58 },
    { frame: 465, pos: [1.75, 2.18, busZAt(465) - 4.5], look: [1.75, 2.25, busZAt(465) + 2.8], fov: 58 },
    // 510..568: Center-aisle framing of Mia shouting + Old Woman + windows (ahead of seated Ari!)
    { frame: 535, pos: [1.65, 2.15, busZAt(535) - 3.2], look: [2.20, 1.95, busZAt(535) - 0.1], fov: 56 },
    { frame: 556, pos: [1.55, 2.20, busZAt(556) - 0.55], look: [2.15, 1.92, busZAt(556) - 0.55], fov: 54 },
    // 568..642: Smooth exit out side window bay to wide side-tracking shot showing entire speeding bus
    { frame: 585, pos: [9.2, 2.65, busZAt(585) - 0.55], look: [1.75, 1.75, busZAt(585)], fov: 54 },
    { frame: 635, pos: [9.4, 2.65, busZAt(635) + 1.0], look: [2.0, 1.70, busZAt(635) + 1.5], fov: 54 },
    // 642..734: Wide view at Stop 2 catching Jo sprinting up & yelling "I'm not scared!"
    { frame: 685, pos: [8.6, 2.65, 59.5], look: [4.0, 1.48, 49.0], fov: 54 },
    { frame: 722, pos: [8.2, 2.55, 62.5], look: [3.8, 1.50, 52.8], fov: 54 },
    // 734..776: Rear-street wide angle showing whole bus screeching to Stop 2 with crimson brake glow
    { frame: 758, pos: [-4.2, 2.15, 40.5], look: [1.75, 1.45, 48.5], fov: 52 },
    // 776..864: Clear Stop 2 curb view (zero trees/poles) capturing bus door, Mia, Ari, Old Woman jumping & Jo
    { frame: 798, pos: [8.2, 2.75, 63.8], look: [3.6, 1.48, 53.8], fov: 54 },
    { frame: 850, pos: [8.2, 2.70, 63.0], look: [3.6, 1.48, 54.0], fov: 54 },
    // 864..1026: Wide side-track along whole departing bus showing kids in every window
    { frame: 910, pos: [9.6, 2.45, busZAt(910) - 2.0], look: [1.75, 1.95, busZAt(910) - 2.0], fov: 52 },
    { frame: 990, pos: [8.4, 2.35, busZAt(990) - 2.2], look: [1.85, 1.95, busZAt(990) - 2.2], fov: 50 },
    // 1026..1098: Wide chase-cam capturing Ari sprinting after the bus ahead down the avenue
    { frame: 1055, pos: [-3.4, 2.45, 59.0], look: [1.4, 1.55, 70.5], fov: 52 },
    { frame: 1095, pos: [-2.8, 2.40, 68.5], look: [1.5, 1.55, 79.0], fov: 52 },
    // 1098..1138: Wide rear view of bus brake lights flaring & Ari behind
    { frame: 1118, pos: [-1.2, 2.15, 73.0], look: [1.75, 1.55, 84.5], fov: 52 },
    // 1138..1200: Wide outer orbit around -X side of bus to grand front reveal of BOTH doors open + Ari
    { frame: 1146, pos: [-6.4, 3.10, 88.5], look: [1.75, 1.75, 87.5], fov: 54 },
    { frame: 1172, pos: [-2.4, 3.35, 103.5], look: [2.2, 1.75, 89.5], fov: 54 },
    { frame: 1200, pos: [2.2, 3.50, 107.2], look: [2.3, 1.75, 89.5], fov: 54 },
  ];

  const cam = evalScoutRail(rail, f);

  if ((f >= 180 && f <= 200) || (f >= 575 && f <= 625) || (f >= 734 && f <= 768) || (f >= 1102 && f <= 1126)) {
    const amp = f >= 734 && f <= 768 ? 0.025 : 0.014;
    cam.pos[0] += Math.sin(f * 2.1) * amp;
    cam.pos[1] += Math.cos(f * 2.7) * amp * 0.7;
  }

  if (f >= 1185) {
    cam.pos[1] += Math.sin((f - 1185) * 0.1) * 0.03;
  }

  return cam;
}

// ---------------- Continuous Cast Choreography ----------------
function busWindowKids(
  busZ: number,
  expr: "sad" | "neutral" | "shocked" | "terrified" | "happy",
  listening = false,
): ActorFrame[] {
  const seatY = 0.56;
  const yawL = Math.PI * 0.5;
  const yawR = -Math.PI * 0.5;
  const headTurn = listening ? -0.20 : 0.0;
  return [
    {
      id: "kid1",
      outfit: CHAR_KID_1,
      pos: [1.75 + 0.95, seatY, busZ - 4.4],
      yaw: yawL,
      pose: "sit_edge",
      poseOverride: { head: [0, headTurn, 0] },
      expr,
    },
    {
      id: "kid2",
      outfit: CHAR_KID_2,
      pos: [1.75 + 0.95, seatY, busZ - 2.4],
      yaw: yawL,
      pose: "sit_edge",
      poseOverride: { head: [0, headTurn, 0] },
      expr,
    },
    {
      id: "kid3",
      outfit: CHAR_KID_3,
      pos: [1.75 - 0.95, seatY, busZ - 3.4],
      yaw: yawR,
      pose: "sit_edge",
      poseOverride: { head: [0, -headTurn, 0] },
      expr,
    },
    {
      id: "kid4",
      outfit: CHAR_KID_4,
      pos: [1.75 + 0.95, seatY, busZ - 0.4],
      yaw: yawL,
      pose: "sit_edge",
      poseOverride: { head: [0, headTurn, 0] },
      expr,
    },
  ];
}

function evalAllActors(f: number): ActorFrame[] {
  const bz = busZAt(f);
  const actors: ActorFrame[] = [];

  // 1. JO
  if (f < 190) {
    const yelling = f >= 135 && f < 185;
    actors.push({
      id: "jo",
      outfit: CHAR_JO,
      pos: [4.6, 0.16, 9.4],
      yaw: -0.65,
      pose: yelling ? "cheer" : "idle",
      phase: f * 0.14,
      expr: "smile",
      talkOpen: yelling ? talkEnvelope(f, true) : 0,
      blink: isBlinking(f, 3),
    });
  } else if (f < 285) {
    const fall = Math.min(1, (f - 190) / 28);
    actors.push({
      id: "jo",
      outfit: CHAR_JO,
      pos: [4.6 - fall * 0.95, 0.16 - fall * 0.10, 9.4],
      yaw: -0.95,
      pitch: fall * 1.25,
      roll: fall * 0.25,
      pose: fall < 0.8 ? "panic_wave" : "shiver",
      phase: f * 0.24,
      expr: fall < 0.8 ? "shocked" : "wince",
    });
  } else if (f < 642) {
    const u = applyEase((f - 285) / 357, "smooth");
    actors.push({
      id: "jo",
      outfit: CHAR_JO,
      pos: [4.85, 0.16, lerp(10.0, 44.0, u)],
      yaw: 0.05,
      pose: "run",
      phase: f * 0.34,
      expr: "wince",
    });
  } else {
    const runU = Math.min(1, (f - 642) / 48);
    const jz = lerp(44.0, 52.6, applyEase(runU, "easeOut"));
    const yelling = f >= 686 && f <= 734;
    actors.push({
      id: "jo",
      outfit: CHAR_JO,
      pos: [4.85, 0.16, jz],
      yaw: f >= 686 ? -0.55 : 0.05,
      pose: runU < 0.98 ? "run" : yelling ? "cheer" : "idle",
      phase: f * 0.30,
      expr: yelling ? "terrified" : f > 776 ? "smile" : "wince",
      talkOpen: yelling ? talkEnvelope(f, true) : 0,
      sweat: yelling,
    });
  }

  // 2. ARI
  if (f < 294) {
    const laughing = f >= 245;
    actors.push({
      id: "ari",
      outfit: CHAR_ARI,
      pos: [5.5, 0.16, 11.1],
      yaw: laughing ? -0.45 : -0.95,
      pose: laughing ? "cheer" : "idle",
      phase: f * 0.14,
      expr: laughing ? "happy" : "neutral",
      talkOpen: laughing ? talkEnvelope(f, true) * 0.5 : 0,
      blink: isBlinking(f, 1),
    });
  } else if (f < 776) {
    // Seated on rear-left bench (x=0.80, z=bz-4.5) so Ari is NEVER blocking the center aisle camera!
    actors.push({
      id: "ari",
      outfit: CHAR_ARI,
      pos: [1.75 - 0.92, 0.56, bz - 4.4],
      yaw: Math.PI * 0.35,
      pose: "sit_edge",
      phase: f * 0.1,
      expr: f > 568 ? "terrified" : "shocked",
    });
  } else if (f < 864) {
    const j = Math.min(1, Math.max(0, (f - 806) / 36));
    const arc = Math.sin(j * Math.PI) * 0.42;
    actors.push({
      id: "ari",
      outfit: CHAR_ARI,
      pos: [2.9 + j * 2.1, 0.56 - j * 0.40 + arc, 55.6],
      yaw: 1.0,
      pose: j < 0.95 ? "walk" : "idle",
      phase: f * 0.2,
      expr: "shocked",
    });
  } else if (f < 1020) {
    actors.push({
      id: "ari",
      outfit: CHAR_ARI,
      pos: [5.0, 0.16, 55.6],
      yaw: 0.05,
      pose: "idle",
      phase: f * 0.08,
      expr: "sad",
    });
  } else if (f < 1140) {
    const u = applyEase((f - 1020) / 100, "easeOut");
    const az = lerp(58.0, 81.5, u);
    actors.push({
      id: "ari",
      outfit: CHAR_ARI,
      pos: [1.1, 0.0, az],
      yaw: 0.05,
      pose: u < 0.96 ? "run" : "idle",
      phase: f * 0.36,
      expr: "shocked",
      talkOpen: f >= 1045 && f <= 1098 ? talkEnvelope(f, true) : 0,
    });
  } else {
    const u = applyEase((f - 1140) / 35, "smooth");
    actors.push({
      id: "ari",
      outfit: CHAR_ARI,
      pos: [lerp(1.1, 4.3, u), 0.16 * u, lerp(81.5, 94.6, u)],
      yaw: lerp(0.05, -0.45, u),
      pose: u < 0.92 ? "run" : "idle",
      phase: f * 0.22,
      expr: "smile",
    });
  }

  // 3. MIA
  if (f < 425) {
    const bang = Math.sin(f * 0.65);
    actors.push({
      id: "mia",
      outfit: CHAR_MIA_STREET,
      pos: [2.25, 0.66, bz - 4.85],
      yaw: Math.PI,
      pose: "idle",
      poseOverride: {
        armL: [-1.45 + bang * 0.38, 0, 0.15],
        armR: [-1.45 - bang * 0.38, 0, -0.15],
      },
      expr: "terrified",
      sweat: true,
    });
  } else if (f < 776) {
    const shout = f >= 512 && f <= 568;
    actors.push({
      id: "mia",
      outfit: CHAR_MIA_STREET,
      pos: [2.35, 0.66, bz - 0.15],
      yaw: shout ? -2.45 : f > 568 ? 1.35 : -2.45,
      pose: shout ? "idle" : f > 568 ? "panic_wave" : "idle",
      poseOverride: shout ? { armL: [-0.85, 0, 0.35], armR: [-0.85, 0, -0.35] } : undefined,
      phase: f * 0.18,
      expr: shout ? "shocked" : "terrified",
      talkOpen: shout ? talkEnvelope(f, true) : 0,
    });
  } else if (f < 864) {
    const j = Math.min(1, Math.max(0, (f - 780) / 34));
    const arc = Math.sin(j * Math.PI) * 0.42;
    actors.push({
      id: "mia",
      outfit: CHAR_MIA_STREET,
      pos: [2.8 + j * 2.2, 0.56 - j * 0.40 + arc, 53.9],
      yaw: 0.95,
      pose: j < 0.95 ? "panic_wave" : "idle",
      phase: f * 0.2,
      expr: "happy",
    });
  } else {
    actors.push({
      id: "mia",
      outfit: CHAR_MIA_STREET,
      pos: [5.0, 0.16, 53.9],
      yaw: 0.05,
      pose: "idle",
      expr: "happy",
    });
  }

  // 4. OLD WOMAN
  if (f < 785) {
    const pointing = f >= 390 && f <= 515;
    actors.push({
      id: "old_woman",
      outfit: CHAR_OLD_WOMAN,
      pos: [1.15, 0.66, bz + 1.25],
      yaw: 0.25,
      pose: "idle",
      poseOverride: pointing
        ? { armR: [-2.15 + Math.sin(f * 0.18) * 0.08, -0.25, -0.15], head: [-0.25, 0.15, 0] }
        : undefined,
      expr: "terrified",
    });
  } else if (f < 864) {
    const j = Math.min(1, Math.max(0, (f - 806) / 36));
    const arc = Math.sin(j * Math.PI) * 0.42;
    actors.push({
      id: "old_woman",
      outfit: CHAR_OLD_WOMAN,
      pos: [2.7 + j * 1.8, 0.56 - j * 0.40 + arc, 54.8],
      yaw: 0.95,
      pose: j < 0.95 ? "walk" : "idle",
      phase: f * 0.2,
      expr: "terrified",
    });
  } else {
    actors.push({
      id: "old_woman",
      outfit: CHAR_OLD_WOMAN,
      pos: [4.5, 0.16, 54.8],
      yaw: 0.05,
      pose: "idle",
      expr: "neutral",
    });
  }

  // 5. TRAPPED KIDS IN EVERY WINDOW
  const kidExpr = f >= 1152 ? "happy" : f >= 990 ? "neutral" : f >= 864 ? "sad" : "terrified";
  actors.push(...busWindowKids(bz, kidExpr, f >= 985 && f <= 1135));

  return actors;
}

function buildWorlds(): Record<string, BlockyWorldHandle> {
  const { root, bus } = buildWrongsideTownWorld();
  return {
    wrongside: {
      id: "wrongside",
      root,
      update: (f) => {
        const d = busDoorsAt(f);
        bus.setState({
          z: busZAt(f),
          x: 1.75,
          wheelSpin: busWheelSpinAt(f),
          leftDoorOpen: d.left,
          rightDoorOpen: d.right,
          brakeLights: d.brake,
        });
      },
    },
  };
}

export const WRONGSIDE_STORY_SPEC: BlockyStorySpec = {
  id: "BlockyWrongsideBus",
  title: "The Last Bus in Wrongside Town",
  aspect: "9:16",
  totalFrames: WRONGSIDE_FRAMES,
  audioSrc: "audio/blocky_bang/mix.wav",
  words: wordsData,
  showCaptions: true,
  buildWorlds,
  shots: [
    {
      id: "continuous_one_take",
      startFrame: 0,
      endFrame: WRONGSIDE_FRAMES,
      world: "wrongside",
      mood: "dusk",
      captionZone: "bottom",
      cam: { fromPos: [0, 0, 0], fromLook: [0, 0, 0] },
      camAt: (localFrame) => evalContinuousCam(localFrame),
      actors: (localFrame) => evalAllActors(localFrame),
    },
  ],
};
