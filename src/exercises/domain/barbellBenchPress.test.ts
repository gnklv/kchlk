import { expect, it } from "vitest";
import {
  barbellBenchPressRepetition,
  benchFloorZ,
  getBarbellBenchPressPose,
} from "./barbellBenchPress";
import { lengths } from "./body";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

it.each([false, true])(
  "preserves grip, supports and reach throughout the bench press, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (progress: number) => getBarbellBenchPressPose(progress, shape);
    const start = at(0);
    const bottom = at(1);
    expect(start.bar[1]).toBe(lengths.torso);
    expect(bottom.bar[1]).toBe(82);
    // Surface heights at the contact point on the two illustrated chests.
    expect(bottom.bar[2] - 3.5).toBeCloseTo(woman ? 42.25 : 34.45, 0);
    for (const key of ["left", "right"] as const) {
      const { shoulder, grip } = start[key];
      expect(distance(shoulder, grip)).toBeCloseTo(
        lengths.upperArm + lengths.elbowToGrip,
        1,
      );
      expect(bottom[key].elbow[0]).toBeCloseTo(grip[0]);
      expect(bottom[key].elbow[1]).toBeCloseTo(bottom.bar[1]);
    }
    let prev = start;
    for (let i = 1; i <= 100; i++) {
      const pose = at(i / 100);
      expect(pose.bar[2]).toBeLessThan(prev.bar[2]);
      expect(pose.bar[1]).toBeLessThanOrEqual(prev.bar[1]);
      expect(pose.bar[2]).toBeGreaterThanOrEqual(bottom.bar[2]);
      expect(distance(pose.left.grip, pose.right.grip)).toBeCloseTo(
        start.halfGrip * 2,
      );
      for (const key of ["left", "right"] as const) {
        const { hip, knee, ankle, shoulder, elbow, grip, plate, tip } =
          pose[key];
        expect(distance(hip, knee)).toBeCloseTo(lengths.thigh);
        expect(distance(knee, ankle)).toBeCloseTo(lengths.shin);
        expect(ankle).toEqual(start[key].ankle);
        expect(ankle[2] - 18).toBe(benchFloorZ);
        expect(distance(elbow, shoulder)).toBeCloseTo(lengths.upperArm);
        expect(distance(elbow, grip)).toBeCloseTo(lengths.elbowToGrip);
        expect(Math.abs(elbow[0])).toBeGreaterThan(shape.shoulderOffset);
        expect(Math.abs(elbow[0]) + shape.armRadius).toBeLessThan(
          Math.abs(plate[0]) - 7,
        );
        for (const point of [grip, plate, tip])
          expect(point.slice(1)).toEqual(pose.bar.slice(1));
      }
      prev = pose;
    }
  },
);

it("returns to lockout after a slower lowering phase", () => {
  const rep = barbellBenchPressRepetition;
  expect(rep.turnaround).toBeGreaterThan(0.5);
  expect(rep.sample(rep.turnaround).progress).toBe(1);
  expect(rep.sample(1)).toEqual(rep.sample(0));
});
