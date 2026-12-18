import type { Point3 } from "../domain/geometry";
import { axle, rail } from "./machineParts";
import type { Solid } from "./surface";

export function rowBench(): Solid[] {
  const x = -34;
  const parts: Solid[] = [
    {
      color: "var(--plate)",
      rings: [-60, -57, -40, 0, 55, 120, 152, 155].map((z) => [
        [x, -124, z],
        [z === -60 || z === 155 ? 27 : 34, 0, 0],
        [0, 9, 0],
      ]),
    },
    rail(x, [x, -137, -47], [x, -137, 141], 6),
  ];
  for (const z of [-33, 124]) {
    const base: Point3 = [x, -193, z];
    parts.push(
      axle(base, 93, 5, "var(--rubber)"),
      rail(x, base, [x, -130, z], 8),
    );
  }
  return parts;
}

// Palm lies flat on the pad. The wrist landmark anchors the forearm end.
export function supportPalm([x, y, z]: Point3): Solid[] {
  return [
    {
      color: "var(--skin)",
      group: "hand-1",
      rings: (
        [
          [-7, 4, 4],
          [-3, 7, 8],
          [2, 8, 9],
          [9, 9, 6],
          [18, 8, 4],
          [27, 6, 3],
          [29, 3, 2],
        ] as const
      ).map(([offset, width, height]) => [
        [x, y - 9 + height, z + offset],
        [width, 0, 0],
        [0, height, 0],
      ]),
    },
  ];
}
