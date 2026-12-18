import { createBarbellHinge, floorY } from "../families/barbellHinge";
import { deadliftPlateRadius } from "../equipment/dimensions";
import { lengths } from "./body";
import { cosineEase, createRepetition, smoothStep } from "./repetition";

export const conventionalBarbellDeadliftRepetition = createRepetition(
  { durationMs: 2000, ease: cosineEase },
  { durationMs: 2400, ease: smoothStep },
);

export { deadliftPlateRadius };

// Coordinates are illustrative. Knees withdraw ahead of the bar, then
// the hips close the remaining gap to the bar as the torso rises.
export const getConventionalBarbellDeadliftPose = createBarbellHinge(
  (progress, { shin, thigh, armReachSq, ankleY }) => {
    // Ease the approach to collinearity of the thigh and trunk at lockout.
    const travel = 1 - (1 - progress) ** 1.4;

    const kneeZ = 24 * Math.max(0, 1 - travel / 0.53) ** 1.9;
    const kneeY = ankleY + Math.sqrt(shin ** 2 - kneeZ ** 2);

    // Allow for the illustrated shin and thigh thickness and the shaft radius.
    const barZ =
      24 +
      5 * Math.max(0, 1 - 2 * travel) ** 2 +
      8 * Math.max(0, 2 * travel - 1) ** 2;
    const shoulderZ = (1 - travel) * (27 + 15 * travel);
    const startY = floorY + deadliftPlateRadius;
    const topY =
      ankleY + shin + thigh + lengths.torso - Math.sqrt(armReachSq - 32 ** 2);
    const barY = startY + (topY - startY) * travel;
    const shoulderY = barY + Math.sqrt(armReachSq - (barZ - shoulderZ) ** 2);

    // Intersect the thigh and trunk arcs in the sagittal plane. The posterior
    // solution keeps the pelvis behind the knees on both halves of the lift.
    const dy = shoulderY - kneeY,
      dz = shoulderZ - kneeZ;
    const distance = Math.hypot(dy, dz);
    const cosine =
      (distance ** 2 + thigh ** 2 - lengths.torso ** 2) /
      (2 * distance * thigh);
    if (Math.abs(cosine) > 1 + 1e-10)
      throw new RangeError("Unreachable deadlift pose");
    const angle =
      Math.acos(Math.max(-1, Math.min(1, cosine))) - Math.atan2(dz, dy);
    const hipY = kneeY + thigh * Math.cos(angle);
    const hipZ = kneeZ - thigh * Math.sin(angle);
    const pitch = Math.atan2(shoulderZ - hipZ, shoulderY - hipY);

    return { hipY, hipZ, pitch, kneeZ, barY, barZ };
  },
  { kneeDrive: true },
);
