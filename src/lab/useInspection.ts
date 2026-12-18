import { computed, ref } from "vue";
import type { useExerciseDemo } from "../exercises/presentation/useExerciseDemo";
import { getInspectionPose } from "../exercises/domain/inspection";
import { validateCycle } from "./validation";

export function useInspection(demo: ReturnType<typeof useExerciseDemo>) {
  const inspecting = ref(false);
  const { cycle, exercise, exerciseId, woman, pause } = demo;
  // The player interpolates continuously. Only inspection uses a 30 Hz grid.
  const frameCount = computed(() =>
    demo.holding.value
      ? 1
      : Math.round(exercise.value.repetition.durationMs * 0.03),
  );
  const frame = computed(() => Math.round(cycle.value * frameCount.value));
  function seek(index: number) {
    pause();
    cycle.value =
      Math.max(0, Math.min(frameCount.value, index)) / frameCount.value;
  }
  function sample(position: number) {
    const { progress } = exercise.value.repetition.sample(position);
    return getInspectionPose(exerciseId.value, woman.value, progress);
  }
  function preview(position: number) {
    try {
      return sample(position);
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  }
  const current = computed(() => preview(cycle.value));
  const checks = computed(() => validateCycle(sample, frameCount.value));
  const strip = computed(() =>
    demo.holding.value
      ? []
      : Array.from({ length: 12 }, (_, i) => {
          // Include the exact reversal once, even for asymmetric repetitions.
          const reversal = exercise.value.repetition.turnaround;
          const index = Math.round(
            (i === Math.round(12 * reversal) ? reversal : i / 12) *
              frameCount.value,
          );
          return { index, pose: preview(index / frameCount.value) };
        }),
  );
  return { inspecting, current, checks, strip, frame, frameCount, seek };
}
