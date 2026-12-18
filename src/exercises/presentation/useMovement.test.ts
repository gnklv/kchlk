import { effectScope, ref } from "vue";
import { it, expect, vi } from "vitest";
import { loadMovement, type Movement, type ExerciseId } from "../library";
import squat from "../library/barbellSquat/motion";
import bench from "../library/barbellBenchPress/motion";
import { useMovement } from "./useMovement";

vi.mock("../library", () => ({ loadMovement: vi.fn() }));

it("ignores late arrivals after switching or hiding a card", async () => {
  const scope = effectScope();
  const id = ref<ExerciseId | undefined>("barbellSquat");
  let resolve!: (m: Movement) => void;
  const late = new Promise<Movement>((done) => {
    resolve = done;
  });
  vi.mocked(loadMovement)
    .mockReturnValueOnce(late)
    .mockResolvedValueOnce(bench);
  const { movement } = scope.run(() => useMovement(() => id.value))!;
  id.value = "barbellBenchPress";
  await Promise.resolve();
  expect(movement.value).toBe(bench);
  resolve(squat);
  await late;
  expect(movement.value).toBe(bench);
  id.value = undefined;
  expect(movement.value).toBeUndefined();
  scope.stop();
});

it("can retry a failed movement without switching cards", async () => {
  const scope = effectScope();
  vi.mocked(loadMovement)
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(squat);
  const { failed, movement, retry } = scope.run(() =>
    useMovement(() => "barbellSquat"),
  )!;
  await Promise.resolve();
  expect(failed.value).toBe(true);
  retry();
  expect(failed.value).toBe(false);
  await Promise.resolve();
  expect(movement.value).toBe(squat);
  scope.stop();
});
