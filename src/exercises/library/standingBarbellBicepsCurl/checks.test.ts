import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import movement from "./motion";

it.each([true, false])(
  "keeps the straight bar level and elbows fixed throughout the curl, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = movement.pose(0, shape).barCurl;
    let previous = -1;
    for (let i = 0; i <= 100; i++) {
      const { left, right, bar, halfGrip } = movement.pose(
        i / 100,
        shape,
      ).barCurl;
      expect(left.elbow).toEqual(start.left.elbow);
      expect(right.elbow).toEqual(start.right.elbow);
      expect(bar[2] - 3.5).toBeGreaterThan(
        bar[1] < 20 ? shape.thighRadius : shape.benchChestDepth,
      );
      for (const [sign, arm] of [
        [-1, left],
        [1, right],
      ] as const) {
        expect(arm.grip).toEqual([sign * halfGrip, bar[1], bar[2]]);
        expect(arm.plate).toEqual([sign * 132, bar[1], bar[2]]);
        expect(arm.tip).toEqual([sign * 166, bar[1], bar[2]]);
        expect(arm.elbow[0]).toBe(arm.grip[0]);
      }
      const bend = flexion(right.shoulder, right.elbow, right.grip);
      expect(bend).toBeGreaterThan(previous);
      previous = bend;
    }
  },
);
