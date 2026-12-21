import { offset, type P, type Side } from "./rig";

// Endpoints in the sagittal plane. The lever's perpendicular bisector
// determines the pivot so that the handle can follow a rigid circular arc.
const levers = {
  seatedMachineChestPress: [87, 39, 102, 125, 151, 74],
  seatedMachineRow: [74, 143, 74, 47, -145, 65],
  seatedMachineShoulderPress: [136, 38, 246, 11, 129, 76],
  plateLoadedShoulderPress: [136, 38, 246, 11, 129, 76],
  plateLoadedInclineChestPress: [104, -9, 167, 56, 154, 77],
} as const;
export type LeverId = keyof typeof levers;
export function lever(id: LeverId, s: Side, t: number) {
  const [y, z, endY, endZ, depth, width] = levers[id];
  const dy = endY - y,
    dz = endZ - z;
  const scale = depth / Math.hypot(dy, dz);
  const pivot: P = [
    s * (width + 36),
    (y + endY) / 2 + dz * scale,
    (z + endZ) / 2 - dy * scale,
  ];
  const a = y - pivot[1],
    b = z - pivot[2];
  const angle = t * Math.atan2(a * dz - b * dy, a * (a + dy) + b * (b + dz));
  const c = Math.cos(angle),
    d = Math.sin(angle);
  const end = offset(pivot, 0, c * a - d * b, d * a + c * b);
  return { pivot, end, grip: offset(end, -s * 36, 0, 0) };
}
