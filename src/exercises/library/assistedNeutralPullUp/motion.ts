import {
  createTorso,
  lengths,
  armToGrip,
  pullShoulder,
  type Side,
} from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";

export function assistedPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const halfGrip = 50;
  const handleY = 217;
  const hang = createTorso([0, 0, -8], -0.05, shoulderOffset);
  const start = pullShoulder(hang, 1, shoulderOffset, 3, 4);
  const reach = lengths.upperArm + lengths.elbowToGrip - 0.2;
  const bottom =
    handleY -
    start[1] -
    Math.sqrt(reach ** 2 - (halfGrip - start[0]) ** 2 - start[2] ** 2);
  const pitch = -0.05 - 0.23 * smoothStep(progress);
  const center: Point3 = [0, bottom + (handleY - 129 - bottom) * progress, -8];
  const trunk = createTorso(center, pitch, shoulderOffset);
  // The knee carriage has one vertical degree of freedom. Its counterweight
  // travels the same distance in the opposite direction.
  const padY = center[1] - Math.sqrt(lengths.thigh ** 2 - 14 ** 2) - 14;
  const counterY = 34 - (center[1] - bottom);
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function side(sign: Side) {
    const { clavicle } = trunk.shoulderGirdle(sign);
    const shoulder = pullShoulder(
      trunk,
      sign,
      shoulderOffset,
      3 + 9 * progress,
      4 - 7 * progress,
    );
    const grip: Point3 = [sign * halfGrip, handleY, 0];
    // The neutral grip lets the elbow travel forward and then down.
    // Keep the bend perpendicular to the shoulder–handle line in profile.
    const dy = grip[1] - shoulder[1];
    const dz = grip[2] - shoulder[2];
    const outward = 0.24 * Math.hypot(dy, dz);
    const hip = trunk.point(sign * hipOffset, 0, 0);
    const knee: Point3 = [
      hip[0],
      hip[1] - Math.sqrt(lengths.thigh ** 2 - 14 ** 2),
      hip[2] + 14,
    ];
    const ankle: Point3 = [
      hip[0],
      knee[1] + 6,
      knee[2] - Math.sqrt(lengths.shin ** 2 - 6 ** 2),
    ];
    const suffix = sign === 1 ? " справа" : " слева";
    contacts.push(
      {
        name: "Опора" + suffix,
        point: grip,
        target: [sign * halfGrip, handleY, 0],
      },
      {
        name: "Колено" + suffix,
        point: [knee[0], knee[1] - 14, knee[2]],
        target: [hip[0], padY, 6],
      },
    );
    return {
      clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, [sign * outward, -dz, dy]),
      axis: [0, 0, 1] as Point3,
      hip,
      knee,
      ankle,
      tip: shoulder,
    };
  }
  return {
    station: "high" as const,
    center,
    pitch,
    halfGrip,
    handleY,
    padY,
    counterY,
    progress,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1700, ease: cosineEase },
    { durationMs: 2100, ease: smoothStep },
  ),
  pose: (t, shape) => ({ assisted: assistedPose(t, shape) }),
  track: ({ assisted }) => assisted.right.tip,
});
