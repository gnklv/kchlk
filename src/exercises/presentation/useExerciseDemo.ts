import { ref } from "vue";
import { movements, type ExerciseId } from "../domain/movements";
import { useMotionPlayer } from "./useMotionPlayer";

// The lab and component gallery switch between already loaded motions.
export function useExerciseDemo(
  initial: ExerciseId = "barbellSquat",
  woman = ref(false),
) {
  return useMotionPlayer((id) => movements[id], initial, woman);
}
