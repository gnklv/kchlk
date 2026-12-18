import { pulldownPulley } from "../equipment/dimensions";
import { armToGrip, createTorso, lengths, type Side } from "./body";
import type { Point3 } from "./geometry";
import { cosineEase, createRepetition, smoothStep } from "./repetition";

export const latPulldownRepetition = createRepetition(
  { durationMs: 1800, ease: cosineEase },
  { durationMs: 2300, ease: smoothStep },
);
export { pulldownPulley };
const cableLength = (bar: Point3) =>
  Math.hypot(pulldownPulley[1] - bar[1], pulldownPulley[2] - bar[2]);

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
    const span = Math.sqrt(
      (shoulderOffset - 10) ** 2 + 11 ** 2 - drop ** 2 - forward ** 2,
    );
    return frame.point(sign * (10 + span), lengths.torso + 11 - drop, forward);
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
  function side(sign: Side) {
    const shoulder = shoulderAt(trunk, sign, progress);
    const grip: Point3 = [sign * halfGrip, bar[1], bar[2]];
    const bend: Point3 = [sign, -0.3 - 2.2 * progress, 0.47 - 0.24 * progress];
    return {
      hip: trunk.point(sign * hipOffset, 0, 0),
      knee: [sign * kneeX, 0, kneeZ] as Point3,
      ankle: [sign * kneeX, -lengths.shin, kneeZ] as Point3,
      clavicle: trunk.shoulderGirdle(sign).clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, bend),
      tip: [sign * 110, bar[1] - 9, bar[2]] as Point3,
    };
  }
  // A fixed pulley redirects the cable with a 1:1 travel ratio.
  const stackLift = cableLength(bar) - cableLength([0, topY, 30]);
  return {
    progress,
    center,
    pitch,
    extension,
    bar,
    halfGrip,
    floorY,
    stackLift,
    left: side(-1),
    right: side(1),
  };
}
