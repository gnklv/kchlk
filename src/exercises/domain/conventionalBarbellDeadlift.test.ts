import { expect, it } from "vitest";
import {
  conventionalBarbellDeadliftRepetition as repetition,
  deadliftPlateRadius,
  getConventionalBarbellDeadliftPose,
} from "./conventionalBarbellDeadlift";
import { lengths } from "./body";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
function shaftDistance(bar: Point3, a: Point3, b: Point3) {
  const y = b[1] - a[1],
    z = b[2] - a[2];
  const t = Math.max(
    0,
    Math.min(1, ((bar[1] - a[1]) * y + (bar[2] - a[2]) * z) / (y * y + z * z)),
  );
  return Math.hypot(bar[1] - a[1] - t * y, bar[2] - a[2] - t * z);
}
it.each([false, true])(
  "maintains reach, planted feet and clearance during a complete deadlift, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (progress: number) =>
      getConventionalBarbellDeadliftPose(progress, shape);
    expect(at(0).bar[1] - deadliftPlateRadius).toBe(-210);
    expect(at(1).pitch).toBeCloseTo(0, 6);
    let previous = at(0);
    let passes = 0;
    let shin = 100,
      lower = 100,
      upper = 100;
    for (let i = 0; i <= 440; i++) {
      const movement = repetition.sample(i / 440);
      const pose = at(movement.progress);
      const { bar, left, right } = pose;
      expect(
        (bar[1] - previous.bar[1]) * (i <= 200 ? 1 : -1),
      ).toBeGreaterThanOrEqual(-1e-8);
      expect(pose.pitch).toBeGreaterThanOrEqual(-1e-8);
      if (
        (bar[1] - right.knee[1]) * (previous.bar[1] - previous.right.knee[1]) <
        0
      ) {
        passes++;
        expect(right.knee[2]).toBeLessThan(3);
      }
      for (const side of [left, right]) {
        const { ankle, knee, hip, shoulder, elbow, grip } = side;
        expect(ankle).toEqual([Math.sign(ankle[0]) * 32, -193, 0]);
        expect(distance(ankle, knee)).toBeCloseTo(lengths.shin, 7);
        expect(distance(knee, hip)).toBeCloseTo(lengths.thigh, 7);
        expect(distance(shoulder, elbow)).toBeCloseTo(lengths.upperArm, 7);
        expect(distance(elbow, grip)).toBeCloseTo(lengths.elbowToGrip, 7);
        expect(distance(shoulder, grip)).toBeCloseTo(
          lengths.upperArm + lengths.elbowToGrip,
          7,
        );
        expect(Math.abs(grip[0])).toBeGreaterThan(Math.abs(knee[0]) + 14);
        for (const point of [grip, side.plate, side.tip])
          expect(point.slice(1)).toEqual(bar.slice(1));
      }
      const { knee, hip, ankle } = right;
      const mid: Point3 = [0, (knee[1] + hip[1]) / 2, (knee[2] + hip[2]) / 2];
      shin = Math.min(shin, shaftDistance(bar, ankle, knee));
      lower = Math.min(lower, shaftDistance(bar, knee, mid));
      upper = Math.min(upper, shaftDistance(bar, mid, hip));
      previous = pose;
    }
    expect(passes).toBe(2);
    expect(previous).toEqual(at(0));
    // Conservative sagittal envelopes near the shaft, including its radius.
    expect(shin).toBeGreaterThan(15 + 3.5);
    expect(lower).toBeGreaterThan(19 + 3.5);
    expect(upper).toBeGreaterThan(shape.thighRadius + 3.5);
  },
);
