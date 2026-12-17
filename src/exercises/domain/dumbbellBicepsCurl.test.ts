import { it, expect } from "vitest";
import {
  getDumbbellBicepsCurlPose,
  dumbbellBicepsCurlRepetition as repetition,
} from "./dumbbellBicepsCurl";

it("reaches the upper limit at 40% and returns to the initial pose", () => {
  expect(repetition.durationMs).toBe(4000);
  expect(repetition.sample(0.4).progress).toBe(1);
  expect(repetition.sample(1).progress).toEqual(repetition.sample(0).progress);
  expect(repetition.sample(0.41).returning).toBe(true);
});
it("passes the same midpoint at different times with a slower return", () => {
  const up = repetition.sample(0.2);
  const down = repetition.sample(0.7);
  expect(up.progress).toBeCloseTo(0.5);
  expect(down.progress).toBeCloseTo(up.progress);
  expect(up.returning).toBe(false);
  expect(down.returning).toBe(true);
  expect(repetition.sample(0.1).progress).toBeLessThan(0.25);
  expect(repetition.sample(0.55).progress).toBeGreaterThan(0.75);
});
it("keeps the radius fixed and moves monotonically within each phase", () => {
  let previous = 0;
  for (let n = 0; n <= 100; n++) {
    const { progress } = repetition.sample(n / 100);
    const { forward, down } = getDumbbellBicepsCurlPose(progress);
    expect(Math.hypot(forward, down)).toBeCloseTo(73);
    if (n <= 40) expect(progress).toBeGreaterThanOrEqual(previous);
    else expect(progress).toBeLessThanOrEqual(previous);
    previous = progress;
  }
});
