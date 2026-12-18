import { lengths, type Side } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";

type Orientation = { tilt: number; shoulderOffset: number };

// Rotate the upright figure onto its right side, facing world +X.
export function sidePlankTrunk({ tilt, shoulderOffset }: Orientation) {
  const c = Math.cos(tilt),
    s = Math.sin(tilt);
  function point(x: number, y: number, z: number): Point3 {
    return [z, -c * x + s * y, -s * x - c * y];
  }
  function shoulderGirdle(side: Side) {
    return {
      clavicle: point(side * 10, lengths.torso + 11, 0),
      shoulder: point(side * shoulderOffset, lengths.torso, 0),
    };
  }
  return { point, direction: point, shoulderGirdle, chestPitch: 0 };
}

export function sidePlankHead(pose: Orientation) {
  const trunk = sidePlankTrunk(pose);
  return {
    ...trunk,
    point: (x: number, y: number, z: number) => trunk.point(x, y + 142, z + 3),
  };
}
