import { createTorso, lengths, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";
import { dumbbell, advance } from "../../equipment/dumbbell";

const floorY = -210;
const stance = 34;
// The foremost point of the slightly turned shoe is the rear support
// once the step lands. Keep the heel up throughout the remaining descent.
const toe = 39.6;
function stepBack(progress: number) {
  const travel = smoothStep(Math.min(1, progress / 0.65));
  const shoeAngle = -1.18 * travel;
  const s = Math.sin(shoeAngle),
    c = Math.cos(shoeAngle);
  const lift = 18 * Math.sin(Math.PI * travel);
  const ankle: Point3 = [
    -stance,
    floorY + 17 * c - toe * s + lift,
    toe - 199 * travel + 17 * s - toe * c,
  ];
  return { ankle, shoeAngle };
}

export function lungePose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 3 - 88 * progress, -74 * progress];
  const pitch = 0.26 * progress;
  const torso = createTorso(center, pitch, shoulderOffset);
  const front: Point3 = [stance, floorY + 17, 0];
  const contacts: { name: string; point: Point3; target: Point3 }[] = (
    [
      [-10, "пятки"],
      [30, "носка"],
    ] as const
  ).map(([z, label]) => ({
    name: "Опора " + label + " справа",
    point: [front[0], front[1] - 17, front[2] + z],
    target: [stance, floorY, z],
  }));
  function side(sign: Side) {
    const hip = torso.point(sign * hipOffset, 0, 0);
    const { ankle, shoeAngle } =
      sign === 1 ? { ankle: front, shoeAngle: 0 } : stepBack(progress);
    const knee = solveJoint(hip, ankle, lengths.thigh, lengths.shin, [
      sign * 0.04,
      0,
      1,
    ]);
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
  pose: (t, shape) => ({ lunge: lungePose(t, shape) }),
  track: ({ lunge }) => lunge.right.tip,
});
