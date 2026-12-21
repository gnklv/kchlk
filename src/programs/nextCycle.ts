import type { ExerciseId } from "../exercises/library";
import type { Session } from "../training/log";
import {
  equalDose,
  mismatch,
  samples,
  type Sample,
} from "../training/progress";
import type {
  ProgramState,
  ProgramSlot,
  Occurrence,
  ProgramInput,
} from "./domain/programState";

type Reason =
  | "raise"
  | "rest"
  | "pain"
  | "feedback"
  | "missing"
  | "first"
  | "changed"
  | "unsupported"
  | "keep"
  | "partial"
  | "skipped"
  | "station";
type Review = {
  slot: ProgramSlot;
  reason: Reason;
  current?: Sample;
  prior?: Sample;
};

function assess(
  slot: ProgramSlot,
  day: Occurrence | undefined,
  previous: Occurrence | undefined,
  history: Sample[],
): Review {
  const current = history.find(
    (h) =>
      h.sessionId &&
      h.sessionId === day?.sessionId &&
      h.slot?.slotId === slot.slotId,
  );
  const prior = history.find(
    (h) =>
      h.sessionId &&
      h.sessionId === previous?.sessionId &&
      h.slot?.slotId === slot.slotId,
  );
  function reason(): Reason {
    if (day?.status === "skipped") return "skipped";
    if (current?.pain || prior?.pain || history[0]?.pain) return "pain";
    if (day?.status === "partial") return "partial";
    if (!current || day?.status !== "completed") return "missing";
    if (
      slot.load === "duration" ||
      slot.load === "bodyweight" ||
      slot.load === "assistance" ||
      !slot.min ||
      !slot.max
    )
      return "unsupported";
    if (!prior || previous?.status !== "completed") return "first";
    if (history.some((s) => s.time >= prior.time && s.pain)) return "pain";
    const diff = mismatch(current, prior);
    if (diff === "station") return "station";
    if (
      diff ||
      current.cycle !== day.cycle ||
      prior.cycle !== previous.cycle ||
      !equalDose(slot, current.slot) ||
      !current.knownBasis ||
      !prior.knownBasis ||
      current.time < prior.time ||
      current.slot?.load !== slot.load ||
      prior.slot?.load !== slot.load ||
      current.slot.sideBasis !== slot.sideBasis ||
      prior.slot.sideBasis !== slot.sideBasis
    )
      return "changed";
    const sets = [...prior.sets, ...current.sets];
    const load = sets[0]?.weight;
    if (!load || sets.some((s) => s.weight !== load)) return "changed";
    const target = slot.targetRir;
    if (
      target === undefined ||
      sets.some((s) => s.rir === undefined || s.pain !== false)
    )
      return "feedback";
    const min = slot.min;
    if (
      min < slot.max &&
      sets.every((s) => s.reps! > min && s.rir! >= target && s.rir! > 0)
    )
      return "raise";
    // A late decline at constant load is a reason to try more rest, not to add weight.
    if (
      !slot.sideBasis &&
      slot.sets > 1 &&
      slot.restSeconds > 0 &&
      slot.restSeconds < 180 &&
      [current, prior].every((row) => {
        const first = row.sets[0]!,
          last = row.sets.at(-1)!;
        return (
          first.reps! >= min &&
          first.rir! >= target &&
          last.reps! < min &&
          last.rir! <= target
        );
      })
    )
      return "rest";
    return "keep";
  }
  return { slot, reason: reason(), current, prior };
}

export function nextCycle(state: ProgramState, sessions: Session[]) {
  const active = state.versions.at(-1);
  const cycle = state.occurrences.at(-1)?.cycle;
  if (
    !active ||
    !cycle ||
    state.occurrences.some(
      (o) => o.status === "running" || o.status === "scheduled",
    )
  )
    return;
  const revisions = new Set(
    state.versions
      .filter((v) => v.programId === active.programId)
      .map((v) => v.revisionId),
  );
  const recent = state.occurrences.filter(
    (o) =>
      revisions.has(o.revisionId) &&
      o.status !== "superseded" &&
      o.cycle >= cycle - 1,
  );
  const cache = new Map<ExerciseId, Sample[]>();
  const days = active.days.map((day) => {
    const find = (n: number) =>
      recent.find((o) => o.cycle === n && o.dayId === day.dayId);
    const now = find(cycle),
      before = find(cycle - 1);
    return {
      dayId: day.dayId,
      rows: day.slots.map((slot) => {
        const id = slot.exerciseId;
        const history =
          cache.get(id) ?? samples({ programs: state, sessions }, id);
        cache.set(id, history);
        return assess(slot, now, before, history);
      }),
    };
  });
  return { active, cycle, days };
}

export function proposedSlot({ slot, reason }: Review): ProgramSlot {
  if (reason === "raise") return { ...slot, min: slot.min! + 1 };
  if (reason === "rest")
    return { ...slot, restSeconds: Math.min(180, slot.restSeconds + 30) };
  return { ...slot };
}

export function cycleInput(
  review: NonNullable<ReturnType<typeof nextCycle>>,
  accepted: readonly string[],
): ProgramInput {
  return {
    name: review.active.name,
    days: review.days.map((day) => ({
      dayId: day.dayId,
      slots: day.rows.map((row) =>
        accepted.includes(row.slot.slotId)
          ? proposedSlot(row)
          : { ...row.slot },
      ),
    })),
  };
}
