import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import movement from "./motion";
it.each([true, false])(
  "maintains dumbbell clearance and soft elbows during adduction, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const { right: start } = movement.pose(0, shape).fly;
    const initial = flexion(start.shoulder, start.elbow, start.grip);
    expect(initial).toBeGreaterThan(0.05);
    expect(initial).toBeLessThan(0.2);
    let previous = Infinity;
    for (let i = 0; i <= 100; i++) {
      const { left, right } = movement.pose(i / 100, shape).fly;
      expect(left.grip).toEqual([-right.grip[0], right.grip[1], right.grip[2]]);
      expect(right.grip[0]).toBeLessThan(previous);
      previous = right.grip[0];
      expect(flexion(right.shoulder, right.elbow, right.grip)).toBeCloseTo(
        initial,
        8,
      );
      expect(right.frontPlate[0]).toBeGreaterThan(15);
      expect(right.rearPlate[0]).toBeGreaterThan(15);
      expect(right.elbow[2]).toBeGreaterThan(0);
    }
  },
);
