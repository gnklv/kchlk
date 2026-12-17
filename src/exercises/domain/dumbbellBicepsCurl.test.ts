import { it, expect } from "vitest";
import { getDumbbellBicepsCurlPose } from "./dumbbellBicepsCurl";
it("returns to the initial pose after a full repetition", () => {
  expect(getDumbbellBicepsCurlPose(1)).toEqual(getDumbbellBicepsCurlPose(0));
  expect(getDumbbellBicepsCurlPose(0.5).progress).toBe(1);
});
it("keeps forearm length constant and retraces the path", () => {
  for (let n = 0; n <= 50; n++) {
    const t = n / 100;
    const { forward, down } = getDumbbellBicepsCurlPose(t);
    expect(Math.hypot(forward, down)).toBeCloseTo(73);
    expect(getDumbbellBicepsCurlPose(1 - t).forward).toBeCloseTo(forward);
    expect(getDumbbellBicepsCurlPose(1 - t).down).toBeCloseTo(down);
  }
});
