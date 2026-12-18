import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { romanianPose } from "../../families/romanianHinge";
import movement from "./motion";
it.each([false, true])(
  "shares the Romanian hinge while clearing both legs with free weights, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    let previous = Infinity;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const { dumbbellHinge: pose } = movement.pose(t, shape);
      const reference = romanianPose(t, shape);
      expect(pose.center).toEqual(reference.center);
      expect(pose.right.grip[1]).toBeLessThan(previous);
      previous = pose.right.grip[1];
      for (const side of ["left", "right"] as const) {
        const { knee, ankle, shoulder, elbow, grip, frontPlate, rearPlate } =
          pose[side];
        expect(knee).toEqual(reference[side].knee);
        expect(ankle).toEqual(reference[side].ankle);
        expect(flexion(shoulder, elbow, grip)).toBeLessThan(1e-6);
        for (const plate of [frontPlate, rearPlate]) {
          expect(Math.abs(plate[0]) - 15).toBeGreaterThan(
            Math.abs(knee[0]) + shape.thighRadius,
          );
          expect(plate[1] - 15).toBeGreaterThan(-210);
        }
      }
    }
  },
);
