import {
  armToGrip,
  pullBend,
  createTorso,
  lengths,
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

const bar: Point3 = [0, 217, 0];
const hangPitch = -0.045;

export function pullUpPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const halfGrip = shoulderOffset * 1.32;
  // Compute the hang from each model's arm span, just inside full reach.
  const rest = createTorso([0, 0, -5], hangPitch, shoulderOffset);
  const start = pullShoulder(rest, 1, shoulderOffset, 3, 4);
  const reach = lengths.upperArm + lengths.elbowToGrip - 0.15;
  const hangY =
    bar[1] -
    start[1] -
    Math.sqrt(reach ** 2 - (halfGrip - start[0]) ** 2 - start[2] ** 2);
  // Move behind the bar before the crown rises past it. The legs travel
  // with the pelvis without a separate hip impulse.
  const lean = smoothStep(Math.min(1, progress / 0.58));
  const pitch = hangPitch - 0.165 * lean;
  const center: Point3 = [
    0,
    hangY + (bar[1] - 129 - hangY) * progress,
    -5 - 7 * lean,
  ];
  const torso = createTorso(center, pitch, shoulderOffset);
  function side(sign: Side) {
    const { clavicle } = torso.shoulderGirdle(sign);
    const shoulder = pullShoulder(
      torso,
      sign,
      shoulderOffset,
      3 + 9 * progress,
      4 - 7 * progress,
    );
    const grip: Point3 = [sign * halfGrip, bar[1], bar[2]];
    const hip = torso.point(sign * hipOffset, 0, 0);
    const knee: Point3 = [
      sign * 22,
      hip[1] - Math.sqrt(lengths.thigh ** 2 - (22 - hipOffset) ** 2 - 10 ** 2),
      hip[2] + 10,
    ];
    const ankle: Point3 = [
      sign * 18,
      knee[1] - Math.sqrt(lengths.shin ** 2 - 4 ** 2 - 17 ** 2),
      knee[2] - 17,
    ];
    return {
      hip,
      knee,
      ankle,
      shoeAngle: -0.34,
      clavicle,
      shoulder,
      ...armToGrip(shoulder, grip, pullBend(shoulder, grip, sign, 1.65)),
      tip: shoulder,
    };
  }
  const left = side(-1),
    right = side(1);
  const contacts = [left, right].map(({ grip }, i) => ({
    name: i ? "Опора справа" : "Опора слева",
    point: grip,
    target: [i ? halfGrip : -halfGrip, bar[1], bar[2]] as Point3,
  }));
  return {
    station: "high" as const,
    progress,
    center,
    pitch,
    left,
    right,
    bar,
    halfGrip,
    contacts,
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1700, ease: cosineEase },
    { durationMs: 2150, ease: smoothStep },
  ),
  pose: (t, shape) => ({ pullUp: pullUpPose(t, shape) }),
  track: ({ pullUp }) => pullUp.right.tip,
});
