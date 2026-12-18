import { createTorso, lengths, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";
import { dumbbell, advance } from "../../equipment/dumbbell";

import { splitBenchSupport as support } from "../../equipment/dimensions";
const { floorY, padY, padZ } = support;
const stance = 34;
const rearAngle = -2.32;
// Offset from the ankle to the lowest point of the rigid shoe upper at this pitch.
const instep: Point3 = [-8.97, -20.354, -33.954];

export function splitSquatPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, -2 - 78 * progress, -32 - 38 * progress];
  const pitch = 0.09 + 0.23 * progress;
  const torso = createTorso(center, pitch, shoulderOffset);
  const front: Point3 = [stance, floorY + 17, 0];
  const rear: Point3 = [-stance, padY - instep[1], padZ - instep[2]];
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    {
      name: "Опора стопы справа",
      point: [front[0], front[1] - 17, front[2]],
      target: [stance, floorY, 0],
    },
    {
      name: "Опора на скамью слева",
      point: [rear[0] + instep[0], rear[1] + instep[1], rear[2] + instep[2]],
      target: [-stance + instep[0], padY, padZ],
    },
  ];
  function side(sign: Side) {
    const hip = torso.point(sign * hipOffset, 0, 0);
    const ankle = sign === 1 ? front : rear;
    const shoeAngle = sign === 1 ? 0 : rearAngle;
    const knee = solveJoint(
      hip,
      ankle,
      lengths.thigh,
      lengths.shin,
      sign === 1 ? [0.04, 0, 1] : [-0.04, -1, 0],
    );
    const { shoulder, clavicle } = torso.shoulderGirdle(sign);
    const outward = (70 - shoulderOffset) / 2;
    const elbow: Point3 = [
      sign * (shoulderOffset + outward),
      shoulder[1] - Math.sqrt(lengths.upperArm ** 2 - outward ** 2 - 3 ** 2),
      shoulder[2] - 3,
    ];
    const grip: Point3 = [
      sign * 70,
      elbow[1] - Math.sqrt(lengths.elbowToGrip ** 2 - outward ** 2 - 6 ** 2),
      elbow[2] + 6,
    ];
    const axis: Point3 = [0, 0, 1];
    const weight = dumbbell(grip, axis);
    const { frontPlate: a, rearPlate: b } = weight;
    contacts.push({
      name: sign === 1 ? "Хват справа" : "Хват слева",
      point: grip,
      target: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    });
    return {
      hip,
      knee,
      ankle,
      shoeAngle,
      shoulder,
      clavicle,
      elbow,
      ...weight,
      tip: advance(grip, axis, 25),
    };
  }
  return {
    center,
    pitch,
    progress,
    floorY,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 2050, ease: cosineEase },
    { durationMs: 1800, ease: smoothStep },
  ),
  pose: (t, shape) => ({ splitSquat: splitSquatPose(t, shape) }),
  track: ({ splitSquat }) => splitSquat.right.tip,
});
