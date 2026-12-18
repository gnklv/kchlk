import { splitBenchSupport as support } from "../equipment/dimensions";
import type { Solid } from "./surface";
import { rail } from "./machineParts";

export function splitBench(): Solid[] {
  const { floorY, padY, padZ } = support;
  const parts: Solid[] = [
    {
      color: "var(--plate)",
      rings: [-100, -96, 96, 100].map((x) => [
        [x, padY - 9, padZ],
        [0, 9, 0],
        [0, 0, Math.abs(x) === 100 ? 22 : 26],
      ]),
    },
  ];
  for (const x of [-72, 72]) {
    parts.push(rail(x, [x, floorY + 5, padZ], [x, padY - 12, padZ], 8), {
      color: "var(--rubber)",
      rings: [-26, 26].map((d) => [
        [x, floorY + 5, padZ + d],
        [11, 0, 0],
        [0, 5, 0],
      ]),
    });
  }
  return parts;
}
