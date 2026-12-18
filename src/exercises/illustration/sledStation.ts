import type { Point3 } from "../domain/geometry";
import { createTorso } from "../domain/body";
import { onRail, onPlate, shoeAngle, sledPitch } from "../equipment/sled";
import { axle, rail } from "./machineParts";
import type { Solid } from "./surface";
const pad = "var(--plate)",
  rubber = "var(--rubber)",
  steel = "var(--steel)";

export function sledStation({
  plate,
  hub,
}: {
  plate: Point3;
  hub: Point3;
}): Solid[] {
  const back = createTorso([0, 0, 0], sledPitch, 0);
  const base: Point3 = [0, -59, -116],
    end: Point3 = [0, -59, 193];
  const railStart = onRail(-45, -36),
    railEnd = onRail(238, -36);
  const parts: Solid[] = [
    axle(base, 146, 6, rubber),
    axle(end, 146, 6, rubber),
    rail(0, base, back.point(0, 115, -42), 8),
    rail(0, back.point(0, 135, -42), back.point(0, -15, -42), 6),
    {
      color: pad,
      rings: [-22, 0, 95, 120, 156, 168].map((y) => [
        back.point(0, y, -35),
        [y > 120 ? 27 : 37, 0, 0],
        back.direction(0, 0, 8),
      ]),
    },
    {
      color: pad,
      rings: [-31, -23, 0, 32, 49].map((z) => [
        [0, -32 + z * 0.11, z],
        [45, 0, 0],
        [0, 10, 0],
      ]),
    },
    axle([0, -40, 9], 118, 6, steel),
    {
      color: pad,
      rings: [-48, -44, 0, 44, 48].map((t) => [
        onPlate(plate, 0, t, 6),
        [Math.abs(t) > 44 ? 65 : 71, 0, 0],
        [0, -6 * Math.cos(shoeAngle), 6 * Math.sin(shoeAngle)],
      ]),
    },
    axle(hub, 222, 5, steel),
  ];
  for (const sign of [-1, 1]) {
    const x = sign * 51;
    const disc: Point3 = [sign * 89, hub[1], hub[2]];
    parts.push(
      rail(x, base, end, 5),
      rail(x, end, railEnd, 6),
      rail(x, railStart, railEnd, 5),
      rail(x, hub, onPlate(plate, x, 22, 10), 8),
      axle(disc, 13, 28, pad),
      axle(disc, 14, 22, rubber),
      axle(disc, 16, 10, "var(--hub)"),
      rail(sign * 57, [0, -40, 9], [0, 0, 9], 5),
      axle([sign * 57, 0, 9], 24, 6, rubber),
    );
  }
  return parts;
}
