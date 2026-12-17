// The angles describe the illustration, not a prescribed range of motion.
export function getDumbbellBicepsCurlPose(cycle: number) {
  const progress = (1 - Math.cos(2 * Math.PI * cycle)) / 2;
  const radians = ((10 + 126 * progress) * Math.PI) / 180;
  return {
    progress,
    forward: 73 * Math.sin(radians),
    down: 73 * Math.cos(radians),
  };
}

// Coordinates relative to the pelvis. The right hand holds the dumbbell.
export function getDumbbellBicepsCurlArm(
  cycle: number,
  shoulderOffset: number,
) {
  const { forward, down, progress } = getDumbbellBicepsCurlPose(cycle);
  const elbowX = shoulderOffset + 9;
  const elbowZ = 10;
  return {
    progress,
    shoulder: [shoulderOffset, 108, 0],
    elbow: [elbowX, 44, elbowZ],
    grip: [elbowX, 44 - down, elbowZ + forward],
  } as const;
}
