import { computed, onScopeDispose, ref } from "vue";
import type { Timeline } from "../domain/repetition";
import { advanceCycle } from "./playerClock";

export function useExercisePlayer(
  repetition: () => Timeline,
  initialCycle = repetition().turnaround * 0.64,
) {
  const cycle = ref(initialCycle);
  const movement = computed(() => repetition().sample(cycle.value));
  const playing = ref(false);
  const speed = ref(1);
  let frame: number | undefined;
  let last = 0;

  function advance(now: number) {
    cycle.value = advanceCycle(
      cycle.value,
      now - last,
      speed.value,
      repetition().durationMs,
    );
    last = now;
    frame = requestAnimationFrame(advance);
  }
  function stopClock() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }
  // Keep playback intent while hidden, discarding time spent off screen.
  function syncVisibility() {
    if (document.hidden) return stopClock();
    if (frame !== undefined) return;
    last = performance.now();
    frame = requestAnimationFrame(advance);
  }
  function pause() {
    if (!playing.value) return;
    document.removeEventListener("visibilitychange", syncVisibility);
    stopClock();
    playing.value = false;
  }
  function toggle() {
    if (repetition().kind === "hold") return;
    if (playing.value) return pause();
    playing.value = true;
    document.addEventListener("visibilitychange", syncVisibility);
    syncVisibility();
  }
  onScopeDispose(pause);
  return { movement, cycle, playing, speed, pause, toggle };
}
