import type { Point3 } from "../domain/geometry";
export const splitBenchSupport = { floorY: -210, padY: -125, padZ: -198 };
export const uprightBench = { floorY: -113, seatY: -23, backZ: -28 };
export const thrustSupport = {
  edge: [0, -28, -86] as Point3,
  backHeight: 86,
  backDepth: 28,
  floorY: -113,
};
export const deadliftPlateRadius = 49;
// Bench coordinates use torso-local axes.
export const benchFloorZ = -130;
export const benchPadZ = -28;
export const footplateAngle = Math.PI / 3;
export const pulldownPulley: Point3 = [0, 300, 35];
