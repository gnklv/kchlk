import type { createRepetition } from "../domain/repetition";
import { computed, ref, onUnmounted } from "vue";
export function useExercisePlayer(
  repetition: () => ReturnType<typeof createRepetition>,
) {
  const cycle = ref(repetition().turnaround * 0.64);
  const movement = computed(() => repetition().sample(cycle.value));
  const playing = ref(false);
  const speed = ref(1);
  let frame = 0;
  let last = 0;
  function advance(now: number) {
    cycle.value =
      (cycle.value +
        (Math.min(100, Math.max(0, now - last)) * speed.value) /
          repetition().durationMs) %
      1;
    last = now;
    frame = requestAnimationFrame(advance);
  }
  function pause() {
    cancelAnimationFrame(frame);
    playing.value = false;
  }
  function toggle() {
    if (playing.value) return pause();
    last = performance.now();
    playing.value = true;
    frame = requestAnimationFrame(advance);
  }
  onUnmounted(pause);
  return { movement, cycle, playing, speed, pause, toggle };
}
