import { cosineEase, createRepetition, smoothStep } from "../domain/repetition";
import { lengths, type Side } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import { dumbbell, advance } from "../equipment/dumbbell";

// Keep the forearm close to vertical while the elbow sweeps behind the ribs.
// Both supported variants use the same neutral grip in world coordinates.
export function rowArm(
  shoulder: Point3,
  sign: Side,
  progress: number,
  pitch: number,
) {
  const lateral = 9 + 10 * progress;
  const sweep = 0.05 + (pitch + 0.32) * progress;
  const radius = Math.sqrt(lengths.upperArm ** 2 - lateral ** 2);
  const elbow: Point3 = [
    shoulder[0] + sign * lateral,
    shoulder[1] - radius * Math.cos(sweep),
    shoulder[2] - radius * Math.sin(sweep),
  ];
  const forward = 3 + 10 * progress;
  const outward = 9 - progress;
  const grip: Point3 = [
    elbow[0] + sign * outward,
    elbow[1] -
      Math.sqrt(lengths.elbowToGrip ** 2 - forward ** 2 - outward ** 2),
    elbow[2] + forward,
  ];
  const axis: Point3 = [0, 0, 1];
  return { elbow, ...dumbbell(grip, axis), tip: advance(grip, axis, 25) };
}

export const rowRepetition = createRepetition(
  { durationMs: 1550, ease: cosineEase },
  { durationMs: 2050, ease: smoothStep },
);
