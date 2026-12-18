import type { Point3 } from "../domain/geometry";
import { handleRing } from "./handle";
import { axle } from "./machineParts";
import type { Solid } from "./surface";
const steel = "var(--steel)",
  rubber = "var(--rubber)",
  padColor = "var(--plate)";
function beam(
  center: Point3,
  vertical: boolean,
  length: number,
  width: number,
  depth: number,
  color = steel,
): Solid {
  const ring = handleRing(center, vertical ? [0, 1, 0] : [0, 0, 1]);
  return {
    color,
    rings: [ring(-length / 2, width, depth), ring(length / 2, width, depth)],
  };
}
type Side = { pad: Point3; grip: Point3 };
export function calfStation({
  step,
  left,
  right,
}: {
  step: { y: number; z: number; radius: number };
  left: Side;
  right: Side;
}): Solid[] {
  const railZ = 108,
    baseY = step.y - 22,
    carriageY = right.pad[1] + 15;
  const solids: Solid[] = [
    axle([0, step.y, step.z], 130, step.radius, rubber),
    axle([0, baseY, railZ], 142, 7, rubber),
    beam([0, (baseY + 183) / 2, railZ], true, 183 - baseY, 8, 8),
    beam([0, carriageY, railZ], true, 32, 11, 11, padColor),
    axle([0, carriageY, railZ], 108, 6, steel),
  ];
  for (const {
    pad: [x, y, z],
    grip,
  } of [left, right]) {
    const support = Math.sign(x) * 55;
    solids.push(
      beam([support, baseY, (step.z + railZ) / 2], false, railZ - step.z, 6, 6),
      beam([support, (baseY + step.y) / 2, step.z], true, step.y - baseY, 6, 6),
      beam([x, y + 8, z], false, 46, 8, 14, padColor),
      beam([x, carriageY, (z + railZ) / 2], false, railZ - z, 5, 5),
      beam(
        [x, (carriageY + grip[1]) / 2, grip[2]],
        true,
        carriageY - grip[1],
        4,
        4,
      ),
      axle(
        [(x + grip[0]) / 2, grip[1], grip[2]],
        Math.abs(grip[0] - x) + 24,
        4,
        rubber,
      ),
    );
  }
  return solids;
}
