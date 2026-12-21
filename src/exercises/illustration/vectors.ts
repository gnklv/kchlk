import type { Point3 } from "../domain/geometry";
export function scale([x, y, z]: Point3, n: number): Point3 {
  return [x * n, y * n, z * n];
}
export function add([x, y, z]: Point3, [a, b, c]: Point3): Point3 {
  return [x + a, y + b, z + c];
}
export function cross([x, y, z]: Point3, [a, b, c]: Point3): Point3 {
  return [y * c - z * b, z * a - x * c, x * b - y * a];
}
export function unit(v: Point3): Point3 {
  return scale(v, 1 / Math.hypot(...v));
}
