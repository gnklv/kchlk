import { needsReassessment, progressionStep } from "./progression";
import { localDate } from "../programs/domain/calendar";
import { manifests, type ExerciseId } from "../exercises/library";
import {
  runningDay,
  type ProgramState,
  type ProgramSlot,
  type Occurrence,
} from "../programs/domain/programState";
import type { Journal, Session, Entry } from "./log";

export const policy = "repeat-v2";
export function basis(id: ExerciseId) {
  const m = manifests[id];
  return [m.load, m.sideBasis ?? "both", m.planning?.revision ?? 1].join("/");
}
export function needsStation(id: ExerciseId) {
  return ["machine", "cable"].includes(manifests[id].gear);
}
type Work = Session["entries"][number]["sets"];
export type Sample = {
  time: number;
  sessionId?: string;
  sets: Work;
  slot?: ProgramSlot;
  cycle?: number;
  station?: string;
  problem?: Reason;
  knownBasis: boolean;
  pain: boolean;
};
type Reason =
  | "stale"
  | "priorPain"
  | "pain"
  | "partial"
  | "ambiguous"
  | "station"
  | "side"
  | "changed"
  | "dose"
  | "gap"
  | "different"
  | "first"
  | "range"
  | "effort"
  | "reserve"
  | "check"
  | "repeat"
  | "review"
  | "confirm";
export type Decision = {
  policy: string;
  reason: Reason;
  sourceSets: string[];
  baseline: number;
  response: "repeat" | "dismiss" | "custom";
  chosen?: number;
  sourceSessions: string[];
};
export type Answer =
  { response: "repeat" | "dismiss" } | { response: "custom"; weight: string };
export type AdviceCommand = { station: string } | Answer;
export function validWeight(value: string) {
  return (
    /^\d+([.,]\d+)?$/.test(value) &&
    Number.isFinite(Number(value.replace(",", ".")))
  );
}
export type EntryNotes = { station?: string; decision?: Decision };
export function validNotes(e: EntryNotes) {
  const d = e.decision;
  return (
    (e.station === undefined ||
      (typeof e.station === "string" && e.station.length <= 48)) &&
    (d === undefined ||
      (!!d &&
        typeof d.policy === "string" &&
        typeof d.reason === "string" &&
        (d.response === "repeat" ||
          d.response === "dismiss" ||
          (d.response === "custom" &&
            typeof d.chosen === "number" &&
            Number.isFinite(d.chosen) &&
            d.chosen >= 0)) &&
        Number.isFinite(d.baseline) &&
        d.baseline >= 0 &&
        [d.sourceSessions, d.sourceSets].every(
          (ids) =>
            Array.isArray(ids) && ids.every((v) => typeof v === "string"),
        )))
  );
}
function findSlot(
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
function complete(slot: ProgramSlot, sets: Work) {
  return slot.sideBasis
    ? sets.length === slot.sets * 2 &&
        sets.filter((s) => s.side === "left").length === slot.sets
    : sets.length === slot.sets;
}
export function samples(
  j: Pick<Journal, "sessions" | "programs">,
  id: ExerciseId,
) {
  const state = j.programs;
  const occurrences = new Map(state?.occurrences.map((o) => [o.id, o]));
  const records: Sample[] = [];
  for (const session of j.sessions) {
    const entries = session.entries.filter((e) => e.id === id);
    const work = entries.filter((e) => e.sets.some((s) => !s.warmup));
    const entry = work[0];
    const pain = entries.some((e) => e.sets.some((s) => s.pain));
    if (!entry && !pain) continue;
    const sets = work.flatMap((e) => e.sets.filter((s) => !s.warmup));
    const o = session.program
      ? occurrences.get(session.program.occurrenceId)
      : undefined;
    const slot = entry && findSlot(state, o, entry.entryId);
    const station = entry?.station?.trim();
    let problem: Reason | undefined;
    if (!entry || work.length !== 1) problem = "ambiguous";
    else if (session.program?.partial) problem = "partial";
    else if (needsStation(id) && !station) problem = "station";
    else if (manifests[id].sideBasis && sets.some((s) => !s.side))
      problem = "side";
    else if (entry.basis !== undefined && entry.basis !== basis(id))
      problem = "changed";
    else if (
      session.program &&
      (!slot ||
        slot.exerciseId !== id ||
        slot.load !== manifests[id].load ||
        slot.sideBasis !== manifests[id].sideBasis ||
        !complete(slot, sets) ||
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
      sessionId: session.id,
      sets,
      station,
      slot,
      cycle: o?.cycle,
      pain,
      problem,
      knownBasis: entry?.basis === basis(id),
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
export function mismatch(a: Sample, b: Sample): Reason | undefined {
  if (a.problem || b.problem) return a.problem ?? b.problem;
  if (a.station !== b.station) return "station";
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
function total(row: Sample, side?: "left" | "right") {
  return row.sets.reduce(
    (sum, s) => sum + (side === s.side ? (s.seconds ?? s.reps) : 0),
    0,
  );
}
export function progress(
  j: Journal,
  id: ExerciseId,
  entry?: Entry,
  today = localDate(new Date()),
) {
  const history = samples(j, id);
  const run = entry ? runningDay(j.programs) : undefined;
  const slot = entry
    ? findSlot(j.programs, run?.occurrence, entry.entryId)
    : history[0]?.slot;
  const matching = slot
    ? history.filter((s) => s.slot?.slotId === slot.slotId)
    : history;
  const records = matching.length ? matching : history;
  const [last, previous] = records;
  if (!last) return;

  const difference = previous ? mismatch(last, previous) : undefined;
  const trend: Sample[] = [last];
  for (const row of records.slice(1, 8)) {
    if (mismatch(trend.at(-1)!, row)) break;
    trend.push(row);
  }
  const sides = manifests[id].sideBasis
    ? (["left", "right"] as const).filter((side) =>
        last.sets.some((s) => s.side === side),
      )
    : ([undefined] as const);
  const series = sides.map((side) => ({
    side,
    values: trend.map((row) => total(row, side)).reverse(),
  }));
  const first = last.sets[0];
  const load = first?.assistanceKg ?? first?.weight;
  const uniform = last.sets.every((s) => (s.assistanceKg ?? s.weight) === load);
  function reason(latest: Sample): Reason {
    if (
      history[0]?.pain ||
      latest.pain ||
      j.draft.some((e) => e.id === id && e.sets.some((s) => s.pain))
    )
      return "pain";
    if (
      history.some((s) => s.time >= (previous?.time ?? latest.time) && s.pain)
    )
      return "priorPain";
    if (needsReassessment(today, latest, previous)) return "stale";
    if (latest.problem) return latest.problem;
    if (!entry && slot && j.programs) {
      const day = j.programs.versions
        .at(-1)
        ?.days.find((d) => d.slots.some((s) => s.slotId === slot.slotId));
      const current = day?.slots.find((s) => s.slotId === slot.slotId);
      if (!equalDose(current, slot) || current?.exerciseId !== id)
        return "dose";
      if (
        j.programs.occurrences.some(
          (o) =>
            o.status === "skipped" &&
            o.cycle > (latest.cycle ?? 0) &&
            o.dayId === day?.dayId,
        )
      )
        return "gap";
    }
    if (entry) {
      if (needsStation(id) && entry.station?.trim() !== latest.station)
        return "station";
      if (j.draft.filter((e) => e.id === id).length > 1) return "ambiguous";
      if (slot && slot.exerciseId !== id) return "dose";
      if (!equalDose(slot, latest.slot)) {
        // Preserve the load only for the exact one-rep adjustment supported by both sessions.
        const old = latest.slot;
        if (
          !old?.min ||
          !slot ||
          !previous ||
          difference ||
          !latest.knownBasis ||
          !previous.knownBasis ||
          slot.load !== old.load ||
          slot.sideBasis !== old.sideBasis ||
          !equalDose(slot, { ...old, min: old.min + 1 }) ||
          progressionStep(old, latest, previous) !== "raise"
        )
          return "dose";
      }
      if (slot && run && run.occurrence.cycle !== (latest.cycle ?? 0) + 1)
        return "gap";
      const work = entry.sets.filter((s) => !s.warmup);
      if (
        !work.length ||
        work.length > latest.sets.length ||
        ((slot || manifests[id].sideBasis) &&
          work.length !== latest.sets.length)
      )
        return "dose";
      if (
        load !== undefined &&
        manifests[id].load !== "bodyweight" &&
        work.some(
          (s) => s.weight && Number(s.weight.replace(",", ".")) !== load,
        )
      )
        return "different";
      if (work.some((s, i) => s.side !== latest.sets[i]?.side)) return "side";
    }
    if (!uniform) return "different";
    if (
      slot &&
      latest.sets.some(
        (s) =>
          (s.seconds ?? s.reps) < (slot.min ?? 0) ||
          (slot.targetRir !== undefined &&
            s.rir !== undefined &&
            s.rir < slot.targetRir),
      )
    )
      return "review";
    if (!previous) return "first";
    if (difference) return difference;
    if (!slot?.max || !load || first?.assistanceKg !== undefined)
      return "repeat";
    if (latest.sets.some((s) => s.reps! < slot.max!)) return "range";
    if (!latest.knownBasis || !previous.knownBasis) return "changed";
    if (slot.targetRir === undefined) return "reserve";
    const both = [...latest.sets, ...previous.sets];
    if (both.some((s) => s.rir === undefined)) return "effort";
    return progressionStep(slot, latest, previous) === "check"
      ? "check"
      : "confirm";
  }
  const action = reason(last);
  const baseline =
    load !== undefined &&
    manifests[id].load !== "bodyweight" &&
    [
      "first",
      "repeat",
      "range",
      "reserve",
      "effort",
      "confirm",
      "check",
    ].includes(action)
      ? load
      : undefined;
  const previousLoad =
    previous?.sets[0]?.assistanceKg ?? previous?.sets[0]?.weight;
  const loadChange =
    difference === "different" &&
    uniform &&
    previous &&
    previousLoad !== undefined &&
    load !== undefined &&
    previous.sets.every(
      (s, i) =>
        (s.assistanceKg ?? s.weight) === previousLoad &&
        s.reps === last.sets[i]?.reps,
    )
      ? { before: previousLoad, after: load }
      : undefined;
  return {
    loadChange,
    last,
    previous,
    series,
    action,
    baseline,
    difference,
    slot,
    trend,
    policy,
  };
}
export function respond(j: Journal, entry: Entry, answer: Answer) {
  const result = progress(j, entry.id, entry);
  if (!result || result.baseline === undefined || entry.decision) return false;
  const { baseline, action, last, previous } = result;
  const sets = entry.sets.filter((s) => !s.warmup);
  const { response } = answer;
  if (response === "custom" && !validWeight(answer.weight)) return false;
  const value = response === "custom" ? answer.weight : String(baseline);
  if (response !== "dismiss") {
    if (!validWeight(value)) return false;
    if (
      !sets.length ||
      sets.some((s) => s.done || s.weight !== "" || s.reps !== "")
    )
      return false;
    for (const s of sets) s.weight = value;
  }
  const rows = previous ? [last, previous] : [last];
  entry.decision = {
    policy,
    baseline,
    reason: action,
    response,
    ...(response === "custom"
      ? { chosen: Number(value.replace(",", ".")) }
      : {}),
    sourceSets: rows.flatMap((r) => r.sets.map((s) => s.setId)),
    sourceSessions: rows.flatMap((r) => (r.sessionId ? [r.sessionId] : [])),
  };
  return true;
}
