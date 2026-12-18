import { shallowRef, ref, watch } from "vue";
import { loadMovement, type Movement, type ExerciseId } from "../library";

// A stale request must not install a pose after the card is recycled or hidden.
export function useMovement(request: () => ExerciseId | undefined) {
  const movement = shallowRef<Movement>();
  const failed = ref(false);
  const attempt = ref(0);
  watch(
    [request, attempt],
    async ([id], _, onCleanup) => {
      let active = true;
      onCleanup(() => {
        active = false;
      });
      movement.value = undefined;
      failed.value = false;
      if (!id) return;
      try {
        const loaded = await loadMovement(id);
        if (active) movement.value = loaded;
      } catch {
        if (active) failed.value = true;
      }
    },
    { immediate: true, flush: "sync" },
  );
  return {
    movement,
    failed,
    retry() {
      attempt.value++;
    },
  };
}
