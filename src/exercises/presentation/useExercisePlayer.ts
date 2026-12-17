import { ref, onUnmounted } from "vue";
export function useExercisePlayer() {
  const cycle = ref(0.32);
  const playing = ref(false);
  const speed = ref(1);
  let frame = 0;
  let last = 0;
  function advance(now: number) {
    cycle.value =
      (cycle.value +
        (Math.min(100, Math.max(0, now - last)) * speed.value) / 4000) %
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
  return { cycle, playing, speed, pause, toggle };
}
