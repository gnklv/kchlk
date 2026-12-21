import { legacyCurlSlot } from "../exercises/library/legacyCurl";
import { availableAt } from "../profile/gyms";
import type { ManualCredits } from "./domain/programState";
import { prioritize } from "../catalog/personalization";
import { catalogIds, manifests, type ExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";
import { timing, exerciseSeconds } from "./domain/timing";
import type { DraftDay } from "./weekDraft";

export function weekOptions(preferences: TrainingPreferences) {
  return prioritize(
    catalogIds.filter((id) => availableAt(id, preferences)),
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
export function perSide(slot: EditableSlot) {
  return (
    !!slot.exerciseId &&
    !legacyCurlSlot(slot) &&
    !!manifests[slot.exerciseId].sideBasis
  );
}
export function attemptsFor(slot: EditableSlot) {
  return Number(slot.sets) * (perSide(slot) ? 2 : 1);
}
export function estimateDay(slots: readonly EditableSlot[]) {
  let attempts = 0,
    seconds: number = timing.preparation;
  let last = slots.length - 1;
  while (last >= 0 && !slots[last]?.exerciseId) last--;
  if (last < 0) return;
  for (const [index, slot] of slots.entries()) {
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
    const n = attemptsFor(slot);
    const hold =
      def.load === "duration" ? Number(slot.max || slot.min || 0) : 0;
    if (!Number.isInteger(hold) || hold < 0 || hold > 3600) return;
    attempts += n;
    seconds += exerciseSeconds(n, rest, hold, index < last);
  }
  return {
    attempts,
    minutes: Math.ceil(seconds / 60),
  };
}
