import { availableAt } from "../profile/gyms";
import { isExerciseId } from "../exercises/library";
import type { TrainingPreferences } from "../profile/profile";
import type { Session } from "../training/log";
import {
  isWorkSet,
  measurementBasis,
  symmetricSets,
} from "../training/results";
import type { SlotInput } from "./domain/programState";

export type DraftDay = { source?: number; slots: SlotInput[] };

// Copy observed structure only. Never infer a starting weight or a new target.
export function weekDraft(
  preferences: TrainingPreferences,
  sessions: readonly Session[],
) {
  const recent = sessions.slice(0, preferences.days);
  const flagged = new Set(
    recent.flatMap((s) =>
      s.entries.filter((e) => e.sets.some((set) => set.pain)).map((e) => e.id),
    ),
  );
  const days: DraftDay[] = [];
  let omitted = 0;
  for (const session of recent.reverse()) {
    const slots: SlotInput[] = [];
    for (const entry of session.entries) {
      const id = entry.id;
      const work = entry.sets.filter((s) => isWorkSet(s) && !s.drop);
      if (!work.length) continue;
      if (
        session.program?.partial ||
        !isExerciseId(id) ||
        flagged.has(id) ||
        measurementBasis(id, entry.basis) !== "current" ||
        !availableAt(id, preferences) ||
        slots.length >= 20
      ) {
        omitted++;
        continue;
      }
      const sets = symmetricSets(id, work);
      if (!sets || sets > 20) {
        omitted++;
        continue;
      }
      slots.push({ exerciseId: id, sets, restSeconds: 0 });
    }
    days.push({ source: session.finishedAt, slots });
  }
  while (days.length < preferences.days) days.push({ slots: [] });
  return { days, omitted };
}
