import { getSquatDynamics } from "../domain/squatDynamics";
import { getBicepsDynamics } from "../domain/bicepsDynamics";
import { computed, ref, watch } from "vue";
import {
  barbellSquatRepetition,
  getBarbellSquatPose,
} from "../domain/barbellSquat";
import {
  dumbbellBicepsCurlRepetition,
  getDumbbellBicepsCurlArm,
  sampleDumbbellBicepsCurlPath,
} from "../domain/dumbbellBicepsCurl";
import { useExercisePlayer } from "./useExercisePlayer";
import { getFigureProportions } from "../domain/proportions";

export const exercises = {
  barbellSquat: {
    name: "Приседания со штангой",
    phases: ["Опускание", "Подъём"],
    muscles: "Бёдра и ягодицы",
    repetition: barbellSquatRepetition,
  },
  dumbbellBicepsCurl: {
    name: "Сгибание руки с гантелью",
    phases: ["Сгибание", "Разгибание"],
    muscles: "Бицепс",
    repetition: dumbbellBicepsCurlRepetition,
  },
};
export function useExerciseDemo() {
  const exerciseId = ref<keyof typeof exercises>("barbellSquat");
  const exercise = computed(() => exercises[exerciseId.value]);
  const player = useExercisePlayer(() => exercise.value.repetition);
  const woman = ref(false),
    muscle = ref(true),
    trail = ref(true),
    closeUp = ref(false);
  const proportions = computed(() => getFigureProportions(woman.value));
  const squat = computed(() => exerciseId.value === "barbellSquat");
  const phase = computed(
    () => exercise.value.phases[player.movement.value.returning ? 1 : 0],
  );
  const path = computed(() =>
    squat.value
      ? Array.from(
          { length: 51 },
          (_, i) => getBarbellSquatPose(i / 50, proportions.value).right.tip,
        )
      : sampleDumbbellBicepsCurlPath(proportions.value.shoulderOffset),
  );
  const figure = computed(() => {
    const common = {
      woman: woman.value,
      muscle: muscle.value,
      trail: trail.value,
      closeUp: closeUp.value,
      path: path.value,
    };
    const { progress } = player.movement.value;
    return squat.value
      ? { ...common, pose: getBarbellSquatPose(progress, proportions.value) }
      : {
          ...common,
          arm: getDumbbellBicepsCurlArm(
            progress,
            proportions.value.shoulderOffset,
          ),
        };
  });
  const dynamics = computed(() => {
    const f = figure.value;
    const { returning } = player.movement.value;
    return "pose" in f
      ? getSquatDynamics(f.pose, returning, proportions.value)
      : getBicepsDynamics(f.arm, returning);
  });
  watch(exerciseId, () => {
    player.pause();
    player.cycle.value = exercise.value.repetition.turnaround * 0.64;
  });
  return {
    ...player,
    woman,
    muscle,
    trail,
    closeUp,
    exercise,
    exerciseId,
    figure,
    dynamics,
    phase,
  };
}
