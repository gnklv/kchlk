import type { Solid } from "./surface";
import type { Point3 } from "../domain/geometry";
import type { dumbbell } from "../equipment/dumbbell";
import { handleRing } from "./handle";
export function cylinder(
  center: Point3,
  length: number,
  radius: number,
  color: string,
  axis?: Point3,
): Solid {
  const ring = handleRing(center, axis);
  return {
    color,
    rings: [ring(-length / 2, radius), ring(length / 2, radius)],
  };
}
export function plate(center: Point3, width: number, r: number, axis?: Point3) {
  return [
    cylinder(center, width, r, "var(--plate)", axis),
    cylinder(center, width + 1, r * 0.81, "var(--rubber)", axis),
    cylinder(center, width + 2, r * 0.42, "var(--hub)", axis),
    cylinder(center, width + 3, r * 0.2, "var(--chrome)", axis),
  ];
}

export function handWeight({
  grip,
  axis,
  frontPlate,
  rearPlate,
}: ReturnType<typeof dumbbell>) {
  return [
    cylinder(grip, 40, 3.5, "var(--steel)", axis),
    ...plate(frontPlate, 8, 15, axis),
    ...plate(rearPlate, 8, 15, axis),
  ];
}
