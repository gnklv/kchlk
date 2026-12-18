import { benchPadZ, benchFloorZ } from "../domain/barbellBenchPress";
import type { Solid, Ring } from "./surface";

// Rounded upholstery and steel supports share the body's depth buffer.
export function flatBench(): Solid[] {
  function rail(
    color: string,
    y: number,
    length: number,
    z: number,
    w: number,
    h: number,
  ): Solid {
    const section = (offset: number, size: number): Ring => [
      [0, y + offset, z],
      [w * size, 0, 0],
      [0, 0, h * size],
    ];
    const end = length / 2;
    return {
      color,
      rings: [
        section(-end, 0.84),
        section(-end + 5, 1),
        section(-end * 0.7, 1),
        section(0, 1),
        section(end * 0.7, 1),
        section(end - 5, 1),
        section(end, 0.84),
      ],
    };
  }
  const result = [
    rail("var(--plate)", 83, 242, benchPadZ - 9, 34, 9),
    rail("var(--steel-shadow)", 83, 228, benchPadZ - 20, 12, 5),
    rail("var(--plate)", 168, 62, benchPadZ, 28, 8),
  ];
  for (const y of [-13, 178]) {
    result.push(
      {
        color: "var(--steel)",
        rings: [benchFloorZ + 5, benchPadZ - 16].map((z) => [
          [0, y, z],
          [9, 0, 0],
          [0, 10, 0],
        ]),
      },
      {
        color: "var(--rubber)",
        rings: [-53, 53].map((x) => [
          [x, y, benchFloorZ + 5],
          [0, 10, 0],
          [0, 0, 5],
        ]),
      },
    );
  }
  return result;
}
