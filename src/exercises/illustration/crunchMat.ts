import type { Solid } from "./surface";

export function crunchMat(floorY: number): Solid[] {
  return [
    {
      color: "var(--rubber)",
      rings: [-211, -207, -200, -180, 140, 161, 171, 175].map((z, i) => [
        [0, floorY - 2, z],
        [i === 0 || i === 7 ? 60 : i === 1 || i === 6 ? 69 : 72, 0, 0],
        [0, 2, 0],
      ]),
    },
  ];
}
