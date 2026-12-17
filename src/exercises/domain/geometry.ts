export type Point3 = readonly [x: number, y: number, z: number];

// Intersect the two reach spheres. The preferred bend direction selects
// one point on their intersection circle, without any screen-space input.
export function solveJoint(
  start: Point3,
  end: Point3,
  first: number,
  second: number,
  bend: Point3,
): Point3 {
  const delta = [
    end[0] - start[0],
    end[1] - start[1],
    end[2] - start[2],
  ] as const;
  const distance = Math.hypot(...delta);
  if (
    !distance ||
    distance > first + second ||
    distance < Math.abs(first - second)
  )
    throw new RangeError("Unreachable joint target");
  const along = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance);
  const height = Math.sqrt(Math.max(0, first ** 2 - along ** 2));
  const dot =
    (bend[0] * delta[0] + bend[1] * delta[1] + bend[2] * delta[2]) /
    distance ** 2;
  const normal = [
    bend[0] - dot * delta[0],
    bend[1] - dot * delta[1],
    bend[2] - dot * delta[2],
  ] as const;
  const norm = Math.hypot(...normal);
  if (norm < 1e-8)
    throw new RangeError("Bend direction is parallel to the limb");
  const axis = (i: 0 | 1 | 2) =>
    start[i] + (delta[i] * along) / distance + (normal[i] * height) / norm;
  return [axis(0), axis(1), axis(2)];
}
