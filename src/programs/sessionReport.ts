import { isWorkSet } from "../training/results";
import type { MuscleId } from "../exercises/domain/muscleRoles";
import type { ExerciseId } from "../exercises/library";
import type { Session } from "../training/log";
import type {
  ProgramState,
  SetCredit,
  ProgramDay,
  Attempt,
} from "./domain/programState";

type CreditResult = {
  muscle: MuscleId;
  kind: SetCredit;
  planned: number;
  left: number;
  right: number;
};
type Recorded = Session["entries"][number]["sets"][number];

// Compare against the exact version that produced the attempts, even after a new cycle.
export function sessionReport(session: Session, programs?: ProgramState) {
  const link = session.program;
  if (!link || !programs || !session.id) return;
  const occurrence = programs.occurrences.find(
    (o) =>
      o.id === link.occurrenceId &&
      o.sessionId === session.id &&
      o.revisionId === link.revisionId &&
      o.dayId === link.dayId,
  );
  const attempts = occurrence?.attempts;
  const day = programs.versions
    .find((v) => v.revisionId === link.revisionId)
    ?.days.find((d) => d.dayId === link.dayId);
  if (
    !attempts ||
    !day ||
    !["partial", "completed"].includes(occurrence.status)
  )
    return;
  return dayReport(day, attempts, session.entries);
}

export function dayReport(
  day: ProgramDay,
  attempts: Attempt[] = [],
  entries: Session["entries"] = [],
) {
  const recorded = new Map<
    string,
    { entryId: string; id: string; set: Recorded }
  >();
  for (const entry of entries)
    for (const set of entry.sets) {
      if (isWorkSet(set))
        recorded.set(set.setId, { entryId: entry.entryId, id: entry.id, set });
    }
  const originalSlots = new Map<string, ProgramDay["slots"][number]>();
  const credits = new Map<string, CreditResult>();
  let completed = 0,
    replaced = 0;
  const rows = day.slots.map((slot) => {
    const planned = attempts.filter((a) => a.slotId === slot.slotId);
    const results = new Map<ExerciseId, number>();
    const values: number[] = [];
    let originalLeft = 0,
      originalRight = 0,
      left = 0,
      right = 0,
      done = 0,
      inRange = 0;
    for (const attempt of planned) {
      if (attempt.outcome !== "completed") continue;
      const record = recorded.get(attempt.setId);
      if (
        !record ||
        record.entryId !== attempt.entryId ||
        record.id !== attempt.exerciseId ||
        record.set.side !== attempt.side
      )
        continue;
      recorded.delete(attempt.setId);
      done++;
      completed++;
      const value = record.set.seconds ?? record.set.reps;
      values.push(value);
      if (attempt.side !== "right") left++;
      if (attempt.side !== "left") right++;
      if (
        slot.min !== undefined &&
        value >= slot.min &&
        value <= (slot.max ?? slot.min)
      )
        inRange++;
      if (attempt.exerciseId !== slot.exerciseId) {
        replaced++;
        results.set(
          attempt.exerciseId,
          (results.get(attempt.exerciseId) ?? 0) + 1,
        );
        continue;
      }
      originalSlots.set(attempt.setId, slot);
      if (attempt.side !== "right") originalLeft++;
      if (attempt.side !== "left") originalRight++;
    }
    for (const muscle of Object.keys(slot.credits ?? {}) as MuscleId[]) {
      const kind = slot.credits?.[muscle];
      if (!kind) continue;
      const key = muscle + "/" + kind;
      const credit = credits.get(key) ?? {
        muscle,
        kind,
        planned: 0,
        left: 0,
        right: 0,
      };
      credit.planned += slot.sets;
      credit.left += originalLeft;
      credit.right += originalRight;
      credits.set(key, credit);
    }
    return {
      slot,
      planned: slot.sets * (slot.sideBasis ? 2 : 1),
      done,
      left,
      right,
      values,
      inRange,
      replacements: [...results],
    };
  });
  const extras = entries.flatMap((entry) => {
    const count = entry.sets.filter((s) => recorded.has(s.setId)).length;
    return count ? [{ id: entry.id, entryId: entry.entryId, count }] : [];
  });
  return {
    rows,
    originalSlots,
    planned: rows.reduce((total, row) => total + row.planned, 0),
    completed,
    replaced,
    extras,
    credits: [...credits.values()],
  };
}
