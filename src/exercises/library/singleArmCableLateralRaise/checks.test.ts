import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import movement from "./motion";
it.each([false, true])(
  "keeps the cable forward and the elbow bend steady, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const { lowCable: p } = movement.pose(i / 100, shape);
      const { shoulder, elbow, grip } = p.right;
      expect(p.stackLift).toBeGreaterThan(prev);
      prev = p.stackLift;
      expect(flexion(shoulder, elbow, grip) * 180).toBeCloseTo(16, 8);
      expect(grip[2]).toBeGreaterThan(50);
      expect(p.left.grip).toEqual(p.brace);
      if (i === 100) expect(shoulder[1]).toBeCloseTo(elbow[1]);
    }
  },
);
