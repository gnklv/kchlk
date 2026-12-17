import { cosineEase, createRepetition, smoothStep } from "./repetition";
import { solveJoint, type Point3 } from "./geometry";

export const barbellSquatRepetition = createRepetition(
  { durationMs: 2400, ease: cosineEase },
  { durationMs: 1800, ease: smoothStep },
);

// High-bar demonstration. All distances and angles are illustration parameters.
export function getBarbellSquatPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const ankleX = 49,
    ankleY = -193;
  const kneeX = 45 + 15 * progress;
  const kneeZ = 5 + 47 * progress * (1.48 - 0.48 * progress);
  const kneeY =
    ankleY + Math.sqrt(96 ** 2 - (kneeX - ankleX) ** 2 - kneeZ ** 2);
  const thighAngle = ((4 + 87 * progress) * Math.PI) / 180;
  const thighReach = Math.sqrt(101 ** 2 - (kneeX - hipOffset) ** 2);
  const hipY = kneeY + thighReach * Math.cos(thighAngle);
  const hipZ = kneeZ - thighReach * Math.sin(thighAngle);
  // Solve torso inclination from the bar's fixed offset on the upper back.
  const pitch =
    Math.atan2(16, 116) + Math.asin((9 - hipZ) / Math.hypot(116, 16));
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const torso = (x: number, y: number, z: number): Point3 => [
    x,
    hipY + y * c - z * s,
    hipZ + y * s + z * c,
  ];
  const side = (sign: number) => {
    const ankle: Point3 = [sign * ankleX, ankleY, 0];
    const knee: Point3 = [sign * kneeX, kneeY, kneeZ];
    const hip: Point3 = [sign * hipOffset, hipY, hipZ];
    const clavicle = torso(sign * 10, 119, 0);
    const shoulder = torso(sign * shoulderOffset, 108, 0);
    const grip = torso(sign * 99, 116, -16);
    // The upper back, grip and bend plane turn together.
    const elbow = solveJoint(shoulder, grip, 64, 65, [
      sign * 0.2,
      -c + 0.14 * s,
      -s - 0.14 * c,
    ]);
    return {
      hip,
      knee,
      ankle,
      clavicle,
      shoulder,
      elbow,
      grip,
      plate: torso(sign * 139, 116, -16),
      tip: torso(sign * 166, 116, -16),
    };
  };
  return {
    progress,
    pitch,
    center: torso(0, 0, 0),
    bar: torso(0, 116, -16),
    left: side(-1),
    right: side(1),
  };
}
