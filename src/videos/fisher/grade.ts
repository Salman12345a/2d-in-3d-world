// Colour grade presets for "The Three Fishermen".
import { GradeEffect, GRADE_DAY2, GRADE_GOLDEN2, GradeParams } from "../tacoma/grade";
import type { FisherLight } from "./lights";

export { GradeEffect };

export const GRADE_MORNING: GradeParams = {
  ky: [0.015, 0.11, 0.30, 0.62, 0.85, 0.96, 1],
  sat: [0.98, 1.10, 1.06],
  tintS: [0.014, 0.004], tintM: [0.008, -0.002], tintH: [0.014, -0.006],
  vig: [0.22, 0.40],
};

export const GRADES: Record<FisherLight, GradeParams> = {
  day: GRADE_DAY2,
  morning: GRADE_MORNING,
  golden: GRADE_GOLDEN2,
};

export function gradeFor(fx: GradeEffect, light: FisherLight) {
  const tag = fx as unknown as { _light?: string };
  if (tag._light !== light) {
    fx.set(GRADES[light]);
    tag._light = light;
  }
  fx.amount = 1;
}
