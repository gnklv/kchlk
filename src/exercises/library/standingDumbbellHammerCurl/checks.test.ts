import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import movement from "./motion";
it.each([true, false])(
  "keeps both neutral grips square to the forearms and elbows fixed, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = movement.pose(0, shape).hammer;
    for (let i = 0; i <= 50; i++) {
      const { left, right } = movement.pose(i / 50, shape).hammer;
      expect(right.elbow).toEqual(start.right.elbow);
      expect(left.elbow).toEqual(start.left.elbow);
      expect(left.grip).toEqual([-right.grip[0], right.grip[1], right.grip[2]]);
      for (const { axis, grip, elbow, frontPlate, rearPlate } of [
        left,
        right,
      ]) {
        expect(Math.hypot(...axis)).toBeCloseTo(1);
        expect(Math.abs(axis[0])).toBeLessThan(0.25);
        expect(axis[1]).toBeGreaterThan(0);
        expect(
          axis[0] * (grip[0] - elbow[0]) +
            axis[1] * (grip[1] - elbow[1]) +
            axis[2] * (grip[2] - elbow[2]),
        ).toBeCloseTo(0);
        // A plate can pass ahead of the thigh as well as outside it.
        for (const [x, y, z] of [frontPlate, rearPlate]) {
          if (y < 20)
            expect(
              Math.hypot(Math.abs(x) - shape.hipOffset, z),
            ).toBeGreaterThan(shape.thighRadius + Math.hypot(15, 4));
        }
      }
    }
  },
);
