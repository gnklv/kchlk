import { afterEach, expect, it, vi } from "vitest";
import { effectScope } from "vue";
import { cosineEase, createRepetition } from "../domain/repetition";
import { useExercisePlayer } from "./useExercisePlayer";
import { advanceCycle } from "./playerClock";

const phase = { durationMs: 500, ease: cosineEase };
const repetition = createRepetition(phase, phase);

afterEach(() => vi.unstubAllGlobals());

function setup(initialCycle?: number) {
  let now = 0,
    next = 0;
  const pending = new Map<number, FrameRequestCallback>();
  const page = Object.assign(new EventTarget(), { hidden: false });
  vi.stubGlobal("document", page);
  vi.stubGlobal("performance", { now: () => now });
  vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
    pending.set(++next, fn);
    return next;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => pending.delete(id));
  const scope = effectScope();
  const player = scope.run(() =>
    useExercisePlayer(() => repetition, initialCycle),
  )!;
  function tick(ms: number) {
    now += ms;
    const frames = [...pending.values()];
    pending.clear();
    frames.forEach((fn) => fn(now));
  }
  function hidden(value: boolean) {
    page.hidden = value;
    page.dispatchEvent(new Event("visibilitychange"));
  }
  return { player, scope, tick, hidden, pending };
}

it("limits delayed frames and ignores negative time", () => {
  expect(advanceCycle(0.25, 500, 1, 1000)).toBeCloseTo(0.35);
  expect(advanceCycle(0.25, -10, 1, 1000)).toBe(0.25);
});

it("preserves a manual endpoint until playback and applies speed without re-seeking", () => {
  const { player, scope, tick, pending } = setup(1);
  expect(player.cycle.value).toBe(1);
  expect(pending.size).toBe(0);
  player.toggle();
  tick(20);
  expect(player.cycle.value).toBeCloseTo(0.02);
  player.speed.value = 0.5;
  tick(20);
  expect(player.cycle.value).toBeCloseTo(0.03);
  player.toggle();
  tick(900);
  expect(pending.size).toBe(0);
  player.toggle();
  tick(40);
  expect(player.cycle.value).toBeCloseTo(0.05);
  scope.stop();
  expect(pending.size).toBe(0);
});

it("resumes only active playback and excludes time in a hidden tab", () => {
  const { player, scope, tick, pending, hidden } = setup();
  const start = repetition.turnaround * 0.64;
  player.toggle();
  hidden(true);
  expect(player.playing.value).toBe(true);
  expect(pending.size).toBe(0);
  tick(5000);
  hidden(false);
  hidden(false);
  expect(pending.size).toBe(1);
  tick(20);
  expect(player.cycle.value).toBeCloseTo(start + 0.02);
  hidden(true);
  player.pause();
  hidden(false);
  expect(pending.size).toBe(0);
  scope.stop();
});
