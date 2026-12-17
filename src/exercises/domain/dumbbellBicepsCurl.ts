import { createTorso, lengths } from "./body";
import { createRepetition, cosineEase, smoothStep } from "./repetition";

// Illustrative animation timing. Geometry takes a position from 0 to 1.
export const dumbbellBicepsCurlRepetition = createRepetition(
  { durationMs: 1600, ease: cosineEase },
  { durationMs: 2400, ease: smoothStep },
);

// The angles describe the illustration, not a prescribed range of motion.
export function getDumbbellBicepsCurlPose(progress: number) {
  const radians = ((10 + 126 * progress) * Math.PI) / 180;
  return {
    progress,
    forward: lengths.elbowToGrip * Math.sin(radians),
    down: lengths.elbowToGrip * Math.cos(radians),
  };
}

// Coordinates relative to the pelvis. The right hand holds the dumbbell.
export function getDumbbellBicepsCurlArm(
  progress: number,
  shoulderOffset: number,
) {
  const { forward, down } = getDumbbellBicepsCurlPose(progress);
  const torso = createTorso([0, 0, 0], 0, shoulderOffset);
  const { clavicle, shoulder } = torso.shoulderGirdle(1);
  const lateral = 9;
  const elbowX = shoulderOffset + lateral;
  const elbowZ = 10;
  const elbowY =
    shoulder[1] - Math.sqrt(lengths.upperArm ** 2 - lateral ** 2 - elbowZ ** 2);
  return {
    progress,
    clavicle,
    shoulder,
    elbow: [elbowX, elbowY, elbowZ],
    grip: [elbowX, elbowY - down, elbowZ + forward],
  } as const;
}

export function sampleDumbbellBicepsCurlPath(shoulderOffset: number) {
  const segments = 50;
  return Array.from(
    { length: segments + 1 },
    (_, i) => getDumbbellBicepsCurlArm(i / segments, shoulderOffset).grip,
  );
}
