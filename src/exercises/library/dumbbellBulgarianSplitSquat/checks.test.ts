import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { limbs } from "../../illustration/limbs";
import { splitBench } from "../../illustration/splitBench";
import { splitBenchSupport as support } from "../../equipment/dimensions";
import { splitSquatPose } from "./motion";

it.each([false, true])(
  "maintains both supports throughout the split squat, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = splitSquatPose(0, shape);
    const [center, vertical] = splitBench()[0]!.rings[1]!;
    const top = center[1] + vertical[1];
    expect(top).toBe(support.padY);
    let previous = 0;
    for (let i = 0; i <= 100; i++) {
      const { left, right, floorY } = splitSquatPose(i / 100, shape);
      expect(left.ankle).toEqual(start.left.ankle);
      expect(right.ankle).toEqual(start.right.ankle);
      expect(left.knee[1] - 14).toBeGreaterThan(floorY);
      const bend = flexion(right.hip, right.knee, right.ankle);
      expect(bend).toBeGreaterThan(previous);
      previous = bend;
      for (const sign of [-1, 1] as const) {
        const side = sign === 1 ? right : left;
        const color = sign === 1 ? "var(--sole)" : "var(--shoe-far)";
        const shoe = limbs(side, woman, sign, true, "grip", undefined, {
          shoeAngle: side.shoeAngle,
        }).find((s) => s.color === color)!;
        const bottom = Math.min(
          ...shoe.rings.map(([p, w, d]) => p[1] - Math.hypot(w[1], d[1])),
        );
        expect(bottom).toBeCloseTo(sign === 1 ? floorY : top, 2);
        expect(Math.abs(side.grip[0]) - 15).toBeGreaterThan(
          Math.abs(side.hip[0]) + shape.thighRadius,
        );
      }
    }
    expect(previous).toBeGreaterThan(0.5);
  },
);
