import {
  cableMovement,
  seatedPull,
  type SeatedShape,
} from "../../families/seatedCablePull";
import {
  createTorso,
  pullShoulder,
  lengths,
  type Side,
} from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";

export function rowPose(
  progress: number,
  { hipOffset, shoulderOffset }: SeatedShape,
) {
  const pitch = -0.055;
  const trunk = createTorso([0, 0, 0], pitch, shoulderOffset);
  const halfGrip = 17;
  const shoulderAt = (sign: Side, t: number) =>
    pullShoulder(trunk, sign, shoulderOffset, 10 + 2 * t, 13 - 20 * t);
  const shoulder = shoulderAt(1, 0);
  const startY = 72;
  const startZ =
    shoulder[2] +
    Math.sqrt(
      (lengths.upperArm + lengths.elbowToGrip - 0.6) ** 2 -
        (shoulder[0] - halfGrip) ** 2 -
        (shoulder[1] - startY) ** 2,
    );
  const bar: Point3 = [
    0,
    startY - 17 * progress,
    startZ + (37 - startZ) * progress,
  ];
  const legX = 32;
  const kneeY = 12;
  const kneeZ = Math.sqrt(
    lengths.thigh ** 2 - (legX - hipOffset) ** 2 - kneeY ** 2,
  );
  const ankleY = -36;
  const ankleZ = kneeZ + Math.sqrt(lengths.shin ** 2 - (kneeY - ankleY) ** 2);
  return seatedPull({
    station: "low",
    progress,
    pitch,
    extension: 0,
    floorY: -93,
    bar,
    start: [0, startY, startZ],
    pulley: [0, 26, 244],
    halfGrip,
    hipOffset,
    trunk,
    side: (sign) => ({
      shoulder: shoulderAt(sign, progress),
      knee: [sign * legX, kneeY, kneeZ],
      ankle: [sign * legX, ankleY, ankleZ],
      bend: [sign * 0.48, -1, -0.6],
      tip: [sign * halfGrip, bar[1] + 13, bar[2]],
    }),
  });
}
export default cableMovement(
  createRepetition(
    { durationMs: 1700, ease: cosineEase },
    { durationMs: 2200, ease: smoothStep },
  ),
  rowPose,
);
