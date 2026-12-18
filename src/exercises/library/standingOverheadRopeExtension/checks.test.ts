import { it, expect } from "vitest";
import motion, { ropeExtensionPose } from "./motion";
import { createTorso, flexion } from "../../domain/body";
import type { Point3 } from "../../domain/geometry";
import { getFigureProportions } from "../../domain/proportions";
import { headFrame } from "../../illustration/torso";

function distance(a: Point3, b: Point3) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
it.each([false, true])(
  "keeps the rope taut behind the head and the elbows steady, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = ropeExtensionPose(0, shape);
    const head = headFrame(
      createTorso(start.center, start.pitch, shape.shoulderOffset),
      "standing",
    ).point(0, 24, 0);
    const bend = ({ shoulder, elbow, grip }: typeof start.right) =>
      180 * flexion(shoulder, elbow, grip);
    expect(bend(start.right)).toBeGreaterThan(100);
    expect(bend(ropeExtensionPose(1, shape).right)).toBeLessThan(10);
    let previous = start;
    for (let i = 1; i <= 335; i++) {
      const { progress } = motion.repetition.sample(i / 335);
      const current = ropeExtensionPose(progress, shape);
      const direction = i <= 145 ? 1 : -1;
      expect(
        direction * (current.stackLift - previous.stackLift),
      ).toBeGreaterThan(0);
      expect(current.stackLift).toBeCloseTo(
        distance(current.attachment, current.pulley) -
          distance(start.attachment, start.pulley),
        8,
      );
      for (const side of ["left", "right"] as const) {
        const arm = current[side];
        expect(arm.elbow).toEqual(start[side].elbow);
        expect(direction * (bend(previous[side]) - bend(arm))).toBeGreaterThan(
          0,
        );
        expect(distance(arm.grip, current.attachment)).toBeCloseTo(
          start.branch,
          8,
        );
      }
      // In profile both branches project onto the cable line. Its distance
      // from the skull bounds the clearance of every point on the rope.
      const [, y, z] = current.pulley;
      const [, gy, gz] = current.right.grip;
      const clearance =
        ((head[2] - z) * (gy - y) - (head[1] - y) * (gz - z)) /
        Math.hypot(gy - y, gz - z);
      expect(clearance).toBeGreaterThan(34);
      previous = current;
    }
    expect(previous).toEqual(start);
  },
);
