import { createTorso, lengths, armToGrip, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";

export function crunchPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const floorY = -30;
  const center: Point3 = [0, 0, 0];
  const pitch = -Math.PI / 2;
  // Flex the rib cage while the pelvis and lumbar support stay down.
  const extension = ((-32 * Math.PI) / 180) * progress;
  const trunk = createTorso(center, pitch, shoulderOffset, extension);
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    { name: "Таз", point: trunk.point(0, 0, -30), target: [0, floorY, 0] },
  ];
  function side(sign: Side) {
    const hip = trunk.point(sign * hipOffset, 0, 0);
    const ankle: Point3 = [sign * 32, floorY + 18, 122];
    const knee = solveJoint(hip, ankle, lengths.thigh, lengths.shin, [0, 1, 0]);
    const { clavicle, shoulder } = trunk.shoulderGirdle(sign);
    // Reach alongside the thighs. Slight elbow flexion keeps the arm
    // clear of the torso and avoids the singular straight-arm solution.
    const dx = 62 - shoulderOffset;
    const dy = 21 + 3 * progress;
    const dz = Math.sqrt(
      (lengths.upperArm + lengths.elbowToGrip - 1) ** 2 - dx ** 2 - dy ** 2,
    );
    const grip: Point3 = [sign * 62, shoulder[1] + dy, shoulder[2] + dz];
    contacts.push({
      name: sign === 1 ? "Опора справа" : "Опора слева",
      point: [ankle[0], ankle[1] - 18, ankle[2]],
      target: [sign * 32, floorY, 122],
    });
    return {
      hip,
      knee,
      ankle,
      clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, [sign, -0.35, 0]),
      tip: shoulder,
    };
  }
  return {
    center,
    pitch,
    extension,
    floorY,
    progress,
    left: side(-1),
    right: side(1),
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1350, ease: cosineEase },
    { durationMs: 1850, ease: smoothStep },
  ),
  pose: (t, shape) => ({ crunch: crunchPose(t, shape) }),
  track: ({ crunch }) => crunch.right.tip,
});
