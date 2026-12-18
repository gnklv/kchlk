import { createTorso, lengths, armToGrip, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { leverPoint, legStation } from "../../equipment/lever";

export function legExtensionPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const center: Point3 = [0, 0, 0];
  const trunk = createTorso(center, 0, shoulderOffset);
  const {
    stance,
    armLength,
    shinDepth,
    rollerRadius,
    handleX,
    handleY,
    handleZ,
  } = legStation;
  const pivot: Point3 = [
    0,
    0,
    Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2),
  ];
  const angle = (progress * 85 * Math.PI) / 180;
  const roller = leverPoint(pivot, angle, armLength, shinDepth + rollerRadius);
  function side(sign: Side) {
    const { shoulder, clavicle } = trunk.shoulderGirdle(sign);
    const knee: Point3 = [sign * stance, pivot[1], pivot[2]];
    const grip: Point3 = [sign * handleX, handleY, handleZ];
    return {
      hip: trunk.point(sign * hipOffset, 0, 0),
      knee,
      ankle: leverPoint(knee, angle, lengths.shin, 0),
      shoulder,
      clavicle,
      ...armToGrip(shoulder, grip, [sign * 0.65, 0, -1]),
      tip: [
        sign * (stance + legStation.rollerWidth / 2),
        roller[1],
        roller[2],
      ] as Point3,
    };
  }
  return {
    progress,
    center,
    pitch: 0,
    angle,
    pivot,
    roller,
    left: side(-1),
    right: side(1),
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1650, ease: cosineEase },
    { durationMs: 2150, ease: smoothStep },
  ),
  pose: (t, shape) => ({ legExtension: legExtensionPose(t, shape) }),
  track: ({ legExtension }) => legExtension.right.tip,
});
