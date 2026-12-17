import { expect, it } from "vitest";
import { getBicepsDynamics } from "./bicepsDynamics";
import { getDumbbellBicepsCurlArm } from "./dumbbellBicepsCurl";

function sample(progress: number, returning = false) {
  return getBicepsDynamics(getDumbbellBicepsCurlArm(progress, 46), returning);
}

it("preserves illustrative volume between the two endpoints", () => {
  expect(sample(0, true)).toMatchObject({ phase: "bottom", lengthRatio: 1 });
  expect(sample(1)).toMatchObject({ phase: "top", lengthRatio: 0.76 });
  for (const progress of [0, 0.5, 1]) {
    const { lengthRatio, thicknessRatio } = sample(progress);
    expect(lengthRatio * thicknessRatio ** 2).toBeCloseTo(1);
  }
});

it("peaks at horizontal grip alignment and only changes phase on return", () => {
  const horizontal = (90 - 10) / 126;
  const up = sample(horizontal);
  expect(up.phase).toBe("shortening");
  expect(up.relativeTorque).toBeCloseTo(1);
  expect(sample(0).relativeTorque).toBeCloseTo(Math.sin(Math.PI / 18));
  expect(sample(1).relativeTorque).toBeLessThan(up.relativeTorque);
  expect(sample(horizontal, true)).toEqual({ ...up, phase: "lengthening" });
});
