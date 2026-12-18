import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { assistedPose } from "./motion";
import { assistedPullUpSolids } from "../../illustration/assistedPullUp";
it.each([true, false])(
  "keeps the neutral-grip elbows tucked throughout the pull, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (progress: number) => assistedPose(progress, shape);
    let last = at(0);
    for (let i = 1; i <= 100; i++) {
      const pose = at(i / 100);
      for (const side of ["left", "right"] as const) {
        const { shoulder, elbow, grip } = pose[side];
        // Model-space tolerances for the drawing, not prescribed joint angles.
        const outward = (side === "left" ? -1 : 1) * (elbow[0] - shoulder[0]);
        expect(outward).toBeGreaterThan(0);
        expect(outward).toBeLessThan(20);
        expect(elbow[2]).toBeGreaterThan(shoulder[2]);
        expect(elbow[1]).toBeLessThan(grip[1]);
        expect(elbow[1] - shoulder[1]).toBeLessThan(
          last[side].elbow[1] - last[side].shoulder[1],
        );
        if (i === 100) {
          expect(elbow[1]).toBeLessThan(shoulder[1] - 40);
          expect(Math.abs(elbow[2] - grip[2])).toBeLessThan(5);
        }
      }
      last = pose;
    }
  },
);
it.each([true, false])(
  "keeps hands fixed, both knees supported and weight opposed, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = assistedPose(0, shape);
    let prev = start;
    for (let i = 1; i <= 100; i++) {
      const now = assistedPose(i / 100, shape);
      expect(now.padY).toBeGreaterThan(prev.padY);
      expect(now.counterY + now.padY).toBeCloseTo(
        start.counterY + start.padY,
        8,
      );
      const [p, , d] = assistedPullUpSolids(now, woman)[0]!.rings[1]!;
      for (const side of ["left", "right"] as const) {
        expect(now[side].grip).toEqual(start[side].grip);
        expect(now[side].knee[1] - 14).toBeCloseTo(p[1] + d[1], 8);
        expect(now[side].ankle[2]).toBeCloseTo(start[side].ankle[2]);
      }
      prev = now;
    }
  },
);
