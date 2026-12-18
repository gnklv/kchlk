import type { Solid, Ring } from "./surface";
import type { SidePose } from "./limbs";
export function flattenForearm(
  parts: Solid[],
  sign: -1 | 1,
  { elbow, grip }: SidePose,
  floorY: number,
  forward: "x" | "z",
) {
  const axis = forward === "x" ? 0 : 2;
  const start = elbow[axis],
    end = grip[axis];

  const size = (elbow[1] - floorY) / 10;
  // Flatten the underside of the forearm and extended palm on the mat.
  function pad(position: number, w: number, d: number): Ring {
    if (forward === "x")
      return [
        [position, floorY + d * size, elbow[2]],
        [0, 0, -w * size],
        [0, d * size, 0],
      ];
    return [
      [elbow[0], floorY + d * size, position],
      [w * size, 0, 0],
      [0, d * size, 0],
    ];
  }
  for (const part of parts) {
    if (part.group === "forearm" + sign)
      part.rings = [
        pad(start - 8, 3, 4),
        pad(start, 9.6, 10),
        pad(start + 13, 11, 10.6),
        pad(start + 29, 9.5, 9),
        pad(start + 50, 7.3, 6.6),
        pad(end - 10, 6.7, 5.3),
        pad(end, 5, 4),
      ];
    if (part.group === "hand" + sign)
      part.rings = [
        pad(end - 12, 6, 5),
        pad(end - 3, 9, 4.5),
        pad(end, 9, 4),
        pad(end + 13, 8, 3),
        pad(end + 20, 3, 1.5),
      ];
  }
}
