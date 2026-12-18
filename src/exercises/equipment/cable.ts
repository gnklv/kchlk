import type { Point3 } from "../domain/geometry";
export type CableDrive = {
  station: "high" | "low";
  floorY: number;
  pulley: Point3;
  attachment: Point3;
  stackLift: number;
};

// A single fixed pulley redirects the cable at a 1:1 travel ratio.
export function cableDrive(
  station: CableDrive["station"],
  floorY: number,
  pulley: Point3,
  start: Point3,
  attachment: Point3,
): CableDrive {
  const length = (point: Point3) =>
    Math.hypot(pulley[1] - point[1], pulley[2] - point[2]);
  return {
    station,
    floorY,
    pulley,
    attachment,
    stackLift: length(attachment) - length(start),
  };
}
