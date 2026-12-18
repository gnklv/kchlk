import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import movement from "./motion";
import { lowCableSolids } from "../../illustration/lowCable";
it.each([false, true])(
  "keeps the cuff above the ankle and shoe off the ground, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const { lowCable: p } = movement.pose(i / 100, shape);
      expect(p.stackLift).toBeGreaterThan(prev);
      prev = p.stackLift;
      expect(p.attachment[2]).toBeGreaterThan(30);
      expect(p.cuff!.cuff[1]).toBeGreaterThan(p.right.ankle[1]);
      expect(p.left.hip[1]).toEqual(p.right.hip[1]);
      const parts = lowCableSolids(p, woman);
      const shoe = parts.slice(
        parts.findIndex((part) => part.group === "shin1") + 1,
        -2,
      );
      expect(shoe.length).toBeGreaterThan(0);
      for (const part of shoe)
        for (const [c, w, d] of part.rings)
          expect(c[1] - Math.hypot(w[1], d[1])).toBeGreaterThan(p.floorY);
    }
  },
);
