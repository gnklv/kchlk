import { isExerciseId, type ExerciseId } from "../exercises/library";
import { runningDay, type SlotInput } from "../programs/domain/program";
import {
  requiresSide,
  newSet,
  type Journal,
  type Session,
  type Entry,
} from "./log";
import {
  isWorkSet,
  measurementBasis,
  symmetricSets,
  needsStation,
  stationLabel,
} from "./results";

type RecordedEntry = Session["entries"][number];
export type RepeatEntry = RecordedEntry & { id: ExerciseId };
export type RepeatRequest = {
  kind: "repeatSession";
  entryIds: string[];
  start: boolean;
};

export function repeatable(e: RecordedEntry): e is RepeatEntry {
  return (
    isExerciseId(e.id) &&
    e.sets.length > 0 &&
    measurementBasis(e.id, e.basis) !== "changed"
  );
}

export function canRepeat(journal: Journal) {
  return (
    !journal.live && !journal.draft.length && !runningDay(journal.programs)
  );
}

// Global entry identities distinguish repeated exercises and pre-ID sessions.
export function repeatDraft(
  journal: Journal,
  entryIds: readonly string[],
  allocate: () => string,
): Entry[] | undefined {
  if (
    !canRepeat(journal) ||
    !entryIds.length ||
    new Set(entryIds).size !== entryIds.length
  )
    return;
  const session = journal.sessions.find((s) =>
    s.entries.some((e) => e.entryId === entryIds[0]),
  );
  if (!session) return;
  const source = new Map(
    session.entries.filter(repeatable).map((e) => [e.entryId, e]),
  );
  if (entryIds.some((id) => !source.has(id))) return;
  const draft: Entry[] = entryIds.map((key) => {
    const e = source.get(key)!;
    return {
      entryId: allocate(),
      id: e.id,
      ...(e.gym ? { gym: { ...e.gym } } : {}),
      ...(e.station ? { station: e.station } : {}),
      sets: e.sets.map((s) => ({
        ...newSet(e.id, allocate()),
        previousSetId: s.setId,
        ...(s.drop ? { drop: true as const } : {}),
        ...(s.pair ? { pair: s.pair } : {}),
        ...(s.side ? { side: s.side } : {}),
        ...(s.warmup ? { warmup: true } : {}),
      })),
    };
  });
  const sets = draft.flatMap((e) => e.sets);
  const ids = new Map(sets.map((s) => [s.previousSetId, s.setId]));
  for (const s of sets)
    if (s.pair) {
      const id = ids.get(s.pair);
      if (id) s.pair = id;
      else delete s.pair;
    }
  return draft;
}

export function previousResults(journal: Journal) {
  const hints = new Map<
    string,
    { at: number; result: RecordedEntry["sets"][number] }
  >();
  const sources = new Map(
    journal.draft.flatMap((e) =>
      e.sets.flatMap((s) =>
        s.previousSetId && !s.done
          ? [[s.previousSetId, { e, s }] as const]
          : [],
      ),
    ),
  );
  if (!sources.size) return hints;
  for (const session of journal.sessions)
    for (const entry of session.entries) {
      if (!repeatable(entry)) continue;
      for (const result of entry.sets) {
        const target = sources.get(result.setId);
        if (
          !target ||
          target.e.id !== entry.id ||
          (needsStation(entry.id) && target.e.gym?.id !== entry.gym?.id) ||
          stationLabel(target.e.station) !== stationLabel(entry.station) ||
          (requiresSide(entry.id) && !result.side) ||
          target.s.side !== result.side ||
          !!target.s.warmup !== !!result.warmup
        )
          continue;
        hints.set(target.s.setId, { at: session.finishedAt, result });
      }
    }
  return hints;
}

// A program represents symmetric work prescriptions, never completed measurements.
export function programSlots(
  entries: readonly RepeatEntry[],
): SlotInput[] | undefined {
  const slots: SlotInput[] = [];
  for (const entry of entries) {
    const work = entry.sets.filter((s) => isWorkSet(s) && !s.drop);
    if (!work.length) continue;
    const sets = symmetricSets(entry.id, work);
    if (!sets) return;
    if (sets > 20 || slots.length >= 20) return;
    slots.push({ exerciseId: entry.id, sets, restSeconds: 0 });
  }
  return slots.length ? slots : undefined;
}
