import { feedbackPolicy, repeatedStrain } from "./feedback";
import { localDate, shiftDate } from "../programs/domain/calendar";
import type { ProgramSlot } from "../programs/domain/programState";
import type { Sample } from "./exerciseHistory";

// Product policy for evidence freshness, pending field validation.
export const reassessDays = feedbackPolicy.days;
function needsReassessment(today: string, current: Sample, prior?: Sample) {
  const last = localDate(new Date(current.time));
  if (
    current.time > Date.now() ||
    last > today ||
    last <= shiftDate(today, -reassessDays)
  )
    return true;
  return (
    !!prior &&
    (prior.time >= current.time ||
      localDate(new Date(prior.time)) <= shiftDate(last, -reassessDays))
  );
}

export function guidanceBlock(
  today: string,
  history: readonly Sample[],
  current: Sample,
  prior?: Sample,
) {
  if (current.pain || history[0]?.pain) return "pain";
  if (
    prior?.pain ||
    history.some((s) => s.time >= (prior?.time ?? current.time) && s.pain)
  )
    return "priorPain";
  if (needsReassessment(today, current, prior)) return "stale";
  // Separate log entries on one local date do not confirm a planned progression.
  if (
    current.slot &&
    prior?.slot &&
    localDate(new Date(current.time)) === localDate(new Date(prior.time))
  )
    return "sameDay";
}

// A hold can advance only as far as the shortest demonstrated attempt.
export function nextMinimum(slot: ProgramSlot, current: Sample, prior: Sample) {
  const { min, max } = slot;
  if (!min || !max) return min;
  if (slot.load !== "duration") return Math.min(max, min + 1);
  return Math.min(
    max,
    min + 5,
    ...[current, prior].flatMap((r) => r.sets.map((s) => s.seconds ?? 0)),
  );
}

// Called only for comparable exposures with a known measurement basis.
export function progressionStep(
  slot: ProgramSlot,
  current: Sample,
  prior: Sample,
) {
  const increase = (action: "raise" | "check") => {
    const { hard, low } = repeatedStrain(current, prior);
    return hard || low ? "hold" : action;
  };
  if (!slot.min || !slot.max) return "keep";
  const sets = [...prior.sets, ...current.sets];
  if (!sets.length) return "changed";
  if (slot.load === "duration") {
    if (sets.some((s) => s.pain !== false)) return "feedback";
    if (sets.every((s) => s.seconds! >= slot.max!)) return increase("check");
    return nextMinimum(slot, current, prior)! > slot.min
      ? increase("raise")
      : "keep";
  }
  const first = sets[0]!;
  if (slot.load === "assistance") {
    if (
      first.assistanceKg === undefined ||
      sets.some((s) => s.assistanceKg !== first.assistanceKg)
    )
      return "changed";
  } else if (slot.load === "bodyweight") {
    if (sets.some((s) => s.weight !== 0)) return "changed";
  } else if (!first.weight || sets.some((s) => s.weight !== first.weight))
    return "changed";
  const target = slot.targetRir;
  if (
    target === undefined ||
    sets.some((s) => s.rir === undefined || s.pain !== false)
  )
    return "feedback";
  const min = slot.min;
  if (sets.every((s) => s.rir! >= target && s.rir! > 0)) {
    if (sets.every((s) => s.reps! >= slot.max!)) return increase("check");
    if (min < slot.max && sets.every((s) => s.reps! > min))
      return increase("raise");
  }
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
