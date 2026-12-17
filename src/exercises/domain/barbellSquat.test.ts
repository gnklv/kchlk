import { expect, it } from "vitest";
import { getBarbellSquatPose, barbellSquatRepetition } from "./barbellSquat";
import type { Point3 } from "./geometry";

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
it.each([
  { hipOffset: 21, shoulderOffset: 46 },
  { hipOffset: 24, shoulderOffset: 37 },
])(
  "maintains stance, segment lengths and bar contact for %o",
  (proportions) => {
    const start = getBarbellSquatPose(0, proportions);
    let previous = start;
    for (let i = 0; i <= 100; i++) {
      const pose = getBarbellSquatPose(i / 100, proportions);
      for (const key of ["left", "right"] as const) {
        const leg = pose[key];
        expect(distance(leg.clavicle, leg.shoulder)).toBeCloseTo(
          distance(start[key].clavicle, start[key].shoulder),
        );
        expect(distance(leg.elbow, pose.center)).toBeCloseTo(
          distance(start[key].elbow, start.center),
        );
        expect(distance(leg.elbow, leg.clavicle)).toBeCloseTo(
          distance(start[key].elbow, start[key].clavicle),
        );
        expect(distance(leg.shoulder, leg.elbow)).toBeCloseTo(64);
        expect(distance(leg.elbow, leg.grip)).toBeCloseTo(65);
        expect(leg.elbow[1]).toBeLessThan(leg.shoulder[1]);
        expect(leg.ankle).toEqual(start[key].ankle);
        expect(distance(leg.ankle, leg.knee)).toBeCloseTo(96);
        expect(distance(leg.hip, leg.knee)).toBeCloseTo(101);
        expect(distance(leg.shoulder, leg.grip)).toBeCloseTo(
          distance(start[key].shoulder, start[key].grip),
        );
        expect(leg.grip.slice(1)).toEqual(pose.bar.slice(1));
        expect(leg.tip.slice(1)).toEqual(pose.bar.slice(1));
      }
      expect(pose.bar[2]).toBeCloseTo(9);
      expect(pose.bar[1]).toBeLessThanOrEqual(previous.bar[1]);
      expect(pose.center[1]).toBeLessThanOrEqual(previous.center[1]);
      expect(distance(pose.left.grip, pose.right.grip)).toBeCloseTo(198);
      previous = pose;
    }
  },
);
it("returns to standing after a longer descent", () => {
  expect(barbellSquatRepetition.turnaround).toBeCloseTo(2400 / 4200);
  expect(
    barbellSquatRepetition.sample(barbellSquatRepetition.turnaround).progress,
  ).toBe(1);
  expect(barbellSquatRepetition.sample(1).progress).toBe(0);
});
