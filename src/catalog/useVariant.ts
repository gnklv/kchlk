import { ref, shallowRef, computed, onScopeDispose, watch } from "vue";
import {
  loadMovement,
  type ExerciseId,
  type Movement,
} from "../exercises/library";
import { variantsFor } from "./variants";

export function useVariant(
  current: () => ExerciseId,
  commit: (id: ExerciseId) => void,
  load = loadMovement,
) {
  const pending = ref<ExerciseId>();
  const unavailable = ref<ExerciseId>();
  const preview = shallowRef<{ id: ExerciseId; motion: Movement }>();
  const group = computed(() => variantsFor(pending.value ?? current()));
  let request = 0;
  function cancel() {
    request++;
    pending.value = undefined;
    unavailable.value = undefined;
  }
  onScopeDispose(cancel);
  watch(current, cancel, { flush: "sync" });
  async function pick(id: ExerciseId) {
    if (!group.value?.ids.includes(id)) return;
    cancel();
    if (current() === id) return;
    const token = request;
    pending.value = id;
    try {
      const motion = await load(id);
      if (token !== request) return;
      preview.value = { id, motion };
    } catch {
      if (token === request) {
        pending.value = undefined;
        unavailable.value = id;
      }
      return;
    }
    commit(id);
  }
  const prepared = computed(() =>
    preview.value?.id === current() ? preview.value.motion : undefined,
  );
  return { pick, group, pending, unavailable, prepared };
}
