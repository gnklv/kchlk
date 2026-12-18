import type { Point3 } from "../domain/geometry";

export const sledPitch = (-57 * Math.PI) / 180;
export const shoeAngle = (127 * Math.PI) / 180;
export const stance = 43;

// Travel is along the 45 degree rails. Height is measured normal to them.
export function onRail(distance: number, height: number, x = 0): Point3 {
  return [
    x,
    (distance + height) * Math.SQRT1_2,
    (distance - height) * Math.SQRT1_2,
  ];
}

export function onPlate(
  origin: Point3,
  x: number,
  along: number,
  depth: number,
): Point3 {
  const c = Math.cos(shoeAngle),
    s = Math.sin(shoeAngle);
  return [
    x,
    origin[1] + s * along - c * depth,
    origin[2] + c * along + s * depth,
  ];
}

export function carriage(distance: number) {
  const ankle = onRail(distance, 18);
  const plate = onPlate(ankle, 0, 13, 17);
  const hub = onRail(distance + 33, -36);
  return { plate, hub };
}
