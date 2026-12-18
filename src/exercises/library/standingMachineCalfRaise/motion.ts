import { createTorso, lengths, armToGrip, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
export const step = { y: -219, z: 26, radius: 8 };
export function calfRaisePose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  // The sole stays tangent to a fixed rounded step. Rotate the shoe around
  // its ball, then solve the small body tilt imposed by a vertical carriage.
  const angle = ((14 - 45 * progress) * Math.PI) / 180;
  const c = Math.cos(angle),
    s = Math.sin(angle);
  const ankleY = step.y + (step.radius + 17) * c - 26 * s;
  const ankleZ = step.z - (step.radius + 17) * s - 26 * c;
  const shin = Math.sqrt(lengths.shin ** 2 - 9 ** 2 - 4 ** 2);
  const thigh = Math.sqrt(lengths.thigh ** 2 - (32 - hipOffset) ** 2 - 4 ** 2);
  const pitch = Math.asin((18 - ankleZ) / (shin + thigh + lengths.torso));
  const cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const center: Point3 = [
    0,
    ankleY + (shin + thigh) * cp,
    ankleZ + (shin + thigh) * sp,
  ];
  const torso = createTorso(center, pitch, shoulderOffset);
  const padY = center[1] + lengths.torso * cp + 14;
  const contacts: { name: string; point: Point3; target: Point3 }[] = [];
  function side(sign: Side) {
    const { shoulder, clavicle } = torso.shoulderGirdle(sign);
    const x = sign * 41;
    const knee: Point3 = [
      sign * 32,
      ankleY + shin * cp - 4 * sp,
      ankleZ + shin * sp + 4 * cp,
    ];
    const ankle: Point3 = [x, ankleY, ankleZ];
    function shoePoint(z: number): Point3 {
      return [x, ankleY - 17 * c + z * s, ankleZ + 17 * s + z * c];
    }
    const forefoot = shoePoint(26);
    const heel = shoePoint(-10);
    const pad: Point3 = [sign * shoulderOffset, padY, 18];
    const grip: Point3 = [sign * 56, padY - 16, 81];
    const label = sign === 1 ? "справа" : "слева";
    contacts.push(
      {
        name: "Опора " + label,
        point: forefoot,
        target: [x, step.y + step.radius * c, step.z - step.radius * s],
      },
      {
        name: "Плечо " + label,
        point: [shoulder[0], shoulder[1] + 14, shoulder[2]],
        target: pad,
      },
    );
    return {
      hip: torso.point(sign * hipOffset, 0, 0),
      knee,
      ankle,
      forefoot,
      heel,
      pad,
      shoulder,
      clavicle,
      ...armToGrip(shoulder, grip, [sign * 0.42, -1, 0]),
    };
  }
  return {
    step,
    progress,
    center,
    pitch,
    angle,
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
  pose: (t, shape) => ({ calfRaise: calfRaisePose(t, shape) }),
  track: ({ calfRaise }) => calfRaise.right.heel,
});
