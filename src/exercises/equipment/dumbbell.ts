import type { Point3 } from "../domain/geometry";
export function advance(
  start: Point3,
  direction: Point3,
  distance: number,
): Point3 {
  return [
    start[0] + direction[0] * distance,
    start[1] + direction[1] * distance,
    start[2] + direction[2] * distance,
  ];
}

export function dumbbell(grip: Point3, axis: Point3) {
  return {
    grip,
    axis,
    frontPlate: advance(grip, axis, 20),
    rearPlate: advance(grip, axis, -20),
  };
}
