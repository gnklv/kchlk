import { footplateAngle } from "../equipment/dimensions";
import type { CablePose } from "../families/seatedCablePull";
import type { Point3 } from "../domain/geometry";
import type { Solid } from "./surface";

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

function cableSegment(attachment: Point3, pulley: Point3): Solid {
  const dy = pulley[1] - attachment[1],
    dz = pulley[2] - attachment[2],
    length = Math.hypot(dy, dz);
  return {
    color: rubber,
    group: "barbell",
    rings: [attachment, pulley].map((c) => [
      c,
      [1.25, 0, 0],
      [0, (1.25 * dz) / length, (-1.25 * dy) / length],
    ]),
  };
}
export function straightBar({
  attachment,
  pulley,
  halfGrip,
}: {
  attachment: Point3;
  pulley: Point3;
  halfGrip: number;
}): Solid[] {
  const [, y, z] = attachment;
  return [
    axle(attachment, 136, 3.5, steel),
    axle(attachment, 10, 6, rubber),
    ...[-1, 1].flatMap((sign) => [
      axle([sign * halfGrip, y, z], 25, 4, rubber),
      axle([sign * 68, y, z], 4, 5, steel),
    ]),
    cableSegment(attachment, pulley),
  ].map((part) => ({ ...part, group: "barbell" }));
}

export function cableStation({
  bar,
  floorY,
  left,
  right,
  station,
  pulley,
  attachment,
}: CablePose): Solid[] {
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
  ];
  if (station === "low") {
    const [, ay, az] = attachment;
    result.push(
      cableSegment(attachment, pulley),
      axle([0, floorY + 8, right.ankle[2] + 10], 78, 6, steel),
      { ...axle(attachment, 39, 3.3, steel), group: "barbell" },
      {
        color: steel,
        rings: [0, 210].map((depth) => [
          [0, floorY + 9, depth],
          [6, 0, 0],
          [0, 7, 0],
        ]),
      },
    );
    for (const { ankle, grip, tip } of [left, right]) {
      const [x, h, d] = ankle;
      const c = Math.cos(footplateAngle),
        s = Math.sin(footplateAngle);
      result.push(
        {
          color: rubber,
          rings: [17, 22].map((offset) => [
            [x, h - offset * c + 13 * s, d + offset * s + 13 * c],
            [21, 0, 0],
            [0, 42 * s, 42 * c],
          ]),
        },
        {
          color: steel,
          rings: (
            [
              [x, floorY + 7, d + 10],
              [x, h - 22 * c, d + 22 * s],
            ] as Point3[]
          ).map((center) => [center, [5, 0, 0], [0, 0, 5]]),
        },
        {
          color: rubber,
          group: "barbell",
          rings: [-14, 14].map((offset) => [
            [grip[0], grip[1] + offset, grip[2]],
            [4, 0, 0],
            [0, 0, 4],
          ]),
        },
        {
          color: steel,
          group: "barbell",
          rings: [tip, [grip[0], ay, az] as Point3].map((center) => [
            center,
            [3, 0, 0],
            [0, 2.5, 2.5],
          ]),
        },
      );
    }
    return result;
  }
  result.push(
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
      rings: [bar, pulley].map((c) => [c, [1.25, 0, 0], [0, 0, 1.25]]),
    },
    { ...axle(bar, 10, 4.2, rubber), group: "barbell" },
    { ...axle([0, y + 7, z], 6, 4, steel), group: "barbell" },
  );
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
