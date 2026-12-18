import { deadliftPlateRadius } from "../equipment/dimensions";
import { createTorso, lengths, type Side } from "./body";
import type { Point3 } from "./geometry";
import { cosineEase, createRepetition, smoothStep } from "./repetition";

export const conventionalBarbellDeadliftRepetition = createRepetition(
  { durationMs: 2000, ease: cosineEase },
  { durationMs: 2400, ease: smoothStep },
);

export { deadliftPlateRadius };
const floorY = -210;
const ankleX = 32;
const ankleY = floorY + 17;
const halfGrip = 63;
const arm = lengths.upperArm + lengths.elbowToGrip;

// Coordinates are illustrative. Knees withdraw ahead of the bar, then
// the hips close the remaining gap to the bar as the torso rises.
export function getConventionalBarbellDeadliftPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  // Ease the approach to collinearity of the thigh and trunk at lockout.
  const travel = 1 - (1 - progress) ** 1.4;
  const kneeX =
    ankleX +
    ((hipOffset - ankleX) * lengths.shin) / (lengths.shin + lengths.thigh);
  const shin = Math.sqrt(lengths.shin ** 2 - (kneeX - ankleX) ** 2);
  const thigh = Math.sqrt(lengths.thigh ** 2 - (hipOffset - kneeX) ** 2);
  const kneeZ = 24 * Math.max(0, 1 - travel / 0.53) ** 1.9;
  const kneeY = ankleY + Math.sqrt(shin ** 2 - kneeZ ** 2);

  // Allow for the illustrated shin and thigh thickness and the shaft radius.
  const barZ =
    24 +
    5 * Math.max(0, 1 - 2 * travel) ** 2 +
    8 * Math.max(0, 2 * travel - 1) ** 2;
  const shoulderZ = (1 - travel) * (27 + 15 * travel);
  const armReachSq = arm ** 2 - (halfGrip - shoulderOffset) ** 2;
  const startY = floorY + deadliftPlateRadius;
  const topY =
    ankleY + shin + thigh + lengths.torso - Math.sqrt(armReachSq - 32 ** 2);
  const barY = startY + (topY - startY) * travel;
  const shoulderY = barY + Math.sqrt(armReachSq - (barZ - shoulderZ) ** 2);
  const bar: Point3 = [0, barY, barZ];

  // Intersect the thigh and trunk arcs in the sagittal plane. The posterior
  // solution keeps the pelvis behind the knees on both halves of the lift.
  const dy = shoulderY - kneeY,
    dz = shoulderZ - kneeZ;
  const distance = Math.hypot(dy, dz);
  const cosine =
    (distance ** 2 + thigh ** 2 - lengths.torso ** 2) / (2 * distance * thigh);
  if (Math.abs(cosine) > 1 + 1e-10)
    throw new RangeError("Unreachable deadlift pose");
  const angle =
    Math.acos(Math.max(-1, Math.min(1, cosine))) - Math.atan2(dz, dy);
  const hipY = kneeY + thigh * Math.cos(angle);
  const hipZ = kneeZ - thigh * Math.sin(angle);
  const center: Point3 = [0, hipY, hipZ];
  const pitch = Math.atan2(shoulderZ - hipZ, shoulderY - hipY);
  const trunk = createTorso(center, pitch, shoulderOffset);
  function side(sign: Side) {
    const { shoulder, clavicle } = trunk.shoulderGirdle(sign);
    const onBar = (x: number): Point3 => [sign * x, barY, barZ];
    const grip = onBar(halfGrip);
    const along = (i: 0 | 1 | 2) =>
      shoulder[i] + ((grip[i] - shoulder[i]) * lengths.upperArm) / arm;
    const elbow: Point3 = [along(0), along(1), along(2)];
    return {
      hip: trunk.point(sign * hipOffset, 0, 0),
      knee: [sign * kneeX, kneeY, kneeZ] as Point3,
      ankle: [sign * ankleX, ankleY, 0] as Point3,
      shoulder,
      clavicle,
      elbow,
      grip,
      plate: onBar(139),
      tip: onBar(166),
    };
  }
  return {
    progress,
    center,
    pitch,
    bar,
    halfGrip,
    left: side(-1),
    right: side(1),
  };
}
