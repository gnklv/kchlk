import { computed, ref } from "vue";
import {
  dumbbellBicepsCurlRepetition,
  getDumbbellBicepsCurlArm,
  sampleDumbbellBicepsCurlPath,
} from "../domain/dumbbellBicepsCurl";
import { useExercisePlayer } from "./useExercisePlayer";
import { getFigureProportions } from "./proportions";

export function useDumbbellBicepsCurl() {
  const player = useExercisePlayer(dumbbellBicepsCurlRepetition);
  const woman = ref(true);
  const trail = ref(true);
  const muscle = ref(true);
  const closeUp = ref(false);
  const offset = computed(
    () => getFigureProportions(woman.value).shoulderOffset,
  );
  const arm = computed(() =>
    getDumbbellBicepsCurlArm(player.movement.value.progress, offset.value),
  );
  const path = computed(() => sampleDumbbellBicepsCurlPath(offset.value));
  return { ...player, woman, trail, muscle, closeUp, arm, path };
}
