import { expect, it } from "vitest";
import { changeVisibility, delay, fire, type Trial } from "./trials";
function sample(): Trial {
  return {
    id: "a",
    engine: "Web Worker",
    scenario: "locked",
    seconds: 15,
    start: 1000,
    end: 16000,
    state: "pending",
    standalone: true,
    offline: true,
    ru: true,
    notify: true,
  };
}
it("distinguishes scheduling delay from delivery and ignores duplicate callbacks", () => {
  const run = sample();
  expect(delay(run)).toBeUndefined();
  expect(fire(run, 16004)).toBe(true);
  expect(fire(run, 20000)).toBe(false);
  expect(delay(run)).toBe(4);
  expect(run.notification).toBe("requested");
  expect(run.observed).toBeUndefined();
});
it("records a late callback but suppresses the expired alert", () => {
  const run = sample();
  fire(run, 27000);
  expect(run.notification).toBe("stale");
  expect(delay(run)).toBe(11000);
});
it("keeps timing without notification permission", () => {
  const run = sample();
  run.notify = false;
  fire(run, 16000);
  expect(delay(run)).toBe(0);
  expect(run.notification).toBeUndefined();
});
it("does not fire a cancelled timer", () => {
  const run = sample();
  run.state = "cancelled";
  expect(fire(run, 16000)).toBe(false);
  expect(run.fired).toBeUndefined();
});
it("keeps the first background interval even when a worker finishes before returning", () => {
  const run = sample();
  changeVisibility(run, true, 1200);
  fire(run, 16000);
  changeVisibility(run, false, 22000);
  changeVisibility(run, true, 23000);
  changeVisibility(run, false, 24000);
  expect([run.hidden, run.fired, run.returned]).toEqual([1200, 16000, 22000]);
});
