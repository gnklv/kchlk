import { previewOccurrence } from "../programs/domain/programState";
import type { Journal } from "./log";
import { isWorkSet } from "./results";

export function finishReview(journal: Journal) {
  const preview = previewOccurrence(journal);
  const plan = preview && {
    day: preview.dayNumber,
    planned: preview.attempts.length,
    completed: preview.attempts.filter((a) => a.outcome === "completed").length,
    partial: preview.partial,
  };
  let unchecked = 0,
    work = 0,
    warmups = 0;
  for (const entry of journal.draft)
    for (const set of entry.sets) {
      if (set.done) {
        if (isWorkSet(set)) work++;
        else warmups++;
      } else if (
        set.reps ||
        set.seconds ||
        set.weight ||
        set.rir !== undefined ||
        set.pain !== undefined
      )
        unchecked++;
    }
  return {
    plan,
    unchecked,
    work,
    warmups,
    requiresConfirmation: !!plan?.partial || unchecked > 0,
  };
}
