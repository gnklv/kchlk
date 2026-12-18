import { expect, it } from "vitest";
import { bentOverRowPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";

it.each([true, false])(
  "holds the hinge, clears the knees and raises the bar symmetrically, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = bentOverRowPose(0, shape);
    let previous = start;
    for (let i = 1; i <= 100; i++) {
      const pose = bentOverRowPose(i / 100, shape);
      expect(pose.center).toEqual(start.center);
      expect(pose.pitch).toBe(start.pitch);
      expect(pose.bar[1]).toBeGreaterThan(previous.bar[1]);
      expect(pose.bar[2]).toBeLessThan(previous.bar[2]);
      expect(pose.right.grip[0]).toBe(start.halfGrip);
      expect(pose.left.grip.slice(1)).toEqual(pose.right.grip.slice(1));
      expect(pose.right.knee).toEqual(start.right.knee);
      expect(
        Math.hypot(
          pose.bar[1] - pose.right.knee[1],
          pose.bar[2] - pose.right.knee[2],
        ),
      ).toBeGreaterThan(14.6 + 3.5);
      previous = pose;
    }
  },
);
