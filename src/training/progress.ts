import { lowReadiness } from "./feedback";
import { dailyWork, pendingRecovery } from "../programs/domain/recovery";
import { painFlags } from "./painFlags";
import { validGymRef, type GymRef } from "../profile/gyms";
import { guidanceBlock, nextMinimum, progressionStep } from "./progression";
import { localDate, shiftDate } from "../programs/domain/calendar";
import { manifests, type ExerciseId } from "../exercises/library";
import { runningDay } from "../programs/domain/programState";
import type { Journal, Entry } from "./log";
import { isWorkSet, needsStation, stationLabel, validWeight } from "./results";
import {
  equalDose,
  findSlot,
  mismatch,
  samples,
  type ComparisonIssue,
  type Sample,
} from "./exerciseHistory";

export const policy = "repeat-v6";
type Reason =
  | ComparisonIssue
  | "hold"
  | "readiness"
  | "recovery"
  | "sameDay"
  | "stale"
  | "priorPain"
  | "pain"
  | "first"
  | "rest"
  | "raise"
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
export type EntryNotes = {
  gym?: GymRef;
  station?: string;
  decision?: Decision;
};
export function validNotes(e: EntryNotes) {
  const d = e.decision;
  return (
    (e.gym === undefined || validGymRef(e.gym)) &&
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
  gym?: GymRef,
) {
  const history = samples(j, id);
  // Pain checks use the entire history. Scope loads before choosing a program slot.
  const machine = needsStation(id);
  const active = entry ?? j.draft.find((e) => e.id === id);
  const pinned = entry ?? j.draft[0];
  const gymId = (pinned ? pinned.gym : gym)?.id;
  const station = stationLabel(active?.station);
  const local = machine
    ? history.filter(
        (row) => row.gymId === gymId && (!active || row.station === station),
      )
    : history;
  const run = entry ? runningDay(j.programs) : undefined;
  const slot = entry
    ? findSlot(j.programs, run?.occurrence, entry.entryId)
    : local[0]?.slot;
  const matching = slot
    ? local.filter((s) => s.slot?.slotId === slot.slotId)
    : local;
  const records = matching.length ? matching : local;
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
    const flag = painFlags(j.sessions, j.draft, id).get(id);
    if (flag) return flag;
    const blocked = guidanceBlock(today, history, latest, previous);
    if (blocked) return blocked;
    if (latest.problem) return latest.problem;
    if (entry?.sets.some((s) => s.pair || s.drop)) return "dose";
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
      if (j.draft.filter((e) => e.id === id).length > 1) return "ambiguous";
      if (slot && slot.exerciseId !== id) return "dose";
      if (!equalDose(slot, latest.slot)) {
        // Preserve the load only for the exact minimum adjustment supported by both sessions.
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
          !equalDose(slot, {
            ...old,
            min: nextMinimum(old, latest, previous),
          }) ||
          progressionStep(old, latest, previous) !== "raise"
        )
          return "dose";
      }
      if (slot && run && run.occurrence.cycle !== (latest.cycle ?? 0) + 1)
        return "gap";
      const work = entry.sets.filter(isWorkSet);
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
    const step =
      slot &&
      previous &&
      !difference &&
      equalDose(slot, latest.slot) &&
      latest.knownBasis &&
      previous.knownBasis
        ? progressionStep(slot, latest, previous)
        : undefined;
    if (step === "rest") return "rest";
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
    if (!slot?.min || !slot.max) return "repeat";
    if (!latest.knownBasis || !previous.knownBasis) return "changed";
    const raisedTarget = !equalDose(slot, latest.slot);
    if (entry && (step === "check" || step === "raise" || raisedTarget)) {
      if (lowReadiness(j.readiness)) return "readiness";
      const recent = dailyWork(
        j.sessions,
        j.programs,
        shiftDate(today, -2),
        today,
      );
      if (pendingRecovery(recent, [slot], today).length) return "recovery";
    }
    if (raisedTarget) return "range";
    if (
      step === "hold" ||
      step === "check" ||
      step === "raise" ||
      step === "changed"
    )
      return step;
    if (slot.load === "duration")
      return step === "feedback" ? "confirm" : "range";
    if (slot.targetRir === undefined) return "reserve";
    const both = [...latest.sets, ...previous.sets];
    if (both.some((s) => s.rir === undefined)) return "effort";
    if (step === "feedback") return "confirm";
    return latest.sets.some((s) => s.reps! < slot.max!) ? "range" : "confirm";
  }
  const action = reason(last);
  const baseline =
    load !== undefined &&
    manifests[id].load !== "bodyweight" &&
    [
      "first",
      "repeat",
      "raise",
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
    suggestedMin:
      action === "raise" && slot && previous
        ? nextMinimum(slot, last, previous)
        : undefined,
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
// A warning must survive even when the current gym has no comparable record.
export function progressView(
  j: Journal,
  id: ExerciseId,
  entry?: Entry,
  today?: string,
  gym?: GymRef,
) {
  const info = progress(j, id, entry, today, gym);
  const warning = info
    ? info.action === "pain" || info.action === "priorPain"
      ? info.action
      : undefined
    : painFlags(j.sessions, j.draft, id).get(id);
  return { info, warning };
}
export function respond(j: Journal, entry: Entry, answer: Answer) {
  const result = progress(j, entry.id, entry);
  if (!result || result.baseline === undefined || entry.decision) return false;
  const { baseline, action, last, previous } = result;
  const sets = entry.sets.filter(isWorkSet);
  const { response } = answer;
  const value = response === "custom" ? answer.weight : String(baseline);
  if (response !== "dismiss") {
    if (!validWeight(entry.id, value)) return false;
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
