// Colour grade presets for Elisha Otis short (extends GradeEffect from ../tacoma/grade with calibrated "interior").
import { GradeEffect, GRADE_DAY2, GRADE_GOLDEN2, GradeParams } from "../tacoma/grade";
import type { OtisLight } from "./lights";

export { GradeEffect };

export const GRADE_INTERIOR: GradeParams = {
  ky: [0.015, 0.11, 0.295, 0.61, 0.84, 0.95, 1],
  sat: [0.98, 1.08, 1.04],
  tintS: [0.014, 0.004], tintM: [0.0, 0.0], tintH: [0.008, -0.004],
  vig: [0.22, 0.42],
};

export const GRADES: Record<OtisLight, GradeParams> = {
  interior: GRADE_INTERIOR,
  day: GRADE_DAY2,
  golden: GRADE_GOLDEN2,
};

export function gradeFor(fx: GradeEffect, light: OtisLight) {
  const tag = fx as unknown as { _light?: string };
  if (tag._light !== light) {
    fx.set(GRADES[light]);
    tag._light = light;
  }
  fx.amount = 1;
}
