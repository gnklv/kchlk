import { createTorso, lengths, standingLeg, type Side } from "./body";
import type { Point3 } from "./geometry";
import { cosineEase, createRepetition, smoothStep } from "./repetition";

export const dumbbellLateralRaiseRepetition = createRepetition(
  { durationMs: 1800, ease: cosineEase },
  { durationMs: 2200, ease: smoothStep },
);

const rad = Math.PI / 180;
const bend = 12 * rad;

function advance(start: Point3, direction: Point3, distance: number): Point3 {
  return [
    start[0] + direction[0] * distance,
    start[1] + direction[1] * distance,
    start[2] + direction[2] * distance,
  ];
}

export function getDumbbellLateralRaisePose(
  progress: number,
  {
    hipOffset,
    shoulderOffset,
    thighRadius,
  }: { hipOffset: number; shoulderOffset: number; thighRadius: number },
) {
  const center: Point3 = [0, 0, 0];
  const torso = createTorso(center, 0, shoulderOffset);
  // Start beside the thigh with room for a plate and the oblique handle.
  const startX = hipOffset + thighRadius + 23;
  const reach = lengths.upperArm + lengths.elbowToGrip * Math.cos(bend);
  const start = Math.asin((startX - shoulderOffset) / reach);
  const elevation = start + (Math.PI / 2 - start) * progress;
  const sweep = 20 * rad * Math.sin((progress * Math.PI) / 2);

  // Let the outer end of the clavicle rise without lengthening the bone.
  const drop = 11 - 7 * smoothStep(progress);
  const span = Math.sqrt((shoulderOffset - 10) ** 2 + 11 ** 2 - drop ** 2);
  function side(sign: Side) {
    const { clavicle } = torso.shoulderGirdle(sign);
    const shoulder: Point3 = [sign * (10 + span), clavicle[1] - drop, 0];
    const upper: Point3 = [
      sign * Math.sin(elevation) * Math.cos(sweep),
      -Math.cos(elevation),
      Math.sin(elevation) * Math.sin(sweep),
    ];
    // Rotate the forearm and handle together in an orthonormal basis.
    // The small elbow bend points forward, keeping the wrist neutral.
    const forward: Point3 = [-sign * Math.sin(sweep), 0, Math.cos(sweep)];
    const rotate = (i: 0 | 1 | 2, angle: number) =>
      upper[i] * Math.cos(angle) + forward[i] * Math.sin(angle);
    const forearm: Point3 = [rotate(0, bend), rotate(1, bend), rotate(2, bend)];
    const axis: Point3 = [
      rotate(0, bend + Math.PI / 2),
      rotate(1, bend + Math.PI / 2),
      rotate(2, bend + Math.PI / 2),
    ];
    const elbow = advance(shoulder, upper, lengths.upperArm);
    const grip = advance(elbow, forearm, lengths.elbowToGrip);
    return {
      ...standingLeg(sign, hipOffset),
      clavicle,
      shoulder,
      elbow,
      grip,
      axis,
      frontPlate: advance(grip, axis, 20),
      rearPlate: advance(grip, axis, -20),
    };
  }
  return { center, pitch: 0, progress, left: side(-1), right: side(1) };
}
