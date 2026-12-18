import {
  createTorso,
  lengths,
  pullShoulder,
  standingLeg,
  type Side,
} from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { cableDrive } from "../../equipment/cable";
import { advance } from "../../equipment/dumbbell";

const pulley: Point3 = [0, -178, -232];
const branch = 66;

export function ropeExtensionPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const pitch = 0.17;
  const trunk = createTorso(center, pitch, shoulderOffset);
  const shoulder = pullShoulder(trunk, 1, shoulderOffset, 3, 3);
  const elbowX = 43;
  const elbowZ = shoulder[2] - 6;
  const elbowY =
    shoulder[1] +
    Math.sqrt(
      lengths.upperArm ** 2 -
        (elbowX - shoulder[0]) ** 2 -
        (elbowZ - shoulder[2]) ** 2,
    );
  function ropeAt(t: number) {
    const angle = ((-114 + 102 * t) * Math.PI) / 180;
    const x = 32 + 11 * t;
    const radius = Math.sqrt(lengths.elbowToGrip ** 2 - (x - elbowX) ** 2);
    const y = elbowY + radius * Math.cos(angle);
    const z = elbowZ + radius * Math.sin(angle);
    // Symmetric rope tension places the junction on the line from the pulley to the grip midpoint.
    const dy = pulley[1] - y,
      dz = pulley[2] - z;
    const ratio = Math.sqrt(branch ** 2 - x ** 2) / Math.hypot(dy, dz);
    const attachment: Point3 = [0, y + ratio * dy, z + ratio * dz];
    return { x, y, z, attachment };
  }
  const { x, y, z, attachment } = ropeAt(progress);
  function side(sign: Side) {
    const { clavicle } = trunk.shoulderGirdle(sign);
    const axis: Point3 = [
      (sign * x) / branch,
      (y - attachment[1]) / branch,
      (z - attachment[2]) / branch,
    ];
    return {
      ...standingLeg(sign, hipOffset),
      clavicle,
      shoulder: pullShoulder(trunk, sign, shoulderOffset, 3, 3),
      elbow: [sign * elbowX, elbowY, elbowZ] as Point3,
      grip: [sign * x, y, z] as Point3,
      axis,
    };
  }
  const left = side(-1),
    right = side(1);
  const contacts = [
    {
      name: "Опора слева",
      point: left.ankle,
      target: standingLeg(-1, hipOffset).ankle,
    },
    {
      name: "Опора справа",
      point: right.ankle,
      target: standingLeg(1, hipOffset).ankle,
    },
    {
      name: "Хват слева",
      point: left.grip,
      target: advance(attachment, left.axis, branch),
    },
    {
      name: "Хват справа",
      point: right.grip,
      target: advance(attachment, right.axis, branch),
    },
  ];
  return {
    center,
    pitch,
    progress,
    left,
    right,
    contacts,
    branch,
    ...cableDrive("low", -211, pulley, ropeAt(0).attachment, attachment),
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1450, ease: smoothStep },
    { durationMs: 1900, ease: cosineEase },
  ),
  pose: (t, shape) => ({ ropeExtension: ropeExtensionPose(t, shape) }),
  track: ({ ropeExtension }) => ropeExtension.right.grip,
});
