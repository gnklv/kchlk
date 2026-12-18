import {
  createTorso,
  pullShoulder,
  armToGrip,
  lengths,
} from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";

import { rowArm, rowRepetition } from "../../families/freeRow";

export function singleRowPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const floorY = -198;
  const padY = -115;
  // A hand under the shoulder, with a small reserve before elbow lockout.
  const wristY = padY + 9;
  const pitch = Math.acos(
    (wristY + lengths.upperArm + lengths.elbowToGrip - 1) / lengths.torso,
  );
  const trunk = createTorso(center, pitch, shoulderOffset);
  const support = trunk.shoulderGirdle(-1);
  const wrist: Point3 = [-shoulderOffset, wristY, support.shoulder[2]];
  const knee: Point3 = [-hipOffset, -lengths.thigh, 0];
  const shoeAngle = -Math.PI / 2 - 0.08;
  const left = {
    hip: trunk.point(-hipOffset, 0, 0),
    knee,
    ankle: [
      knee[0],
      knee[1] - lengths.shin * Math.cos(shoeAngle),
      lengths.shin * Math.sin(shoeAngle),
    ] as Point3,
    shoeAngle,
    ...support,
    ...armToGrip(support.shoulder, wrist, [-0.5, 0, -1]),
  };
  const hip = trunk.point(hipOffset, 0, 0);
  const ankle: Point3 = [53, floorY + 18, -59];
  const { clavicle } = trunk.shoulderGirdle(1);
  const shoulder = pullShoulder(
    trunk,
    1,
    shoulderOffset,
    11,
    6 - 11 * progress,
  );
  const right = {
    hip,
    ankle,
    knee: solveJoint(hip, ankle, lengths.thigh, lengths.shin, [0.1, 0, 1]),
    clavicle,
    shoulder,
    ...rowArm(shoulder, 1, progress, pitch),
  };
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    {
      name: "Опора слева",
      point: [knee[0], knee[1] - 14, knee[2]],
      target: [-hipOffset, padY, 0],
    },
    {
      name: "Опора справа",
      point: [ankle[0], ankle[1] - 18, ankle[2]],
      target: [53, floorY, -59],
    },
    {
      name: "Ладонь слева",
      point: [wrist[0], wrist[1] - 9, wrist[2]],
      target: [support.shoulder[0], padY, support.shoulder[2]],
    },
    {
      name: "Хват справа",
      point: right.grip,
      target: [
        (right.frontPlate[0] + right.rearPlate[0]) / 2,
        (right.frontPlate[1] + right.rearPlate[1]) / 2,
        (right.frontPlate[2] + right.rearPlate[2]) / 2,
      ],
    },
  ];
  return {
    kind: "single" as const,
    center,
    pitch,
    progress,
    left,
    right,
    floorY,
    contacts,
  };
}
export default defineMovement({
  repetition: rowRepetition,
  pose: (t, shape) => ({ freeRow: singleRowPose(t, shape) }),
  track: ({ freeRow }) => freeRow.right.tip,
});
