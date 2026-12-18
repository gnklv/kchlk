import { axle } from "./machineParts";
import { legStation } from "../equipment/lever";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";
import { uprightSeat } from "./bench";
const steel = "var(--steel)",
  rubber = "var(--rubber)",
  pad = "var(--plate)";
function rail(x: number, a: Point3, b: Point3, r: number): Solid {
  const dy = b[1] - a[1],
    dz = b[2] - a[2],
    scale = r / Math.hypot(dy, dz);
  return {
    color: steel,
    rings: [a, b].map((p) => [
      [x, p[1], p[2]],
      [r, 0, 0],
      [0, dz * scale, -dy * scale],
    ]),
  };
}
export function kneeMachine({
  pivot,
  roller,
}: {
  pivot: Point3;
  roller: Point3;
}): Solid[] {
  const { floorY, stance, handleX, handleY, handleZ, rollerRadius } =
    legStation;
  const base: Point3 = [0, floorY + 6, pivot[2]];
  // Keep the linkage on the far side so the near knee remains visible.
  const parts: Solid[] = [
    ...uprightSeat(floorY, 78),
    rail(0, [0, floorY + 6, 35], base, 7),
    axle(base, 146, 6, rubber),
    rail(-68, base, pivot, 7),
    rail(-68, pivot, roller, 6),
    axle([-68, 0, pivot[2]], 17, 13, pad),
    axle([-68, 0, pivot[2]], 19, 6, steel),
    axle([-5, roller[1], roller[2]], 130, 5, steel),
  ];
  for (const sign of [-1, 1] as const) {
    const handle: Point3 = [sign * handleX, handleY, handleZ];
    parts.push(
      axle(
        [sign * stance, roller[1], roller[2]],
        legStation.rollerWidth,
        rollerRadius,
        pad,
      ),
      axle(
        [sign * (stance + legStation.rollerWidth / 2), roller[1], roller[2]],
        3,
        11,
        rubber,
      ),
      axle([sign * 45, -33, handleZ], 40, 5, steel),
      rail(handle[0], [0, -33, handleZ], handle, 4),
      axle(handle, 29, 4, rubber),
    );
  }
  return parts;
}
