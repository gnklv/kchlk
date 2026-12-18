import { axle, rail } from "./machineParts";

import { curlLever } from "../equipment/curlLever";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";

const steel = "var(--steel)",
  rubber = "var(--rubber)",
  pad = "var(--plate)";
export function curlStation({
  pivot,
  roller,
}: {
  pivot: Point3;
  roller: Point3;
}): Solid[] {
  const {
    floorY,
    padY,
    handleX,
    handleY,
    handleZ,
    stance,
    rollerRadius,
    rollerWidth,
  } = curlLever;
  const base: Point3 = [0, floorY + 6, pivot[2]],
    top: Point3 = [0, floorY + 6, 107];
  const parts: Solid[] = [
    {
      color: pad,
      rings: [-86, -82, -65, 0, 24, 62, 110, 118].map((z) => [
        [0, padY - 9 - Math.max(z, 0) * 0.075, z],
        [z > 24 ? 41 : 54, 0, 0],
        [0, 9, 0],
      ]),
    },
    axle(base, 154, 6, rubber),
    axle(top, 135, 6, rubber),
    rail(0, base, top, 7),
    rail(0, base, [0, padY - 12, -65], 9),
    rail(0, top, [0, padY - 18, 92], 9),
    rail(0, [0, padY - 21, 108], [0, padY - 13, -67], 6),
    rail(-68, base, pivot, 7),
    rail(-68, pivot, roller, 6),
    axle([-68, 0, pivot[2]], 17, 13, pad),
    axle([-68, 0, pivot[2]], 19, 6, steel),
    axle([-5, roller[1], roller[2]], 130, 5, steel),
    axle([0, padY - 21, 108], 106, 5, steel),
  ];
  for (const sign of [-1, 1] as const) {
    const handle: Point3 = [sign * handleX, handleY, handleZ];
    parts.push(
      axle(
        [sign * stance, roller[1], roller[2]],
        rollerWidth,
        rollerRadius,
        pad,
      ),
      axle(
        [sign * (stance + rollerWidth / 2), roller[1], roller[2]],
        3,
        11,
        rubber,
      ),
      rail(sign * 51, [0, padY - 21, 108], handle, 5),
      axle(handle, 36, 4, rubber),
    );
  }
  return parts;
}
