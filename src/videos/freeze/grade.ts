// Colour grade presets for "The Engineer Who Froze the Ground".
import { GradeEffect, GRADE_DAY2, GRADE_GOLDEN2, GradeParams } from "../tacoma/grade";
import type { FreezeLight } from "./lights";

export { GradeEffect };

export const GRADE_TUNNEL: GradeParams = {
  ky: [0.012, 0.10, 0.28, 0.60, 0.84, 0.95, 1],
  sat: [0.96, 1.08, 1.04],
  tintS: [0.012, 0.008], tintM: [0.004, 0.0], tintH: [0.006, -0.004],
  vig: [0.28, 0.48],
};

export const GRADE_UNDERGROUND: GradeParams = {
  ky: [0.015, 0.11, 0.30, 0.62, 0.85, 0.96, 1],
  sat: [0.98, 1.14, 1.08],
  tintS: [-0.01, 0.018], tintM: [-0.006, 0.008], tintH: [0.0, 0.012],
  vig: [0.26, 0.46],
};

export const GRADES: Record<FreezeLight, GradeParams> = {
  day: GRADE_DAY2,
  tunnel: GRADE_TUNNEL,
  underground: GRADE_UNDERGROUND,
  golden: GRADE_GOLDEN2,
};

export function gradeFor(fx: GradeEffect, light: FreezeLight) {
  const tag = fx as unknown as { _light?: string };
  if (tag._light !== light) {
    fx.set(GRADES[light]);
    tag._light = light;
  }
  fx.amount = 1;
}
