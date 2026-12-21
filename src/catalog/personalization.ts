import { availableAt } from "../profile/gyms";
import { manifests, type ExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";

export function prioritize(
  ids: ExerciseId[],
  preferences?: TrainingPreferences,
) {
  if (!preferences) return ids;
  const { priority } = preferences;
  function rank(id: ExerciseId) {
    const match = manifests[id].priorities.some((tag) => tag === priority);
    return Number(availableAt(id, preferences!)) * 2 + Number(match);
  }
  return [...ids].sort((a, b) => rank(b) - rank(a));
}
