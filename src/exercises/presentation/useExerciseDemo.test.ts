import { effectScope, nextTick } from "vue";
import { expect, it } from "vitest";
import { exerciseIds } from "../domain/movements";
import { useExerciseDemo } from "./useExerciseDemo";

it("shares geometry across display changes and resamples only when necessary", async () => {
  const scope = effectScope();
  const demo = scope.run(useExerciseDemo)!;
  try {
    for (const id of exerciseIds) {
      demo.exerciseId.value = id;
      await nextTick();
      expect(demo.cycle.value).toBe(demo.exercise.value.initialCycle);
      demo.cycle.value = 0.24;
      const first = demo.figure.value;
      demo.muscle.value = !demo.muscle.value;
      demo.trail.value = !demo.trail.value;
      demo.closeUp.value = !demo.closeUp.value;
      expect(demo.figure.value.solids).toBe(first.solids);
      expect(demo.figure.value.path).toBe(first.path);
      if (demo.holding.value) {
        expect(demo.figure.value.path).toEqual([]);
        expect(demo.figure.value.trail).toBe(false);
        demo.toggle();
        expect(demo.playing.value).toBe(false);
      }
      demo.cycle.value = 0.76;
      expect(demo.figure.value.solids).not.toBe(first.solids);
      expect(demo.figure.value.path).toBe(first.path);
      expect(demo.phase.value).toBe(demo.exercise.value.phases[1]);
      const current = demo.figure.value;
      demo.woman.value = !demo.woman.value;
      expect(demo.figure.value.path).not.toBe(current.path);
      expect(demo.figure.value.solids).not.toBe(current.solids);
      expect(demo.figure.value.progress).toBe(current.progress);
    }
  } finally {
    scope.stop();
  }
});

it("toggles only the plates of the deadlift without resampling motion", async () => {
  const scope = effectScope();
  const demo = scope.run(useExerciseDemo)!;
  try {
    demo.exerciseId.value = "conventionalBarbellDeadlift";
    await nextTick();
    const loaded = demo.figure.value;
    demo.plates.value = false;
    const bare = demo.figure.value;
    expect(bare.marker).toBe(loaded.marker);
    expect(bare.path).toBe(loaded.path);
    expect(bare.solids.filter((s) => s.group === "barbell")).toHaveLength(1);
    expect(bare.solids.length).toBeLessThan(loaded.solids.length);
    demo.exerciseId.value = "barbellBenchPress";
    await nextTick();
    const bench = demo.figure.value;
    demo.plates.value = true;
    expect(demo.figure.value.solids).toBe(bench.solids);
  } finally {
    scope.stop();
  }
});
