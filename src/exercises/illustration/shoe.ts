import type { Point3 } from "../domain/geometry";
import type { Ring, Solid } from "./surface";

type Section = readonly [
  height: number,
  width: number,
  depth: number,
  offset: number,
  tilt: number,
];

export function shoe(
  ankle: Point3,
  sign: -1 | 1,
  squat: boolean,
  floor = squat ? -210 : -211,
): Solid[] {
  const yaw = sign * (squat ? 0.33 : 0.27);
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  const ankleHeight = ankle[1] - floor;

  // Shoe coordinates are relative to the floor directly below the ankle.
  function vector(x: number, y: number, z: number): Point3 {
    return [cos * x + sin * z, y, cos * z - sin * x];
  }
  function point(x: number, y: number, z: number): Point3 {
    const [dx, dy, dz] = vector(x, y, z);
    return [ankle[0] + dx, floor + dy, ankle[2] + dz];
  }
  function layer(y: number, w: number, d: number, z: number, tilt = 0): Ring {
    return [point(0, y, z), vector(w, 0, 0), vector(0, tilt, d)];
  }
  const upper: Section[] = [
    [3.6, 12, 25.9, 13.9, 0],
    [6, 11.8, 25.5, 13.75, 0],
    [8, 11.65, 24.1, 12.5, -0.55],
    [9.8, 11.4, 20.5, 9.2, -0.5],
    [12, 11.2, 16, 5, -0.4],
    [14, 10.7, 13.8, 3, 0],
    [ankleHeight + 1.6, 10, 11.9, 1.7, 1],
    [ankleHeight + 3.35, 9.35, 10.8, 1, 1.3],
  ];
  const parts: Solid[] = [
    {
      color: sign === 1 ? "var(--shoe)" : "var(--shoe-far)",
      rings: upper.map((section) => layer(...section)),
    },
    {
      color: "var(--sole)",
      rings: [
        layer(0, 10.7, 24.7, 13.5),
        layer(1.25, 12, 26.6, 14),
        layer(2, 12.35, 26.7, 14),
      ],
    },
    {
      color: "var(--midsole)",
      rings: [
        layer(1.8, 12.28, 26.6, 14),
        layer(3.6, 12.35, 26.5, 14),
        layer(4.5, 12.15, 26.3, 14),
      ],
    },
    {
      color: "var(--shoe-collar)",
      rings: [
        layer(ankleHeight + 1.25, 10.38, 12.1, 1.7, 1),
        layer(ankleHeight + 3.85, 9.7, 11.25, 1, 1.4),
      ],
    },
    {
      color: "var(--shoe-heel)",
      rings: [
        layer(4.4, 8.9, 7, -6),
        layer(9, 8, 6, -6.2),
        layer(14, 7.2, 5, -6.5),
      ],
    },
  ];
  // Follow each side of the upper, ending below the collar. Offset the
  // stripe slightly outward so it stays visible through camera rotation.
  function stripe([y, w, d, z, tilt]: Section, side: number): Ring {
    const start = 2 + (y - 4) * 0.72;
    const lo = Math.asin((start - z) / d),
      hi = Math.asin((start + 5.5 - z) / d);
    const mid = (lo + hi) / 2;
    function surface(angle: number) {
      return point(
        side * (w + 0.45) * Math.cos(angle),
        y + tilt * Math.sin(angle),
        z + (d + 0.45) * Math.sin(angle),
      );
    }
    const a = surface(lo),
      b = surface(hi);
    return [
      surface(mid),
      [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2],
      vector(side * 0.55 * Math.cos(mid), 0, 0.55 * Math.sin(mid)),
    ];
  }
  for (const side of [-1, 1]) {
    parts.push({
      color: "var(--accent)",
      rings: upper.slice(0, 6).map((section) => stripe(section, side)),
    });
  }
  for (const [z, y] of [
    [16.5, 14.3],
    [23, 11.7],
  ] as const) {
    parts.push({
      color: "var(--shoe-lace)",
      rings: [
        layer(y - 2, 6.4, 1.6, z),
        layer(y, 6.5, 1.3, z),
        layer(y + 0.35, 4.4, 0.75, z),
      ],
    });
  }
  return parts;
}
