import { smoothStep } from "../../domain/repetition";
import { rowRepetition } from "../../families/freeRow";
import {
  armToGrip,
  createTorso,
  pullShoulder,
  lengths,
  type Side,
} from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";

import { floorY } from "../../families/barbellHinge";

export function bentOverRowPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const pitch = Math.PI / 3,
    halfGrip = 68;
  const kneeY = floorY + 17 + Math.sqrt(lengths.shin ** 2 - 10 ** 2);
  const hipY =
    kneeY + Math.sqrt(lengths.thigh ** 2 - (32 - hipOffset) ** 2 - 54 ** 2);
  const center: Point3 = [0, hipY, -44];
  const torso = createTorso(center, pitch, shoulderOffset);
  // Begin just inside full reach and pull toward the upper abdomen.
  const start = pullShoulder(torso, 1, shoulderOffset, 11, 7);
  const startY =
    start[1] -
    Math.sqrt(
      (lengths.upperArm + lengths.elbowToGrip - 0.35) ** 2 -
        (halfGrip - start[0]) ** 2,
    );
  const target = torso.point(0, 56, 32);
  const y = startY + (target[1] - startY) * progress;
  const z = start[2] + (target[2] - start[2]) * smoothStep(progress);
  const bar: Point3 = [0, y, z];
  function side(sign: Side) {
    const { clavicle } = torso.shoulderGirdle(sign);
    const shoulder = pullShoulder(
      torso,
      sign,
      shoulderOffset,
      11,
      7 - 13 * progress,
    );
    const onBar = (x: number): Point3 => [sign * x, y, z];
    return {
      hip: torso.point(sign * hipOffset, 0, 0),
      knee: [sign * 32, kneeY, 10] as Point3,
      ankle: [sign * 32, floorY + 17, 0] as Point3,
      clavicle,
      shoulder,
      ...armToGrip(shoulder, onBar(halfGrip), [sign * 0.24, 0, -1]),
      plate: onBar(139),
      tip: onBar(166),
    };
  }
  return {
    kind: "barbell" as const,
    center,
    pitch,
    progress,
    bar,
    halfGrip,
    floorY,
    left: side(-1),
    right: side(1),
  };
}
export default defineMovement({
  repetition: rowRepetition,
  pose: (t, shape) => ({ freeRow: bentOverRowPose(t, shape) }),
  track: ({ freeRow }) => freeRow.right.tip,
});
