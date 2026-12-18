import { it, expect } from "vitest";
import motion from "./motion";
import { standingLeg } from "../../domain/body";
import { getFigureProportions } from "../../domain/proportions";

it.each([true, false])(
  "presses overhead without leg drive, trunk lean or head contact, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    for (let i = 0; i <= 100; i++) {
      const { standingPress: p } = motion.pose(i / 100, shape);
      expect(p.center).toEqual([0, 0, 0]);
      expect(p.pitch).toBe(0);
      expect(p.left.grip).toEqual([
        -p.right.grip[0],
        p.right.grip[1],
        p.right.grip[2],
      ]);
      for (const sign of [-1, 1] as const) {
        const side = sign === 1 ? p.right : p.left;
        expect(side).toMatchObject(standingLeg(sign, shape.hipOffset));
        expect(side.grip[1]).toBeGreaterThan(side.elbow[1]);
        if (i === 100)
          expect(side.grip[1] - side.shoulder[1]).toBeGreaterThan(135);
        for (const [x, y] of [side.rearPlate, side.frontPlate]) {
          expect(Math.hypot(x, Math.max(0, y - 195))).toBeGreaterThan(25 + 18);
        }
      }
    }
  },
);
