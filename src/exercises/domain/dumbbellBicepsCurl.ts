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
    forward: 73 * Math.sin(radians),
    down: 73 * Math.cos(radians),
  };
}

// Coordinates relative to the pelvis. The right hand holds the dumbbell.
export function getDumbbellBicepsCurlArm(
  progress: number,
  shoulderOffset: number,
) {
  const { forward, down } = getDumbbellBicepsCurlPose(progress);
  const elbowX = shoulderOffset + 9;
  const elbowZ = 10;
  return {
    progress,
    shoulder: [shoulderOffset, 108, 0],
    elbow: [elbowX, 44, elbowZ],
    grip: [elbowX, 44 - down, elbowZ + forward],
  } as const;
}

export function sampleDumbbellBicepsCurlPath(shoulderOffset: number) {
  const segments = 50;
  return Array.from(
    { length: segments + 1 },
    (_, i) => getDumbbellBicepsCurlArm(i / segments, shoulderOffset).grip,
  );
}
