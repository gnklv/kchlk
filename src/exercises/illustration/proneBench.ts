import { padPoint, proneSupport } from "../equipment/proneSupport";
import { axle, rail } from "./machineParts";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";

export function proneBench(): Solid[] {
  const base: Point3 = [0, proneSupport.floorY + 6, -11],
    end: Point3 = [0, base[1], 132];
  const pad = "var(--plate)";
  return [
    {
      color: pad,
      rings: [-44, -38, -8, 22, 59, 87, 92, 105, 111].map((y) => [
        padPoint(y, 9),
        [y === 111 || y === -44 ? 24 : 30, 0, 0],
        [0, -9 * Math.SQRT1_2, 9 * Math.SQRT1_2],
      ]),
    },
    {
      color: pad,
      rings: [-72, -68, -50, -20, -4].map((z) => [
        [0, -64, z],
        [26, 0, 0],
        [0, 8, 0],
      ]),
    },
    axle(base, 106, 6, "var(--rubber)"),
    axle(end, 106, 6, "var(--rubber)"),
    rail(0, base, end, 6),
    rail(0, base, [0, -68, -11], 8),
    rail(0, [0, -68, -45], padPoint(-41, 21), 6),
    rail(0, padPoint(-43, 21), padPoint(100, 21), 6),
    rail(0, end, padPoint(77, 21), 8),
  ];
}
