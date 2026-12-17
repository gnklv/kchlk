import { expect, it } from "vitest";
import { getBarbellSquatPose } from "./barbellSquat";
import { getFigureProportions } from "./proportions";
import { getSquatDynamics } from "./squatDynamics";

it.each([true, false])(
  "tracks flexion and independent barbell moment arms, woman=%s",
  (woman) => {
    const proportions = getFigureProportions(woman);
    const sample = (progress: number, returning = false) =>
      getSquatDynamics(
        getBarbellSquatPose(progress, proportions),
        returning,
        proportions,
      );
    expect(sample(0).phase).toBe("top");
    expect(sample(1).phase).toBe("bottom");
    expect(sample(0.5).phase).toBe("lengthening");
    expect(sample(0.5, true)).toEqual({ ...sample(0.5), phase: "shortening" });
    const frames = Array.from({ length: 101 }, (_, i) => sample(i / 100));
    for (const name of ["quadriceps", "glutes", "rectus"] as const) {
      expect(sample(0)[name].lengthRatio).toBe(1);
      expect(
        Math.max(...frames.map((frame) => frame[name].relativeTorque)),
      ).toBeCloseTo(1);
      for (const frame of frames) {
        const { lengthRatio, thicknessRatio } = frame[name];
        expect(lengthRatio * thicknessRatio ** 2).toBeCloseTo(1);
      }
    }
    const { quadriceps, rectus, glutes } = sample(1);
    expect(quadriceps.lengthRatio).toBeCloseTo(1.18);
    expect(glutes.lengthRatio).toBeCloseTo(1.2);
    expect(rectus.lengthRatio).toBeCloseTo(1.05);
    expect(rectus.relativeTorque).toBe(quadriceps.relativeTorque);
    expect(glutes.relativeTorque).toBeLessThan(1);
    expect(sample(0).quadriceps.relativeTorque).toBeCloseTo(4 / 43);
  },
);
