import type { Point3 } from "../domain/geometry";
import type { Ring } from "./surface";

// Handle axes are unit vectors. Use the same perpendicular plane for
// the fist, shaft and discs, even when the wrist changes orientation.
export function handleRing(center: Point3, axis: Point3 = [1, 0, 0]) {
  const [x, y, z] = axis;
  const span = Math.hypot(x, z);
  const u: Point3 = span ? [(-x * y) / span, span, (-z * y) / span] : [1, 0, 0];
  const v: Point3 = span ? [-z / span, 0, x / span] : [0, 0, -y];
  return (offset: number, width: number, depth = width): Ring => [
    [center[0] + x * offset, center[1] + y * offset, center[2] + z * offset],
    [u[0] * width, u[1] * width, u[2] * width],
    [v[0] * depth, v[1] * depth, v[2] * depth],
  ];
}
