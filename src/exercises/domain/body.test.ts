import { expect, it } from "vitest";
import { getBarbellSquatPose } from "./barbellSquat";
import { createTorso, flexion, lengths, standingLeg } from "./body";
import { getDumbbellBicepsCurlArm } from "./dumbbellBicepsCurl";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

it("measures flexion in the body's frame, including straight and folded limbs", () => {
  for (const pitch of [0, 0.2, 1.2]) {
    const { point } = createTorso([13, -15, 26], pitch, 46);
    const a = point(0, 64, 0),
      joint = point(0, 0, 0);
    expect(flexion(a, joint, point(0, -73, 0))).toBeCloseTo(0);
    expect(flexion(a, joint, point(0, 0, 73))).toBeCloseTo(0.5);
    expect(flexion(a, joint, point(0, 73, 0))).toBeCloseTo(1);
    expect(() => flexion(joint, joint, a)).toThrow(RangeError);
  }
});

it.each([true, false])(
  "preserves the same proportions across exercises (woman=%s)",
  (woman) => {
    const shape = getFigureProportions(woman);
    for (const side of [-1, 1] as const) {
      const leg = standingLeg(side, shape.hipOffset);
      expect(distance(leg.hip, leg.knee)).toBeCloseTo(lengths.thigh);
      expect(distance(leg.knee, leg.ankle)).toBeCloseTo(lengths.shin);
    }
    let previous = -1;
    for (let i = 0; i <= 100; i++) {
      const arm = getDumbbellBicepsCurlArm(i / 100, shape.shoulderOffset);
      const squat = getBarbellSquatPose(i / 100, shape).right;
      for (const pose of [arm, squat]) {
        expect(distance(pose.shoulder, pose.elbow)).toBeCloseTo(
          lengths.upperArm,
        );
        expect(distance(pose.elbow, pose.grip)).toBeCloseTo(
          lengths.elbowToGrip,
        );
      }
      const bend = flexion(arm.shoulder, arm.elbow, arm.grip);
      expect(bend).toBeGreaterThan(previous);
      previous = bend;
    }
  },
);
