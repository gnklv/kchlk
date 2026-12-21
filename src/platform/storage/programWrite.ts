import {
  validPrograms,
  type Occurrence,
  type ProgramState,
} from "../../programs/domain/program";
import {
  DraftConflict,
  type JournalWrite,
} from "../../training/journalRepository";
import {
  emptyJournal,
  finish,
  type Journal,
  type Entry,
  type Session,
} from "../../training/log";

type DraftWrite = Extract<JournalWrite, { kind: "draft" }>;

// Snapshots are plain JSON records. Compare payloads rather than just trusting a session ID.
function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function sameCompletion(
  programs: ProgramState | undefined,
  write: DraftWrite,
  stored: (Session & { workspace: string }) | undefined,
) {
  return (
    !!stored &&
    !!write.completed?.program &&
    !!write.programs &&
    !write.draft.length &&
    same(programs, write.programs) &&
    same(stored, { ...write.completed, workspace: stored.workspace })
  );
}

function sameDay(a: Occurrence, b: Occurrence) {
  return (
    a.id === b.id &&
    a.dayId === b.dayId &&
    a.revisionId === b.revisionId &&
    a.cycle === b.cycle
  );
}

// Program commands and draft edits share one compare-and-write revision.
// Ordinary keystrokes never have to load or rewrite the schedule.
export function checkProgramWrite(
  previous: ProgramState | undefined,
  draft: Entry[],
  write: DraftWrite,
  live?: Journal["live"],
  readiness?: number,
  note?: string,
) {
  const before = previous?.occurrences.find((o) => o.status === "running");
  const next = write.programs;
  const completed = write.completed;
  if (!next) {
    if (completed && (before || completed.program)) throw new DraftConflict();
    return;
  }
  if (!validPrograms(next)) throw new Error("Invalid program state");
  if (completed) {
    // Derive the outcome again from the persisted draft while we hold the
    // transaction. This checks the pinned version, attempts and reserved ID.
    const expected = {
      ...emptyJournal(),
      programs: previous,
      draft,
      live,
      readiness,
      note,
    };
    if (
      !before ||
      write.draft.length ||
      !finish(expected, completed.finishedAt) ||
      !same(expected.sessions[0], completed) ||
      !same(expected.programs, next)
    )
      throw new DraftConflict();
    return;
  }
  const revisions = previous?.versions ?? [];
  if (!same(revisions, next.versions.slice(0, revisions.length)))
    throw new DraftConflict();
  const prior = new Map(previous?.occurrences.map((o) => [o.id, o]));
  for (const occurrence of next.occurrences) {
    const old = prior.get(occurrence.id);
    if (!old) {
      if (occurrence.status !== "scheduled") throw new DraftConflict();
      continue;
    }
    prior.delete(occurrence.id);
    if (!sameDay(old, occurrence)) throw new DraftConflict();
    if (
      (old.status !== "scheduled" || occurrence.status !== "scheduled") &&
      !same(old.plannedDate, occurrence.plannedDate)
    )
      throw new DraftConflict();
    if (old.status === "scheduled") {
      if (occurrence.status === "completed" || occurrence.status === "partial")
        throw new DraftConflict();
    } else if (old.status !== "running" && !same(old, occurrence))
      throw new DraftConflict();
  }
  if (prior.size) throw new DraftConflict();

  const after = next.occurrences.find((o) => o.status === "running");
  if (after) {
    if (before) {
      if (!sameDay(before, after) || before.sessionId !== after.sessionId)
        throw new DraftConflict();
    } else {
      if (draft.length || !write.draft.length || !after.sessionId)
        throw new DraftConflict();
      const sets = new Map(
        write.draft.flatMap((e) => e.sets.map((s) => [s.setId, e] as const)),
      );
      if (
        !after.attempts?.length ||
        after.attempts.length !== sets.size ||
        after.attempts.some((a) => {
          const e = sets.get(a.setId);
          return !e || e.id !== a.exerciseId || e.entryId !== a.entryId;
        })
      )
        throw new DraftConflict();
    }
  } else if (before) {
    if (
      write.draft.length ||
      !next.occurrences.some(
        (o) => o.id === before.id && o.status === "skipped",
      )
    )
      throw new DraftConflict();
  } else if (!same(draft, write.draft)) throw new DraftConflict();
}
