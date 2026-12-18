import { pulldownPulley } from "../equipment/dimensions";
import type { getLatPulldownPose } from "../domain/latPulldown";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";

type Pose = ReturnType<typeof getLatPulldownPose>;
const pad = "var(--plate)",
  steel = "var(--steel)",
  rubber = "var(--rubber)";

function axle(
  center: Point3,
  width: number,
  radius: number,
  color: string,
): Solid {
  const [x, y, z] = center;
  return {
    color,
    rings: [-1, 1].map((sign) => [
      [x + (sign * width) / 2, y, z],
      [0, radius, 0],
      [0, 0, radius],
    ]),
  };
}

export function pulldownStation({ bar, floorY, left, right }: Pose): Solid[] {
  const [, y, z] = bar;
  const result: Solid[] = [
    // Seat, pedestal, foot and split thigh restraint.
    {
      color: pad,
      rings: [-36, -34, -25, -22].map((h, i) => {
        const scale = i === 0 || i === 3 ? 0.9 : 1;
        return [
          [0, h, 15],
          [50 * scale, 0, 0],
          [0, 0, 52 * scale],
        ];
      }),
    },
    {
      color: steel,
      rings: [floorY, -33].map((h) => [
        [0, h, 15],
        [10, 0, 0],
        [0, 0, 12],
      ]),
    },
    axle([0, floorY + 5, 15], 116, 5, rubber),
    axle([0, 32, 65], 103, 4, steel),
    {
      color: steel,
      rings: [-30, 32].map((h) => [
        [0, h, 65],
        [5, 0, 0],
        [0, 0, 6],
      ]),
    },
    { ...axle(bar, 164, 3.3, steel), group: "barbell" },
    {
      color: rubber,
      group: "barbell",
      rings: [bar, pulldownPulley].map((c) => [c, [1.25, 0, 0], [0, 0, 1.25]]),
    },
    { ...axle(bar, 10, 4.2, rubber), group: "barbell" },
    { ...axle([0, y + 7, z], 6, 4, steel), group: "barbell" },
  ];
  for (const { tip } of [left, right]) {
    const sign = Math.sign(tip[0]);
    result.push(
      axle([sign * 28, 32, 65], 42, 12, pad),
      axle([sign * 49, 32, 65], 3, 10, steel),
      axle([sign * 61, y, z], 40, 4, rubber),
      {
        color: rubber,
        group: "barbell",
        rings: [
          [
            [sign * 80, y, z],
            [0, 4, 0],
            [0, 0, 4],
          ],
          [tip, [0, 4, 0], [0, 0, 4]],
        ],
      },
      axle(tip, 4, 5, steel),
    );
  }
  return result;
}
