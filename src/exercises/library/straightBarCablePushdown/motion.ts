import {
  createTorso,
  lengths,
  standingLeg,
  type Side,
} from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { cableDrive } from "../../equipment/cable";

const pulley: Point3 = [0, 235, 150];
export function pushdownPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const pitch = 0.16;
  const trunk = createTorso(center, pitch, shoulderOffset);
  const { shoulder } = trunk.shoulderGirdle(1);
  const halfGrip = shoulderOffset + 6;
  // Keep the upper arms still and the wrists directly in line with the forearms.
  const elbowZ = shoulder[2] + 10;
  const elbowY =
    shoulder[1] -
    Math.sqrt(
      lengths.upperArm ** 2 -
        (halfGrip - shoulderOffset) ** 2 -
        (elbowZ - shoulder[2]) ** 2,
    );
  function barAt(t: number): Point3 {
    const angle = ((111 - 100 * t) * Math.PI) / 180;
    return [
      0,
      elbowY - lengths.elbowToGrip * Math.cos(angle),
      elbowZ + lengths.elbowToGrip * Math.sin(angle),
    ];
  }
  const bar = barAt(progress);
  function side(sign: Side) {
    return {
      ...standingLeg(sign, hipOffset),
      ...trunk.shoulderGirdle(sign),
      elbow: [sign * halfGrip, elbowY, elbowZ] as Point3,
      grip: [sign * halfGrip, bar[1], bar[2]] as Point3,
      tip: [sign * 68, bar[1], bar[2]] as Point3,
    };
  }
  return {
    center,
    pitch,
    extension: 0,
    progress,
    bar,
    halfGrip,
    left: side(-1),
    right: side(1),
    ...cableDrive("high", -211, pulley, barAt(0), bar),
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1450, ease: smoothStep },
    { durationMs: 1900, ease: cosineEase },
  ),
  pose: (t, shape) => ({ pushdown: pushdownPose(t, shape) }),
  track: ({ pushdown }) => pushdown.right.tip,
});
