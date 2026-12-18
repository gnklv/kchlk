import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { lungePose } from "./motion";
import { limbs } from "../../illustration/limbs";

it.each([false, true])(
  "steps back, plants the rear toe and keeps the front leg loaded, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = lungePose(0, shape);
    const bottom = lungePose(1, shape);
    expect(start.left.ankle[2]).toBeCloseTo(start.right.ankle[2]);
    expect(bottom.left.knee[1] - 14).toBeGreaterThan(bottom.floorY);
    expect(bottom.left.knee[1] - 14).toBeLessThan(bottom.floorY + 18);
    expect(Math.abs(bottom.right.hip[1] - bottom.right.knee[1])).toBeLessThan(
      24,
    );
    for (let i = 0; i <= 100; i++) {
      const pose = lungePose(i / 100, shape);
      const { left, right, floorY } = pose;
      expect(right.ankle).toEqual(start.right.ankle);
      expect(left.knee[1] - 14).toBeGreaterThan(floorY);
      if (i >= 65) expect(left.ankle).toEqual(bottom.left.ankle);
      const sole = limbs(left, woman, -1, true, "grip", undefined, {
        shoeAngle: left.shoeAngle,
      }).find((s) => s.color === "var(--sole)")!;
      const gap =
        Math.min(
          ...sole.rings.map(([p, w, d]) => p[1] - Math.hypot(w[1], d[1])),
        ) - floorY;
      expect(gap).toBeGreaterThan(-0.05);
      if (i >= 65) expect(gap).toBeLessThan(1.5);
      if (i === 32) expect(gap).toBeGreaterThan(15);
      for (const hand of [left, right]) {
        expect(hand.grip[1] - 15).toBeGreaterThan(floorY);
        expect(Math.abs(hand.grip[0]) - 15).toBeGreaterThan(
          Math.abs(hand.hip[0]) + shape.thighRadius,
        );
      }
    }
  },
);
