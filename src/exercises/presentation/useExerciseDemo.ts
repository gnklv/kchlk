import {
  conventionalBarbellDeadliftRepetition,
  getConventionalBarbellDeadliftPose,
} from "../domain/conventionalBarbellDeadlift";
import {
  getLatPulldownPose,
  latPulldownRepetition,
} from "../domain/latPulldown";
import {
  getDumbbellLateralRaisePose,
  dumbbellLateralRaiseRepetition,
} from "../domain/dumbbellLateralRaise";
import { muscleRoles } from "../domain/muscleRoles";
import {
  getBarbellBenchPressPose,
  barbellBenchPressRepetition,
} from "../domain/barbellBenchPress";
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
    roles: muscleRoles.barbellSquat,
    name: "Приседания со штангой",
    phases: ["Опускание", "Подъём"],
    muscles: "Бёдра и ягодицы",
    repetition: barbellSquatRepetition,
  },
  barbellBenchPress: {
    roles: muscleRoles.barbellBenchPress,
    name: "Жим штанги лёжа",
    phases: ["Опускание", "Жим"],
    muscles: "Грудь и трицепс",
    repetition: barbellBenchPressRepetition,
  },
  conventionalBarbellDeadlift: {
    roles: muscleRoles.conventionalBarbellDeadlift,
    name: "Классическая становая тяга",
    phases: ["Подъём", "Опускание"],
    muscles: "Ноги и спина",
    repetition: conventionalBarbellDeadliftRepetition,
  },
  latPulldown: {
    roles: muscleRoles.latPulldown,
    name: "Тяга верхнего блока",
    phases: ["Тяга к груди", "Возврат"],
    muscles: "Широчайшие",
    repetition: latPulldownRepetition,
  },
  dumbbellLateralRaise: {
    roles: muscleRoles.dumbbellLateralRaise,
    name: "Разведение гантелей стоя",
    phases: ["Подъём", "Опускание"],
    muscles: "Средние дельты",
    repetition: dumbbellLateralRaiseRepetition,
  },
  dumbbellBicepsCurl: {
    roles: muscleRoles.dumbbellBicepsCurl,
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
  const bench = computed(() => exerciseId.value === "barbellBenchPress");
  const deadlift = computed(
    () => exerciseId.value === "conventionalBarbellDeadlift",
  );
  const squat = computed(() => exerciseId.value === "barbellSquat");
  const phase = computed(
    () => exercise.value.phases[player.movement.value.returning ? 1 : 0],
  );
  const path = computed(() => {
    const shape = proportions.value;
    if (exerciseId.value === "dumbbellBicepsCurl")
      return sampleDumbbellBicepsCurlPath(shape.shoulderOffset);
    if (exerciseId.value === "dumbbellLateralRaise")
      return Array.from(
        { length: 51 },
        (_, i) => getDumbbellLateralRaisePose(i / 50, shape).right.grip,
      );
    const pose =
      exerciseId.value === "latPulldown"
        ? getLatPulldownPose
        : deadlift.value
          ? getConventionalBarbellDeadliftPose
          : bench.value
            ? getBarbellBenchPressPose
            : getBarbellSquatPose;
    return Array.from({ length: 51 }, (_, i) => pose(i / 50, shape).right.tip);
  });
  const figure = computed(() => {
    const common = {
      woman: woman.value,
      muscle: muscle.value,
      trail: trail.value,
      closeUp: closeUp.value,
      path: path.value,
    };
    const { progress } = player.movement.value;
    if (exerciseId.value === "dumbbellLateralRaise")
      return {
        ...common,
        raise: getDumbbellLateralRaisePose(progress, proportions.value),
      };
    if (exerciseId.value === "latPulldown")
      return {
        ...common,
        pulldown: getLatPulldownPose(progress, proportions.value),
      };
    if (deadlift.value)
      return {
        ...common,
        deadlift: getConventionalBarbellDeadliftPose(
          progress,
          proportions.value,
        ),
      };
    if (bench.value)
      return {
        ...common,
        bench: getBarbellBenchPressPose(progress, proportions.value),
      };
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
    if ("raise" in f || "pulldown" in f || "bench" in f || "deadlift" in f)
      return;
    return "pose" in f
      ? getSquatDynamics(f.pose, returning, proportions.value)
      : getBicepsDynamics(f.arm, returning);
  });
  watch(exerciseId, () => {
    player.pause();
    player.cycle.value =
      exercise.value.repetition.turnaround * (deadlift.value ? 0.32 : 0.64);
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
