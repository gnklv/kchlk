import { expect, it } from "vitest";
import { lengths, flexion } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { getFigureProportions } from "../../domain/proportions";
import { ezExtensionPose } from "./motion";

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

it.each([true, false])(
  "keeps elbows still and the rigid EZ bar clear of the face, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = ezExtensionPose(0, shape);
    let previous = 0;
    for (let i = 0; i <= 100; i++) {
      const { left, right, contacts } = ezExtensionPose(i / 100, shape);
      expect(left.elbow).toEqual(start.left.elbow);
      expect(right.elbow).toEqual(start.right.elbow);
      expect(left.grip).toEqual([-right.grip[0], right.grip[1], right.grip[2]]);
      for (const { point, target } of contacts)
        expect(distance(point, target)).toBeLessThan(1e-8);
      expect(distance(right.shoulder, right.elbow)).toBeCloseTo(
        lengths.upperArm,
        8,
      );
      expect(distance(right.grip, right.elbow)).toBeCloseTo(
        lengths.elbowToGrip,
        8,
      );
      expect(distance(left.inner, right.tip)).toBeCloseTo(
        distance(start.left.inner, start.right.tip),
        8,
      );
      expect(right.inner[2] - 3).toBeGreaterThan(33);
      const bend = flexion(right.shoulder, right.elbow, right.grip);
      expect(bend).toBeGreaterThan(previous);
      previous = bend;
    }
    expect(previous).toBeGreaterThan(0.55);
  },
);
