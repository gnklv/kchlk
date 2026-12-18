import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { straightArmPose } from "./motion";
it.each([true, false])(
  "keeps elbows soft and lifts the stack throughout the pull, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = straightArmPose(0, shape);
    let last = start;
    for (let i = 1; i <= 100; i++) {
      const p = straightArmPose(i / 100, shape);
      expect(p.stackLift).toBeGreaterThan(last.stackLift);
      expect(p.bar[1]).toBeLessThan(last.bar[1]);
      expect(p.bar[2]).toBeGreaterThan(36);
      expect(p.pulley[2] - p.bar[2]).toBeGreaterThan(35);
      for (const side of [p.left, p.right]) {
        expect(flexion(side.shoulder, side.elbow, side.grip)).toBeCloseTo(
          flexion(start.left.shoulder, start.left.elbow, start.left.grip),
          8,
        );
        expect(side.grip.slice(1)).toEqual(p.bar.slice(1));
      }
      last = p;
    }
    expect(last.bar[1]).toBeLessThan(0);
  },
);
