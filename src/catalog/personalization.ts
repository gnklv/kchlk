import { manifests, type ExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";

export function prioritize(
  ids: ExerciseId[],
  preferences?: TrainingPreferences,
) {
  if (!preferences) return ids;
  const { gear, priority } = preferences;
  function rank(id: ExerciseId) {
    const match = manifests[id].priorities.some((tag) => tag === priority);
    return Number(gear.includes(manifests[id].gear)) * 2 + Number(match);
  }
  return [...ids].sort((a, b) => rank(b) - rank(a));
}
