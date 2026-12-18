import type { Point3 } from "../domain/geometry";

export const proneSupport = {
  floorY: -170,
  pitch: Math.PI / 4,
  depth: 35,
};

// Distance along the inclined pad and depth into the upholstery.
export function padPoint(along: number, inset = 0): Point3 {
  const normal = proneSupport.depth + inset;
  return [0, (along - normal) * Math.SQRT1_2, (along + normal) * Math.SQRT1_2];
}
