import {
  parseSet,
  requiresSide,
  type DraftSet,
  type Entry,
  type Session,
} from "./log";

import { isWorkSet } from "./results";
export function feedbackFor(draft: readonly Entry[]) {
  let work = 0,
    missingRir = 0,
    missingPain = 0,
    pain = 0;
  const incomplete: { entryId: string; setId: string }[] = [];
  for (const entry of draft)
    for (const set of entry.sets) {
      if (!set.done) continue;
      if (set.pain) pain++;
      if (!isWorkSet(set)) continue;
      work++;
      const needsRir = set.seconds === undefined && set.rir === undefined;
      const needsPain = set.pain === undefined;
      if (needsRir) missingRir++;
      if (needsPain) missingPain++;
      if (needsRir || needsPain)
        incomplete.push({ entryId: entry.entryId, setId: set.setId });
    }
  return { work, missingRir, missingPain, pain, incomplete };
}

// Offer measurements only. The new set needs its own completion and feedback.
export function previousMeasurement(entry: Entry, index: number) {
  const target = entry.sets[index];
  if (
    !target ||
    target.done ||
    target.warmup ||
    target.drop ||
    target.pain ||
    target.weight ||
    target.reps ||
    target.seconds ||
    (requiresSide(entry.id) && !target.side)
  )
    return;
  for (let i = index - 1; i >= 0; i--) {
    const set = entry.sets[i]!;
    if (!set.done || set.warmup || set.drop || set.side !== target.side)
      continue;
    const result = parseSet(entry.id, set);
    if (set.pain || !result) return;
    return { patch: measurements(set), result };
  }
}
function measurements(set: DraftSet) {
  return set.seconds !== undefined
    ? { seconds: set.seconds }
    : { weight: set.weight, reps: set.reps };
}

export function sessionFeedback(session: Session) {
  const sets = session.entries.flatMap((e) => e.sets);
  const reps = sets.filter((s) => isWorkSet(s) && s.seconds === undefined);
  const rated = reps.filter((s) => s.rir !== undefined);
  return {
    total: reps.length,
    rated: rated.length,
    pain: sets.filter((s) => s.pain).length,
  };
}
