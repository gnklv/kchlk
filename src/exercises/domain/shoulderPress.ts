import { createTorso, lengths, type Side, type standingLeg } from "./body";
import type { Point3 } from "./geometry";
import { cosineEase, createRepetition, smoothStep } from "./repetition";
import { advance, dumbbell } from "../equipment/dumbbell";

export const shoulderPressRepetition = createRepetition(
  { durationMs: 1750, ease: smoothStep },
  { durationMs: 2200, ease: cosineEase },
);
const rad = Math.PI / 180;

export function bilateralShoulderPress(
  progress: number,
  shoulderOffset: number,
  legs: (side: Side) => ReturnType<typeof standingLeg>,
) {
  const center: Point3 = [0, 0, 0];
  const torso = createTorso(center, 0, shoulderOffset);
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
      ...legs(sign),
      clavicle,
      shoulder,
      elbow,
      ...dumbbell(grip, axis),
    };
  }
  return { center, pitch: 0, progress, left: side(-1), right: side(1) };
}
