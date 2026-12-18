import { muscleRoles, type MuscleId } from "../exercises/domain/muscleRoles";
import type { ExerciseId } from "../exercises/domain/movements";
import type { TrainingPreferences } from "../profile/profile";
import { catalog } from "./catalog";

export function prioritize(
  ids: ExerciseId[],
  preferences?: TrainingPreferences,
) {
  if (!preferences) return ids;
  const { gear, priority } = preferences;
  function rank(id: ExerciseId) {
    const match =
      priority === "glutes"
        ? (muscleRoles[id].primary as readonly MuscleId[]).includes(
            "gluteusMaximus",
          )
        : catalog[id].group === priority;
    return Number(gear.includes(catalog[id].gear)) * 2 + Number(match);
  }
  return [...ids].sort((a, b) => rank(b) - rank(a));
}
