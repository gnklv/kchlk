import { createTorso, armToGrip, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";
import { squatStance } from "../../families/squat";
import { dumbbell } from "../../equipment/dumbbell";
import type { getFigureProportions } from "../../domain/proportions";

export function gobletPose(
  progress: number,
  shape: ReturnType<typeof getFigureProportions>,
) {
  const { center, leg } = squatStance(progress, shape.hipOffset, 55);
  // Front loading allows a more upright torso than the high-bar example.
  const pitch = 0.045 + 0.29 * progress;
  const trunk = createTorso(center, pitch, shape.shoulderOffset);
  const top = trunk.point(0, 104, shape.benchChestDepth + 17);
  const weight = dumbbell([0, top[1] - 20, top[2]], [0, 1, 0]);
  function side(sign: Side) {
    const { clavicle, shoulder } = trunk.shoulderGirdle(sign);
    const grip: Point3 = [sign * 13, top[1] - 11, top[2]];
    // Follow the forward rim so the path clears the face in oblique views.
    const tip: Point3 = [0, top[1], top[2] + 15];
    return {
      ...leg(sign),
      clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, [-sign * 0.1, -1, 0]),
      tip,
    };
  }
  return { center, pitch, progress, weight, left: side(-1), right: side(1) };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 2250, ease: cosineEase },
    { durationMs: 1650, ease: smoothStep },
  ),
  pose: (t, shape) => ({ goblet: gobletPose(t, shape) }),
  track: ({ goblet }) => goblet.right.tip,
});
