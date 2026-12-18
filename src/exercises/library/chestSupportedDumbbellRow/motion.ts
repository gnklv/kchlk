import {
  createTorso,
  pullShoulder,
  lengths,
  type Side,
} from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";

import { proneSupport, padPoint } from "../../equipment/proneSupport";
import { rowArm, rowRepetition } from "../../families/freeRow";

export function supportedRowPose(
  progress: number,
  {
    hipOffset,
    shoulderOffset,
    benchChestDepth,
  }: { hipOffset: number; shoulderOffset: number; benchChestDepth: number },
) {
  const { floorY, pitch, depth } = proneSupport;
  // Move the body along the pad normal, leaving the machine fixed.
  // The fullest point is slightly above the flat press contact line.
  const chestDepth = benchChestDepth + 0.6;
  const shift = (chestDepth - depth) * Math.SQRT1_2;
  const center: Point3 = [0, shift, -shift];
  const torso = createTorso(center, pitch, shoulderOffset);
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    {
      name: "Грудь",
      point: torso.point(0, 89, chestDepth),
      target: padPoint(89),
    },
  ];
  function side(sign: Side) {
    const hip = torso.point(sign * hipOffset, 0, 0);
    const ankle: Point3 = [sign * 50, floorY + 18, -101];
    const knee = solveJoint(hip, ankle, lengths.thigh, lengths.shin, [
      sign * 0.45,
      0,
      1,
    ]);
    const { clavicle } = torso.shoulderGirdle(sign);
    const shoulder = pullShoulder(
      torso,
      sign,
      shoulderOffset,
      11,
      6 - 11 * progress,
    );
    const arm = rowArm(shoulder, sign, progress, pitch);
    const { frontPlate: a, rearPlate: b } = arm;
    const suffix = sign === 1 ? " справа" : " слева";
    contacts.push(
      {
        name: "Опора" + suffix,
        point: [ankle[0], ankle[1] - 18, ankle[2]],
        target: [sign * 50, floorY, -101],
      },
      {
        name: "Хват" + suffix,
        point: arm.grip,
        target: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      },
    );
    return { hip, knee, ankle, clavicle, shoulder, ...arm };
  }
  return {
    kind: "supported" as const,
    center,
    pitch,
    progress,
    left: side(-1),
    right: side(1),
    floorY,
    contacts,
  };
}

export default defineMovement({
  repetition: rowRepetition,
  pose: (t, shape) => ({ freeRow: supportedRowPose(t, shape) }),
  track: ({ freeRow }) => freeRow.right.tip,
});
