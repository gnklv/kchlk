import { armToGrip, createTorso, lengths, type Side } from "../../domain/body";
import { solveJoint, type Point3 } from "../../domain/geometry";
import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  createRepetition,
  smoothStep,
} from "../../domain/repetition";
import { thrustSupport } from "../../equipment/dimensions";

export function hipThrustPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  // Rotate the rigid trunk about the upper back resting on the bench edge.
  const pitch = (-(47 + 43 * progress) * Math.PI) / 180;
  const { edge, backHeight, backDepth, floorY } = thrustSupport;
  const offset = createTorso([0, 0, 0], pitch, shoulderOffset).point(
    0,
    backHeight,
    -backDepth,
  );
  const center: Point3 = [0, edge[1] - offset[1], edge[2] - offset[2]];
  const trunk = createTorso(center, pitch, shoulderOffset);
  const bar = trunk.point(0, 5, 36);
  const halfGrip = 70;
  const stance = 42;
  const footZ = Math.sqrt(lengths.thigh ** 2 - (stance - hipOffset) ** 2);
  function side(sign: Side) {
    const hip = trunk.point(sign * hipOffset, 0, 0);
    const ankle: Point3 = [sign * stance, floorY + 17, footZ];
    // Resolve the leg in the sagittal plane through the planted foot.
    const knee = solveJoint(
      [ankle[0], hip[1], hip[2]],
      ankle,
      footZ,
      lengths.shin,
      [0, 1, 0],
    );
    const onBar = (x: number): Point3 => [sign * x, bar[1], bar[2]];
    const { clavicle, shoulder } = trunk.shoulderGirdle(sign);
    return {
      hip,
      knee,
      ankle,
      clavicle,
      shoulder,
      ...armToGrip(shoulder, onBar(halfGrip), [sign, -0.4, 0]),
      plate: onBar(139),
      tip: onBar(166),
    };
  }
  return {
    progress,
    center,
    pitch,
    bar,
    halfGrip,
    left: side(-1),
    right: side(1),
  };
}
export default defineMovement({
  repetition: createRepetition(
    { durationMs: 1650, ease: smoothStep },
    { durationMs: 2150, ease: cosineEase },
  ),
  pose: (t, shape) => ({ thrust: hipThrustPose(t, shape) }),
  track: ({ thrust }) => thrust.right.tip,
});
