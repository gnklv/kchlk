import { manifests, type ExerciseId } from "../exercises/library";
import type {
  ProgramState,
  ProgramSlot,
  Occurrence,
} from "../programs/domain/programState";
import type { Journal, Session } from "./log";
import { readResult, symmetricSets } from "./results";
export type ComparisonIssue =
  | "partial"
  | "ambiguous"
  | "station"
  | "side"
  | "changed"
  | "dose"
  | "gap"
  | "different";
type Work = Session["entries"][number]["sets"];
export type Sample = {
  time: number;
  readiness?: number;
  exertion?: number;
  sessionId?: string;
  sets: Work;
  slot?: ProgramSlot;
  cycle?: number;
  station?: string;
  gymId?: string;
  problem?: ComparisonIssue;
  knownBasis: boolean;
  pain: boolean;
};
export function findSlot(
  state: ProgramState | undefined,
  o: Occurrence | undefined,
  entryId: string,
) {
  const attempt = o?.attempts?.find((a) => a.entryId === entryId);
  if (!attempt || !o) return;
  return state?.versions
    .find((v) => v.revisionId === o.revisionId)
    ?.days.find((d) => d.dayId === o.dayId)
    ?.slots.find((s) => s.slotId === attempt.slotId);
}
export function samples(
  j: Pick<Journal, "sessions" | "programs">,
  id: ExerciseId,
) {
  const state = j.programs;
  const occurrences = new Map(state?.occurrences.map((o) => [o.id, o]));
  const records: Sample[] = [];
  for (const session of j.sessions) {
    const entries = session.entries
      .filter((e) => e.id === id)
      .map(readResult)
      .filter((e) => e !== undefined);
    const work = entries.filter((e) => e.work.length);
    const entry = work[0];
    const pain = entries.some((e) => e.pain);
    if (!entry && !pain) continue;
    const sets = work.flatMap((e) => e.work);
    const o = session.program
      ? occurrences.get(session.program.occurrenceId)
      : undefined;
    const slot = entry && findSlot(state, o, entry.entryId);
    const station = entry?.station;
    let problem: ComparisonIssue | undefined;
    if (!entry || work.length !== 1) problem = "ambiguous";
    else if (session.program?.partial) problem = "partial";
    else if (entry.missingStation) problem = "station";
    else if (entry.missingSide) problem = "side";
    else if (sets.some((s) => s.pair || s.drop)) problem = "dose";
    else if (entry.basis === "changed") problem = "changed";
    else if (
      session.program &&
      (!slot ||
        slot.exerciseId !== id ||
        slot.load !== manifests[id].load ||
        slot.sideBasis !== manifests[id].sideBasis ||
        symmetricSets(id, sets) !== slot.sets ||
        sets.some(
          (s) =>
            !o?.attempts?.some(
              (a) =>
                a.slotId === slot.slotId &&
                a.setId === s.setId &&
                a.entryId === entry.entryId &&
                a.exerciseId === id &&
                a.side === s.side &&
                a.outcome === "completed",
            ),
        ))
    )
      problem = "dose";
    records.push({
      time: session.finishedAt,
      readiness: session.readiness,
      exertion: session.exertion,
      sessionId: session.id,
      sets,
      station,
      gymId: entry?.gym?.id,
      slot,
      cycle: o?.cycle,
      pain,
      problem,
      knownBasis: entry?.basis === "current",
    });
  }
  return records.sort(
    (a, b) =>
      b.time - a.time || (b.sessionId ?? "").localeCompare(a.sessionId ?? ""),
  );
}
export function equalDose(a?: ProgramSlot, b?: ProgramSlot) {
  return (
    a?.slotId === b?.slotId &&
    a?.sets === b?.sets &&
    a?.min === b?.min &&
    a?.max === b?.max &&
    a?.restSeconds === b?.restSeconds &&
    a?.targetRir === b?.targetRir
  );
}
export function mismatch(a: Sample, b: Sample): ComparisonIssue | undefined {
  if (a.problem || b.problem) return a.problem ?? b.problem;
  if (a.gymId !== b.gymId || a.station !== b.station) return "station";
  if (!equalDose(a.slot, b.slot) || a.sets.length !== b.sets.length)
    return "dose";
  if (a.cycle !== undefined && b.cycle !== undefined && a.cycle !== b.cycle + 1)
    return "gap";
  if (a.sets.some((s, i) => s.side !== b.sets[i]?.side)) return "side";
  if (
    a.sets.some(
      (s, i) =>
        s.weight !== b.sets[i]?.weight ||
        s.assistanceKg !== b.sets[i]?.assistanceKg,
    )
  )
    return "different";
}
