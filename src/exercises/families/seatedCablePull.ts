import { armToGrip, createTorso, lengths, type Side } from "../domain/body";
import type { Point3 } from "../domain/geometry";
import { defineMovement } from "../domain/defineMovement";
import type { createRepetition } from "../domain/repetition";

export type SeatedShape = { hipOffset: number; shoulderOffset: number };
type Torso = ReturnType<typeof createTorso>;
export function cableShoulder(
  frame: Torso,
  sign: Side,
  shoulderOffset: number,
  drop: number,
  forward: number,
) {
  const span = Math.sqrt(
    (shoulderOffset - 10) ** 2 + 11 ** 2 - drop ** 2 - forward ** 2,
  );
  return frame.point(sign * (10 + span), lengths.torso + 11 - drop, forward);
}
type Setup = {
  station: "high" | "low";
  progress: number;
  pitch: number;
  extension: number;
  floorY: number;
  bar: Point3;
  start: Point3;
  pulley: Point3;
  halfGrip: number;
  hipOffset: number;
  trunk: Torso;
  side: (sign: Side) => {
    shoulder: Point3;
    knee: Point3;
    ankle: Point3;
    tip: Point3;
    bend: Point3;
  };
};
// Both stations use one taut cable and a 1:1 stack. The bar origin is
// midway between the hands. The low handle clips ahead of that origin.
export function seatedPull({
  station,
  progress,
  pitch,
  extension,
  floorY,
  bar,
  start,
  pulley,
  halfGrip,
  hipOffset,
  trunk,
  side,
}: Setup) {
  const clip = ([, y, z]: Point3): Point3 => [
    0,
    y,
    z + (station === "low" ? 15 : 0),
  ];
  const length = (point: Point3) =>
    Math.hypot(pulley[1] - point[1], pulley[2] - point[2]);
  const attachment = clip(bar);
  function solve(sign: Side) {
    const { shoulder, knee, ankle, tip, bend } = side(sign);
    const grip: Point3 = [sign * halfGrip, bar[1], bar[2]];
    return {
      hip: trunk.point(sign * hipOffset, 0, 0),
      knee,
      ankle,
      clavicle: trunk.shoulderGirdle(sign).clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, bend),
      tip,
    };
  }
  return {
    station,
    progress,
    center: trunk.point(0, 0, 0),
    pitch,
    extension,
    bar,
    halfGrip,
    floorY,
    pulley,
    attachment,
    stackLift: length(attachment) - length(clip(start)),
    left: solve(-1),
    right: solve(1),
  };
}
export type CablePose = ReturnType<typeof seatedPull>;
export function cableMovement(
  repetition: ReturnType<typeof createRepetition>,
  solve: (t: number, shape: SeatedShape) => CablePose,
) {
  return defineMovement({
    repetition,
    pose: (t, shape) => ({ cablePull: solve(t, shape) }),
    track: ({ cablePull }) => cablePull.right.tip,
  });
}
