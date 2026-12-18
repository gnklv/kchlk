import {
  uprightBench,
  thrustSupport,
  benchPadZ,
  benchFloorZ,
} from "../equipment/dimensions";
import type { Solid, Ring } from "./surface";

export function uprightSeat(
  floorY: number = uprightBench.floorY,
  seatEnd = 63,
): Solid[] {
  const { seatY, backZ } = uprightBench;
  const steel = "var(--steel)",
    pad = "var(--plate)";
  return [
    {
      color: pad,
      rings: [-15, -12, -2, 0].map((d) => [
        [0, seatY + d, (seatEnd - 39) / 2],
        [42, 0, 0],
        [0, 0, (seatEnd + 39) / 2],
      ]),
    },
    {
      color: pad,
      rings: [seatY, 0, 65, 106, 117, 122].map((y) => [
        [0, y, backZ - 9],
        [y > 117 ? 26 : 31, 0, 0],
        [0, 0, 9],
      ]),
    },
    {
      color: steel,
      rings: [floorY + 5, seatY - 9].map((y) => [
        [0, y, 7],
        [10, 0, 0],
        [0, 0, 11],
      ]),
    },
    {
      color: steel,
      rings: [floorY + 5, 112].map((y) => [
        [0, y, backZ - 20],
        [7, 0, 0],
        [0, 0, 6],
      ]),
    },
    {
      color: steel,
      rings: [-48, 55].map((z) => [
        [0, floorY + 7, z],
        [8, 0, 0],
        [0, 7, 0],
      ]),
    },
    ...[-48, 55].map((z): Solid => ({
      color: "var(--rubber)",
      rings: [-54, 54].map((x) => [
        [x, floorY + 5, z],
        [0, 5, 0],
        [0, 0, 8],
      ]),
    })),
  ];
}
export function thrustBench(): Solid[] {
  const {
    edge: [, height, z],
    floorY,
  } = thrustSupport;
  const mid = z - 34;
  const result: Solid[] = [
    {
      color: "var(--plate)",
      // The top meridian passes through the same edge as the thoracic pivot.
      rings: [-68, -64, -54, -34, -14, -4, 0].map((d) => [
        [0, height - 10, z + d],
        [118, 0, 0],
        [0, 10, 0],
      ]),
    },
  ];
  for (const x of [-83, 83]) {
    result.push(
      {
        color: "var(--steel)",
        rings: [floorY + 5, height - 15].map((y) => [
          [x, y, mid],
          [8, 0, 0],
          [0, 0, 10],
        ]),
      },
      {
        color: "var(--rubber)",
        rings: [-34, 34].map((d) => [
          [x, floorY + 5, mid + d],
          [12, 0, 0],
          [0, 5, 0],
        ]),
      },
    );
  }
  return result;
}
// Rounded upholstery and steel supports share the body's depth buffer.
export function pressBench(pitch: number): Solid[] {
  if (!pitch) return flatBench();
  const c = Math.cos(pitch),
    s = Math.sin(pitch);
  const pad = "var(--plate)",
    steel = "var(--steel)";
  const sloped = (y: number, z: number): Ring[0] => [
    0,
    c * y - s * z,
    s * y + c * z,
  ];
  const solid = (color: string, rings: Ring[]): Solid => ({ color, rings });
  const result = [
    solid(
      pad,
      [-42, -39, -20, 0, 23].map((y) => [
        [0, y, benchPadZ - 9],
        [39, 0, 0],
        [0, 0, 9],
      ]),
    ),
    solid(
      pad,
      [1, 5, 35, 90, 138, 180, 199, 203].map((y) => [
        sloped(y, benchPadZ - 9),
        [y > 138 ? 29 : 34, 0, 0],
        [0, -9 * s, 9 * c],
      ]),
    ),
    solid(
      steel,
      [0, 184].map((y) => [
        sloped(y, benchPadZ - 22),
        [9, 0, 0],
        [0, -5 * s, 5 * c],
      ]),
    ),
    solid(
      steel,
      [-14, 147].map((y) => [
        [0, y, benchFloorZ + 7],
        [8, 0, 0],
        [0, 0, 6],
      ]),
    ),
  ];
  for (const y of [-14, 147]) {
    const end = y < 0 ? benchPadZ - 16 : (y * s + benchPadZ - 22) / c;
    result.push(
      solid(
        steel,
        [benchFloorZ + 5, end].map((z) => [
          [0, y, z],
          [8, 0, 0],
          [0, 8, 0],
        ]),
      ),
      solid(
        "var(--rubber)",
        [-53, 53].map((x) => [
          [x, y, benchFloorZ + 5],
          [0, 10, 0],
          [0, 0, 5],
        ]),
      ),
    );
  }
  return result;
}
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
