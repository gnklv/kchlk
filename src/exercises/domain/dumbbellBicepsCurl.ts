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
