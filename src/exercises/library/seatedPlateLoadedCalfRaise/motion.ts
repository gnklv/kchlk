import { armToGrip, createTorso, lengths, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  createRepetition,
  cosineEase,
  smoothStep,
} from "../../domain/repetition";

export function seatedCalfPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const pitch = 0;
  const torso = createTorso(center, pitch, shoulderOffset);
  const angle = ((12 - 36 * progress) * Math.PI) / 180;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const stance = 38;
  const step: Point3 = [0, -112, 124];
  // Keep the ball of each foot on the step edge as the heel rises.
  const y = step[1] + 17 * c - 26 * s,
    z = step[2] - 17 * s - 26 * c;
  const thighSpan = Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2);
  const [, ky, kz] = solveJoint(
    center,
    [0, y, z],
    thighSpan,
    lengths.shin,
    [0, 1, 1],
  );
  // The thigh pad rides a vertical guide just above the knees.
  const padZ = 80;
  const padY = (ky * padZ) / kz + 18;
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function side(sign: Side) {
    const x = sign * stance;
    const hip = torso.point(sign * hipOffset, 0, 0);
    const knee: Point3 = [x, ky, kz];
    const ankle: Point3 = [x, y, z];
    const heel: Point3 = [x, y - 17 * c - 10 * s, z + 17 * s - 10 * c];
    const grip: Point3 = [sign * 47, padY + 35, padZ];
    const { clavicle, shoulder } = torso.shoulderGirdle(sign);
    const label = sign === 1 ? " справа" : " слева";
    const forefoot: Point3 = [x, step[1], step[2]];
    contacts.push(
      {
        name: "Опора" + label,
        point: [x, ankle[1] - 17 * c + 26 * s, ankle[2] + 17 * s + 26 * c],
        target: forefoot,
      },
      {
        name: "Хват" + label,
        point: grip,
        target: [sign * 47, padY + 35, padZ],
      },
    );
    return {
      hip,
      knee,
      ankle,
      heel,
      forefoot,
      clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, [sign * 0.65, -1, -0.25]),
    };
  }
  return {
    center,
    pitch,
    progress,
    angle,
    step,
    padY,
    padZ,
    contacts,
    left: side(-1),
    right: side(1),
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1400, ease: cosineEase },
    { durationMs: 1800, ease: smoothStep },
  ),
  pose: (t, shape) => ({ seatedCalf: seatedCalfPose(t, shape) }),
  track: ({ seatedCalf }) => seatedCalf.right.heel,
});
