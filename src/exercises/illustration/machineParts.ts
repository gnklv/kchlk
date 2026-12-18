import type { Solid } from "./surface";
import type { Point3 } from "../domain/geometry";
export function axle(
  center: Point3,
  width: number,
  radius: number,
  color: string,
): Solid {
  const [x, y, z] = center;
  return {
    color,
    rings: [-1, 1].map((sign) => [
      [x + (sign * width) / 2, y, z],
      [0, radius, 0],
      [0, 0, radius],
    ]),
  };
}
