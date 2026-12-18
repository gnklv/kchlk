import { axle, rail } from "./machineParts";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";

export function pullUpBar({ bar }: { bar: Point3 }): Solid[] {
  const parts = [axle(bar, 232, 4, "var(--steel)")];
  for (const sign of [-1, 1]) {
    const x = sign * 108;
    parts.push(
      axle([x, bar[1], bar[2]], 13, 7, "var(--rubber)"),
      rail(x, bar, [x, bar[1] + 42, bar[2]], 5),
    );
  }
  return parts.map((part) => ({ ...part, group: "barbell" }));
}
