import { squatStance } from "../families/squat";
import { cosineEase, createRepetition, smoothStep } from "./repetition";
import { createTorso, armToGrip, type Side } from "./body";

export const barbellSquatRepetition = createRepetition(
  { durationMs: 2400, ease: cosineEase },
  { durationMs: 1800, ease: smoothStep },
);

// High-bar demonstration. All distances and angles are illustration parameters.
export function getBarbellSquatPose(
  progress: number,
  { hipOffset, shoulderOffset }: { hipOffset: number; shoulderOffset: number },
) {
  const { center, leg } = squatStance(progress, hipOffset, 47);
  const hipZ = center[2];
  // Solve torso inclination from the bar's fixed offset on the upper back.
  const pitch =
    Math.atan2(16, 116) + Math.asin((9 - hipZ) / Math.hypot(116, 16));

  const {
    point: torso,
    direction,
    shoulderGirdle,
  } = createTorso(center, pitch, shoulderOffset);
  const side = (sign: Side) => {
    const { clavicle, shoulder } = shoulderGirdle(sign);
    const grip = torso(sign * 99, 116, -16);
    const { elbow } = armToGrip(
      shoulder,
      grip,
      direction(sign * 0.2, -1, -0.14),
    );
    return {
      ...leg(sign),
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
    center,
    bar: torso(0, 116, -16),
    left: side(-1),
    right: side(1),
  };
}
