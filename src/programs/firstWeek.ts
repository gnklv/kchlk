import type { ManualCredits } from "./domain/programState";
import { prioritize } from "../catalog/personalization";
import { catalogIds, manifests, type ExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";
import { policy } from "./domain/prescription";
import { dayOverhead } from "./domain/volume";
import type { DraftDay } from "./weekDraft";

export function weekOptions(preferences: TrainingPreferences) {
  return prioritize(
    catalogIds.filter((id) => preferences.gear.includes(manifests[id].gear)),
    preferences,
  );
}
export function toggleExercise(day: DraftDay, id: ExerciseId) {
  const index = day.slots.findIndex((slot) => slot.exerciseId === id);
  if (index >= 0) day.slots.splice(index, 1);
  else if (day.slots.length < 20)
    day.slots.push({ exerciseId: id, sets: 1, restSeconds: 0 });
}

export type EditableSlot = {
  credits?: ManualCredits;
  exerciseId: ExerciseId | "";
  sets: number | string;
  restSeconds: number | string;
  min?: number | string;
  max?: number | string;
};
export function attemptsFor(id: ExerciseId, sets: number) {
  return sets * (manifests[id].sideBasis ? 2 : 1);
}
export function estimateDay(slots: readonly EditableSlot[]) {
  let attempts = 0,
    seconds = 0,
    exercises = 0;
  for (const slot of slots) {
    if (!slot.exerciseId) continue;
    const def = manifests[slot.exerciseId];
    const count = Number(slot.sets);
    const rest = Number(slot.restSeconds);
    if (
      !Number.isInteger(count) ||
      count < 1 ||
      count > 20 ||
      !Number.isInteger(rest) ||
      rest < 0 ||
      rest > 1800
    )
      return;
    const n = attemptsFor(slot.exerciseId, count);
    const hold =
      def.load === "duration" ? Number(slot.max || slot.min || 0) : 0;
    if (!Number.isInteger(hold) || hold < 0 || hold > 3600) return;
    attempts += n;
    seconds += n * Math.max(policy.attempt, hold) + (n - 1) * rest;
    exercises++;
  }
  if (!exercises) return;
  return {
    attempts,
    minutes: Math.ceil((seconds + dayOverhead(exercises)) / 60),
  };
}
