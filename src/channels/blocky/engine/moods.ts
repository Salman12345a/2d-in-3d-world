/**
 * Lighting, sky-dome, fog, and color-grade presets tuned to the Roblox Soft-PBR story channel.
 * Reuses GradeParams from src/longform/pbr_base/grade.ts.
 */
import type { GradeParams } from "../../../longform/pbr_base/grade";
import type { MoodId } from "./types";

export type BlockyMoodPreset = {
  az: number;
  el: number;
  sunCol: string;
  sunI: number;
  sky: string;
  ground: string;
  hemiI: number;
  envI: number;
  fog: string;
  fogNear: number;
  fogFar: number;
  skyStops: [string, string, string, string, string];
  skyElevDeg: [number, number, number, number, number];
  cloudColor: string;
  cloudShade: string;
  grade: GradeParams;
};

export const BLOCKY_MOODS: Record<MoodId, BlockyMoodPreset> = {
  day: {
    az: 52,
    el: 44,
    sunCol: "#fff4e0",
    sunI: 2.75,
    sky: "#cfe0f2",
    ground: "#6d785e",
    hemiI: 0.90,
    envI: 0.45,
    fog: "#cad7e3",
    fogNear: 26,
    fogFar: 135,
    skyStops: ["#cddae6", "#bdd0e2", "#9ebad6", "#83a7cc", "#6d94bf"],
    skyElevDeg: [0, 4, 10, 22, 46],
    cloudColor: "#f3f6fa",
    cloudShade: "#cfd8e3",
    grade: {
      ky: [0.022, 0.132, 0.330, 0.618, 0.878, 0.978, 1.0],
      sat: [0.95, 1.02, 1.00],
      tintS: [0.004, 0.0],
      tintM: [0.0, 0.0],
      tintH: [0.0, -0.002],
      vig: [0.10, 0.52],
    },
  },
  underwater: {
    az: 35,
    el: 72,
    sunCol: "#bceeff",
    sunI: 2.35,
    sky: "#73bcd9",
    ground: "#3b7e9c",
    hemiI: 1.08,
    envI: 0.35,
    fog: "#579dbb",
    fogNear: 2.5,
    fogFar: 24,
    skyStops: ["#5da3c2", "#5198b8", "#478cae", "#3f81a3", "#367698"],
    skyElevDeg: [0, 5, 14, 28, 50],
    cloudColor: "#8ecae3",
    cloudShade: "#63a3bf",
    grade: {
      ky: [0.024, 0.145, 0.345, 0.615, 0.865, 0.968, 1.0],
      sat: [0.94, 1.04, 1.02],
      tintS: [0.012, -0.008],
      tintM: [0.008, -0.006],
      tintH: [0.004, -0.002],
      vig: [0.12, 0.50],
    },
  },
  storm: {
    az: 60,
    el: 38,
    sunCol: "#cfd9e6",
    sunI: 1.85,
    sky: "#8e9dab",
    ground: "#57626b",
    hemiI: 0.98,
    envI: 0.36,
    fog: "#7a8996",
    fogNear: 12,
    fogFar: 85,
    skyStops: ["#8897a6", "#7a8999", "#6c7b8c", "#5f6e7f", "#526070"],
    skyElevDeg: [0, 4, 10, 22, 46],
    cloudColor: "#535d66",
    cloudShade: "#3d454d",
    grade: {
      ky: [0.022, 0.130, 0.320, 0.590, 0.848, 0.965, 1.0],
      sat: [0.88, 0.94, 0.94],
      tintS: [0.010, -0.004],
      tintM: [0.006, -0.002],
      tintH: [0.002, 0.0],
      vig: [0.14, 0.48],
    },
  },
  interior: {
    az: 42,
    el: 54,
    sunCol: "#ffe8c9",
    sunI: 2.45,
    sky: "#8aa3c4",
    ground: "#5e4c3d",
    hemiI: 0.84,
    envI: 0.38,
    fog: "#2a3548",
    fogNear: 14,
    fogFar: 60,
    skyStops: ["#283448", "#232f42", "#1e293b", "#192333", "#141d2b"],
    skyElevDeg: [0, 6, 15, 30, 50],
    cloudColor: "#b8c8dc",
    cloudShade: "#8fa2ba",
    grade: {
      ky: [0.020, 0.125, 0.310, 0.585, 0.855, 0.972, 1.0],
      sat: [0.96, 1.04, 1.02],
      tintS: [0.008, -0.002],
      tintM: [0.0, 0.002],
      tintH: [-0.004, 0.002],
      vig: [0.18, 0.44],
    },
  },
  sunset: {
    az: 24,
    el: 18,
    sunCol: "#ffbd78",
    sunI: 3.35,
    sky: "#e6b4c2",
    ground: "#73584e",
    hemiI: 0.78,
    envI: 0.40,
    fog: "#e0ab89",
    fogNear: 26,
    fogFar: 180,
    skyStops: ["#ffcf96", "#f2a97e", "#c97d8a", "#8d5e8c", "#5e467a"],
    skyElevDeg: [0, 4, 10, 20, 44],
    cloudColor: "#ffe1bd",
    cloudShade: "#d9a296",
    grade: {
      ky: [0.022, 0.130, 0.325, 0.620, 0.880, 0.978, 1.0],
      sat: [0.96, 1.08, 1.06],
      tintS: [0.012, 0.002],
      tintM: [0.004, 0.002],
      tintH: [-0.006, 0.004],
      vig: [0.14, 0.48],
    },
  },
  dusk: {
    az: 46,
    el: 32,
    sunCol: "#c2d6f5",
    sunI: 2.15,
    sky: "#6b84ad",
    ground: "#454c59",
    hemiI: 0.98,
    envI: 0.44,
    fog: "#3d4e6b",
    fogNear: 20,
    fogFar: 108,
    skyStops: ["#4a5d7d", "#3d4f6e", "#2e3f5c", "#23314a", "#1a2538"],
    skyElevDeg: [0, 4, 10, 20, 45],
    cloudColor: "#637694",
    cloudShade: "#43536e",
    grade: {
      ky: [0.025, 0.142, 0.342, 0.612, 0.865, 0.975, 1.0],
      sat: [0.94, 1.00, 1.02],
      tintS: [0.010, -0.004],
      tintM: [0.004, -0.002],
      tintH: [-0.004, 0.002],
      vig: [0.14, 0.48],
    },
  },
};
