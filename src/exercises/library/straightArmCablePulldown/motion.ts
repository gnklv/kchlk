import { createTorso, lengths, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { standingLeg } from "../../domain/body";
import { cableDrive } from "../../equipment/cable";
const pulley: Point3 = [0, 235, 218];
export function straightArmPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const pitch = 0.36;
  const trunk = createTorso(center, pitch, shoulderOffset);
  const { shoulder } = trunk.shoulderGirdle(1);
  const halfGrip = shoulderOffset + 7;
  // Rotate both links about the shoulder, keeping the soft elbow bend constant.
  function arc(t: number) {
    const angle = ((119 - 117 * t) * Math.PI) / 180;
    const upper = angle - (7 * Math.PI) / 180;
    const fore = angle + (6 * Math.PI) / 180;
    const elbowY = shoulder[1] - lengths.upperArm * Math.cos(upper);
    const elbowZ = shoulder[2] + lengths.upperArm * Math.sin(upper);
    const span = Math.sqrt(
      lengths.elbowToGrip ** 2 - (halfGrip - shoulderOffset) ** 2,
    );
    const bar: Point3 = [
      0,
      elbowY - span * Math.cos(fore),
      elbowZ + span * Math.sin(fore),
    ];
    return { bar, elbowY, elbowZ };
  }
  const { bar, elbowY, elbowZ } = arc(progress);
  function side(sign: Side) {
    return {
      ...standingLeg(sign, hipOffset),
      ...trunk.shoulderGirdle(sign),
      elbow: [sign * shoulderOffset, elbowY, elbowZ] as Point3,
      grip: [sign * halfGrip, bar[1], bar[2]] as Point3,
      tip: [sign * 68, bar[1], bar[2]] as Point3,
    };
  }
  return {
    center,
    pitch,
    progress,
    halfGrip,
    bar,
    left: side(-1),
    right: side(1),
    ...cableDrive("high", -211, pulley, arc(0).bar, bar),
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1550, ease: cosineEase },
    { durationMs: 1950, ease: smoothStep },
  ),
  pose: (t, shape) => ({ straightArm: straightArmPose(t, shape) }),
  track: ({ straightArm }) => straightArm.right.tip,
});
