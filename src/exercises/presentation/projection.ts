import type { Point3 } from "../domain/geometry";
export type { Point3 } from "../domain/geometry";
export type Point = { x: number; y: number };
export type Camera = { azimuthDeg: number; elevationDeg: number };

export function createProjection({ azimuthDeg, elevationDeg }: Camera) {
  const a = (azimuthDeg * Math.PI) / 180,
    b = (elevationDeg * Math.PI) / 180;
  const sinA = Math.sin(a),
    cosA = Math.cos(a),
    sinB = Math.sin(b),
    cosB = Math.cos(b);
  return ([x, y, z]: Point3) => {
    const horizontalDepth = x * sinA + z * cosA;
    return {
      x: z * sinA - x * cosA,
      y: horizontalDepth * sinB - y * cosB,
      depth: horizontalDepth * cosB + y * sinB,
    };
  };
}
