import { buildSolids, type Figure } from "../illustration/model";
import { computed, ref, watch } from "vue";
import type { ExerciseId, Movement } from "../library";
import { getFigureProportions } from "../domain/proportions";
import { exerciseDemo } from "./exercises";
import { useExercisePlayer } from "./useExercisePlayer";

export function useMotionPlayer(
  resolve: (id: ExerciseId) => Movement,
  initial: ExerciseId = "barbellSquat",
  woman = ref(false),
) {
  const exerciseId = ref<ExerciseId>(initial);
  const exercise = computed(() =>
    exerciseDemo(exerciseId.value, resolve(exerciseId.value)),
  );
  const player = useExercisePlayer(
    () => exercise.value.repetition,
    exercise.value.initialCycle,
  );
  const muscle = ref(true),
    trail = ref(true),
    closeUp = ref(false);
  const proportions = computed(() => getFigureProportions(woman.value));
  const phase = computed(
    () => exercise.value.phases[player.movement.value.returning ? 1 : 0],
  );

  const holding = computed(() => exercise.value.repetition.kind === "hold");
  const path = computed(() => exercise.value.movement.path(proportions.value));
  const frame = computed(() =>
    exercise.value.movement.frame(player.movement.value, proportions.value),
  );
  const dynamics = computed(() => frame.value.dynamics);
  // Build the model once per pose, shared by all cameras. A layer or
  // zoom change only affects projection and never rebuilds the geometry.
  const plates = ref(true);
  const solids = computed(() => {
    const { pose, dynamics } = frame.value;
    return buildSolids(
      { ...pose, woman: woman.value },
      dynamics,
      ("bridge" in pose || "thrust" in pose || "deadlift" in pose) &&
        !plates.value,
    );
  });
  const figure = computed<Figure>(() => ({
    solids: solids.value,
    dynamics: dynamics.value,
    ...frame.value.pose,
    progress: frame.value.progress,
    marker: frame.value.marker,
    woman: woman.value,
    muscle: muscle.value,
    trail: !holding.value && trail.value,
    closeUp: closeUp.value,
    path: path.value,
  }));
  watch(exerciseId, () => {
    player.pause();
    player.cycle.value = exercise.value.initialCycle;
  });
  return {
    ...player,
    holding,
    plates,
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
