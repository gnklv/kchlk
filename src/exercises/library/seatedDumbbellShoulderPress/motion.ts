import { createTorso, lengths, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { advance, dumbbell } from "../../equipment/dumbbell";
import { uprightBench } from "../../equipment/dimensions";

const rad = Math.PI / 180;
export function shoulderPressPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const torso = createTorso(center, 0, shoulderOffset);
  const stance = 43;
  const kneeZ = Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2);
  // Elevate the clavicle while keeping its length and the trunk fixed.
  const drop = 9 - 12 * smoothStep(progress);
  const span = Math.sqrt((shoulderOffset - 10) ** 2 + 11 ** 2 - drop ** 2);
  const sweep = 23 * rad;
  const elevation = (-32 + 118 * progress) * rad;
  const inward = 7 * rad * Math.sin(Math.PI * progress);
  function side(sign: Side) {
    const { clavicle } = torso.shoulderGirdle(sign);
    const shoulder: Point3 = [sign * (10 + span), clavicle[1] - drop, 0];
    const plane = (angle: number): Point3 => [
      sign * Math.cos(sweep) * Math.cos(angle),
      Math.sin(angle),
      Math.sin(sweep) * Math.cos(angle),
    ];
    const elbow = advance(shoulder, plane(elevation), lengths.upperArm);
    const grip = advance(
      elbow,
      plane(Math.PI / 2 + inward),
      lengths.elbowToGrip,
    );
    // The handle stays perpendicular to the forearm throughout the press.
    const tilt = Math.atan(Math.cos(sweep) * Math.tan(inward));
    const axis: Point3 = [sign * Math.cos(tilt), Math.sin(tilt), 0];
    return {
      hip: torso.point(sign * hipOffset, 0, 0),
      knee: [sign * stance, 0, kneeZ] as Point3,
      ankle: [sign * stance, uprightBench.floorY + 17, kneeZ] as Point3,
      clavicle,
      shoulder,
      elbow,
      ...dumbbell(grip, axis),
    };
  }
  return { center, pitch: 0, progress, left: side(-1), right: side(1) };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1750, ease: smoothStep },
    { durationMs: 2200, ease: cosineEase },
  ),
  pose: (t, shape) => ({ press: shoulderPressPose(t, shape) }),
  track: ({ press }) => press.right.grip,
});
