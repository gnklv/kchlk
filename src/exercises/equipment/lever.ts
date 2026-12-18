import type { Point3 } from "../domain/geometry";

// Rigid rotation about the lateral axis. Positive travel swings a hanging
// lever forward. The pad and its spindle keep their offsets from the pivot.
export function leverPoint(
  pivot: Point3,
  angle: number,
  along: number,
  forward: number,
): Point3 {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return [
    pivot[0],
    pivot[1] - along * c + forward * s,
    pivot[2] + along * s + forward * c,
  ];
}
export const legStation = {
  floorY: -144,
  stance: 33,
  rollerRadius: 14,
  rollerWidth: 50,
  shinDepth: 9,
  armLength: 75,
  handleX: 64,
  handleY: -11,
  handleZ: 24,
};
