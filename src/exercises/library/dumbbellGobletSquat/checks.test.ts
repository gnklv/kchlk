import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { gobletPose } from "./motion";
import { buildSolids } from "../../illustration/model";
it.each([false, true])(
  "holds one upright dumbbell with both hands and keeps heels down, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = gobletPose(0, shape);
    let last = start;
    for (let i = 1; i <= 100; i++) {
      const pose = gobletPose(i / 100, shape);
      const { frontPlate: top, rearPlate: bottom } = pose.weight;
      expect(top[2]).toBe(bottom[2]);
      expect(pose.right.tip).toEqual([0, top[1], top[2] + 15]);
      expect(top[1] - bottom[1]).toBeCloseTo(40);
      expect(top[1]).toBeLessThan(last.weight.frontPlate[1]);
      const trunk = buildSolids({ goblet: pose, woman }).find(
        (s) => s.group === (woman ? "top" : "torso"),
      )!;
      for (const [[, y, z], , [, dy, dz]] of trunk.rings) {
        if (Math.abs(y + dy - top[1]) < 7)
          expect(top[2] - 15).toBeGreaterThan(z + dz - 1);
      }
      for (const side of ["left", "right"] as const) {
        expect(pose[side].ankle).toEqual(start[side].ankle);
        expect(pose[side].grip[2]).toBe(top[2]);
        expect(pose[side].grip[1]).toBeCloseTo(top[1] - 11);
        expect(Math.abs(pose[side].grip[0])).toBeLessThan(15);
        expect(Math.abs(pose[side].elbow[0])).toBeLessThan(
          Math.abs(pose[side].knee[0]),
        );
      }
      last = pose;
    }
    expect(last.right.hip[1]).toBeLessThan(last.right.knee[1]);
  },
);
