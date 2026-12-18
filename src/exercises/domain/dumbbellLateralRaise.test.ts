import { expect, it } from "vitest";
import { flexion, lengths } from "./body";
import {
  getDumbbellLateralRaisePose,
  dumbbellLateralRaiseRepetition as rep,
} from "./dumbbellLateralRaise";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

function delta(a: Point3, b: Point3): Point3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a: Point3, b: Point3) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// Bound each plate by a sphere, and the thigh by a hip-to-knee capsule.
function clearance(plate: Point3, hip: Point3, knee: Point3, radius: number) {
  const along = delta(knee, hip);
  const offset = delta(plate, hip);
  const t = Math.max(0, Math.min(1, dot(offset, along) / dot(along, along)));
  return (
    Math.hypot(...offset.map((v, i) => v - t * along[i]!)) -
    radius -
    Math.hypot(15, 4)
  );
}

it.each([false, true])(
  "raises both dumbbells together to shoulder height with a stable base, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const pose = (cycle: number) =>
      getDumbbellLateralRaisePose(rep.sample(cycle).progress, shape);
    const start = pose(0),
      top = pose(rep.turnaround);
    expect(pose(1)).toEqual(start);
    expect(top.right.shoulder[1]).toBeGreaterThan(start.right.shoulder[1]);
    expect(top.right.grip[1]).toBeCloseTo(top.right.shoulder[1], 8);
    expect(top.right.elbow[1]).toBeCloseTo(top.right.shoulder[1], 8);
    expect(top.right.axis[1]).toBeCloseTo(0, 8);
    let previous = start;
    let gap = Infinity;
    for (let i = 0; i <= 120; i++) {
      const cycle = i / 120;
      const current = pose(cycle);
      const { left, right } = current;
      expect(left.grip).toEqual([-right.grip[0], right.grip[1], right.grip[2]]);
      expect(
        (right.grip[1] - previous.right.grip[1]) *
          (cycle <= rep.turnaround ? 1 : -1),
      ).toBeGreaterThanOrEqual(0);
      for (const key of ["left", "right"] as const) {
        const {
          ankle,
          knee,
          hip,
          clavicle,
          shoulder,
          elbow,
          grip,
          axis,
          frontPlate,
          rearPlate,
        } = current[key];
        expect(ankle).toEqual(start[key].ankle);
        expect(hip).toEqual(start[key].hip);
        expect(Math.hypot(...delta(shoulder, clavicle))).toBeCloseTo(
          Math.hypot(shape.shoulderOffset - 10, 11),
          8,
        );
        expect(Math.hypot(...delta(elbow, shoulder))).toBeCloseTo(
          lengths.upperArm,
          8,
        );
        expect(Math.hypot(...delta(grip, elbow))).toBeCloseTo(
          lengths.elbowToGrip,
          8,
        );
        expect(180 * flexion(shoulder, elbow, grip)).toBeCloseTo(12, 8);
        expect(dot(delta(grip, elbow), axis)).toBeCloseTo(0, 8);
        expect(axis[2]).toBeGreaterThan(0);
        expect(Math.hypot(...axis)).toBeCloseTo(1, 8);
        expect(dot(delta(frontPlate, grip), axis)).toBeCloseTo(20, 8);
        expect(dot(delta(rearPlate, grip), axis)).toBeCloseTo(-20, 8);
        for (const plate of [frontPlate, rearPlate])
          gap = Math.min(gap, clearance(plate, hip, knee, shape.thighRadius));
      }
      previous = current;
    }
    expect(gap).toBeGreaterThan(0);
  },
);
