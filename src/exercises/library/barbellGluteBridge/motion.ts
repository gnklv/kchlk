import { armToGrip, createTorso, lengths, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";

export function bridgePose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const floorY = -30,
    stance = 36,
    halfGrip = 72;
  const thighSpan = Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2);
  // At lockout the shin is vertical and the thigh continues the trunk line.
  const span = lengths.torso + thighSpan;
  const top = Math.asin((lengths.shin + floorY + 17) / span);
  const lift = progress * top;
  const pitch = -Math.PI / 2 - lift;
  const center: Point3 = [
    0,
    lengths.torso * Math.sin(lift),
    lengths.torso * (Math.cos(lift) - 1),
  ];
  const trunk = createTorso(center, pitch, shoulderOffset);
  const bar = trunk.point(0, 4, 37);
  const footZ = span * Math.cos(top) - lengths.torso;
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    {
      name: "Плечевой пояс",
      point: trunk.point(0, lengths.torso, 0),
      target: [0, 0, -lengths.torso],
    },
  ];
  function side(sign: Side) {
    const hip = trunk.point(sign * hipOffset, 0, 0);
    const ankle: Point3 = [sign * stance, floorY + 17, footZ];
    const knee = solveJoint(
      [ankle[0], hip[1], hip[2]],
      ankle,
      thighSpan,
      lengths.shin,
      [0, 1, 0],
    );
    const onBar = (x: number): Point3 => [sign * x, bar[1], bar[2]];
    const { clavicle, shoulder } = trunk.shoulderGirdle(sign);
    const arm = armToGrip(shoulder, onBar(halfGrip), [sign, 0.1, 0]);
    const suffix = sign === 1 ? " справа" : " слева";
    contacts.push(
      {
        name: "Опора" + suffix,
        point: ankle,
        target: [sign * stance, floorY + 17, footZ],
      },
      { name: "Хват" + suffix, point: arm.grip, target: onBar(halfGrip) },
    );
    return {
      hip,
      knee,
      ankle,
      clavicle,
      shoulder,
      ...arm,
      plate: onBar(139),
      tip: onBar(166),
    };
  }
  return {
    center,
    pitch,
    progress,
    bar,
    halfGrip,
    floorY,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1450, ease: smoothStep },
    { durationMs: 1850, ease: cosineEase },
  ),
  pose: (progress, shape) => ({ bridge: bridgePose(progress, shape) }),
  track: ({ bridge }) => bridge.right.tip,
});
