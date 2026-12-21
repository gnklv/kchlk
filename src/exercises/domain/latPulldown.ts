import { seatedPull } from "../families/seatedCablePull";
import { pulldownPulley } from "../equipment/dimensions";
import {
  createTorso,
  pullBend,
  pullShoulder,
  lengths,
  type Side,
} from "./body";
import type { Point3 } from "./geometry";
import { cosineEase, createRepetition, smoothStep } from "./repetition";

export const latPulldownRepetition = createRepetition(
  { durationMs: 1800, ease: cosineEase },
  { durationMs: 2300, ease: smoothStep },
);
export { pulldownPulley };
export function getLatPulldownPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const pitch = -0.2;
  // Illustrative thoracic extension, with a quiet start and finish.
  const extension = ((2.5 * Math.PI) / 180) * smoothStep(progress);
  const rest = createTorso(center, pitch, shoulderOffset);
  const trunk = createTorso(center, pitch, shoulderOffset, extension);
  const halfGrip = 1.5 * shoulderOffset;
  const floorY = -lengths.shin - 17;
  const kneeX = 34;
  const kneeZ = Math.sqrt(lengths.thigh ** 2 - (kneeX - hipOffset) ** 2);
  // Rotate the shoulder around the clavicle's medial end as the elbows lower.
  function shoulderAt(frame: typeof trunk, sign: Side, t: number) {
    const drop = 3 + 8 * t,
      forward = 4 - 7 * t;
    return pullShoulder(frame, sign, shoulderOffset, drop, forward);
  }
  const top = shoulderAt(rest, 1, 0);
  const reach = lengths.upperArm + lengths.elbowToGrip - 0.35;
  const topY =
    top[1] +
    Math.sqrt(reach ** 2 - (halfGrip - top[0]) ** 2 - (30 - top[2]) ** 2);
  // Carry the contact area with the chest while preserving the overhead reach.
  const target = trunk.point(0, 109, 35.5);
  const bar: Point3 = [
    0,
    topY + (target[1] - topY) * progress,
    30 + (target[2] - 30) * progress,
  ];
  return seatedPull({
    station: "high",
    progress,
    pitch,
    extension,
    floorY,
    bar,
    start: [0, topY, 30],
    pulley: pulldownPulley,
    halfGrip,
    hipOffset,
    trunk,
    side: (sign) => ({
      shoulder: shoulderAt(trunk, sign, progress),
      knee: [sign * kneeX, 0, kneeZ],
      ankle: [sign * kneeX, -lengths.shin, kneeZ],
      bend: pullBend(
        shoulderAt(trunk, sign, progress),
        [sign * halfGrip, bar[1], bar[2]],
        sign,
        1.65,
      ),
      tip: [sign * 110, bar[1] - 9, bar[2]],
    }),
  });
}
