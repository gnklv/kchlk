import { expect, it } from "vitest";
import { createIllustrator } from "./surface";
import { handParts, type Hold } from "./hands";
import type { Point3 } from "../domain/geometry";

const make = (hold: Hold, side: number, axis: Point3 = [1, 0, 0]) =>
  handParts([0, 0, 0], axis, [0, -59, 0], side, 1, hold);
it("uses a single skin tone for every digit even when the wrist aligns with the shaft", () => {
  for (const hold of [
    "grip",
    "underhand",
    "rack",
    "support",
    "supine",
    "overhead",
  ] as const) {
    for (const side of [-1, 1]) {
      const parts = make(hold, side, [0, 1, 0]);
      expect(parts).toHaveLength(6);
      for (const part of parts) {
        expect(part.color).toBe("var(--skin)");
        expect(part.rings.flat(2).every(Number.isFinite)).toBe(true);
      }
    }
  }
});
it("mirrors the thumb and reverses its position for underhand and overhead grips", () => {
  for (const side of [-1, 1]) {
    const thumb = (hold: Hold, axis?: Point3) =>
      make(hold, side, axis)[5]!.rings[2]![0];
    expect(thumb("grip")[0] * side).toBeLessThan(0);
    expect(thumb("underhand")[0] * side).toBeGreaterThan(0);
    expect(thumb("grip", [0, 0, 1])[2]).toBeGreaterThan(0);
    expect(thumb("overhead", [0, 0, 1])[2]).toBeLessThan(0);
  }
});
it("plants each digit on the floor with distinct fingertip positions", () => {
  const ends = make("support", 1)
    .slice(1)
    .map((p) => p.rings.at(-1)!);
  for (const [center, , depth] of ends)
    expect(center[1] - depth[1]).toBeCloseTo(0);
  expect(new Set(ends.map(([p]) => p[0])).size).toBe(5);
  expect(ends[1]![0][2]).toBeGreaterThan(ends[3]![0][2]);
});

it("traces visible fingers independently without splitting the skin fill or drawing through objects", () => {
  const draw = createIllustrator(40, -40, 40);
  const camera = { azimuthDeg: 0, elevationDeg: 0 };
  const hand = make("grip", 1);
  const visible = draw(hand, camera);
  expect(visible.paths.map((p) => p.color)).toEqual(["var(--skin)"]);
  expect(visible.fingers.match(/M/g)?.length).toBeGreaterThanOrEqual(3);
  expect(visible.fingers).not.toContain("Z");
  expect([...visible.masks.keys()]).toEqual(["hand1"]);
  const covered = draw(
    [
      ...hand,
      {
        color: "bar",
        rings: [-25, 25].map((y) => [
          [0, y, 25],
          [25, 0, 0],
          [0, 0, 2],
        ]),
      },
    ],
    camera,
  );
  expect(covered.fingers).toBe("");
  expect(draw(hand, camera).fingers).toBe(visible.fingers);
});
