import type { TrainingPreferences } from "../profile/profile";
import { mismatch, type Sample } from "../training/exerciseHistory";
import { localDate, shiftDate } from "./domain/calendar";
import { highEffort, lowReadiness, hasStrain } from "../training/feedback";
import type { ProgramRevision, ProgramSlot } from "./domain/programState";
import type { blockLog } from "./domain/trainingBlock";
import { weeklyLoad } from "./domain/weeklyLoad";
import { attemptsFor, estimateDay } from "./firstWeek";
import { manifests } from "../exercises/library";

// Bound optional suggestions, never truncate an existing prescription.
const extraAttempts = 2;
function plannedAttempts(day: ProgramRevision["days"][number]) {
  return day.slots.reduce((n, slot) => n + attemptsFor(slot), 0);
}
function total(revision: ProgramRevision) {
  return revision.days.reduce((n, d) => n + plannedAttempts(d), 0);
}
export function volumeTrend(
  active: ProgramRevision,
  versions: readonly ProgramRevision[],
) {
  const byId = new Map(versions.map((v) => [v.revisionId, v]));
  let base = active;
  let addedInBlock = false;
  while (base.parentId) {
    const parent = byId.get(base.parentId);
    if (
      !parent ||
      parent.programId !== active.programId ||
      parent.version >= base.version ||
      parent.days.length !== active.days.length ||
      active.days.some(
        (day) =>
          parent.days.find((d) => d.dayId === day.dayId)?.slots.length !==
          day.slots.length,
      )
    )
      break;
    // Restoring the previous volume after a deload is not a new increase.
    if (
      active.block &&
      base.block?.start === active.block.start &&
      !parent.deload &&
      !base.deload &&
      total(base) > total(parent)
    )
      addedInBlock = true;
    base = parent;
  }
  const initial = total(base);
  const current = total(active);
  return {
    initial,
    current,
    addedInBlock,
    atLimit: current >= initial + extraAttempts,
    dayChange: active.days.map(
      (day) =>
        plannedAttempts(day) -
        plannedAttempts(base.days.find((d) => d.dayId === day.dayId)!),
    ),
  };
}

type BlockLog = NonNullable<ReturnType<typeof blockLog>>;
type Observation = {
  week: number;
  date: string;
  reps: number;
  rir: number;
  readiness: number;
  exertion: number;
};
export type BlockSignal = {
  reason: "addSet" | "reduce";
  observations: Observation[];
};

// Require three consecutive cycles in three consecutive seven-day block periods.
export function blockSignal(
  slot: ProgramSlot,
  track: Sample[],
  log: BlockLog,
  today: string,
): BlockSignal | undefined {
  const { min, max, targetRir } = slot;
  const weight = track[0]?.sets[0]?.weight;
  if (
    !weight ||
    slot.sideBasis ||
    slot.sets < 2 ||
    !min ||
    !max ||
    !targetRir ||
    track.length < 3
  )
    return;
  const observations: Observation[] = [];
  let easy = true,
    strained = true;
  for (const [i, row] of track.slice(0, 3).entries()) {
    const week = row.sessionId && log.eligible.get(row.sessionId);
    const date = localDate(new Date(row.time));
    const newer = track[i - 1];
    if (
      !week ||
      (i === 0 && date < shiftDate(today, -7)) ||
      (newer &&
        (week !== observations[i - 1]!.week - 1 || mismatch(newer, row))) ||
      row.slot?.slotId !== slot.slotId ||
      row.slot.exerciseId !== slot.exerciseId ||
      row.slot.load !== slot.load ||
      row.slot.sideBasis !== slot.sideBasis ||
      row.cycle === undefined ||
      !row.knownBasis ||
      row.pain ||
      row.problem ||
      row.exertion === undefined ||
      row.readiness === undefined ||
      row.sets.length !== slot.sets ||
      row.sets.some(
        (s) =>
          s.weight !== weight ||
          s.pain !== false ||
          s.rir === undefined ||
          s.reps === undefined ||
          s.reps < min ||
          s.reps > max,
      )
    )
      return;
    const rir = row.sets.at(-1)!.rir!;
    const reps = row.sets.reduce((total, set) => total + set.reps!, 0);
    if (
      row.readiness < 4 ||
      row.exertion > 6 ||
      row.sets.some((s) => s.rir! <= targetRir) ||
      (newer && reps > observations[i - 1]!.reps)
    )
      easy = false;
    if (rir >= targetRir) strained = false;
    observations.push({
      week,
      date,
      rir,
      reps,
      readiness: row.readiness,
      exertion: row.exertion,
    });
  }
  if (
    strained &&
    hasStrain(observations[0]!) &&
    observations.filter(hasStrain).length >= 2
  )
    return { reason: "reduce", observations: observations.reverse() };
  if (easy && slot.sets === 2)
    return { reason: "addSet", observations: observations.reverse() };
}

type Row = {
  slot: ProgramSlot;
  reason: string;
  signal?: BlockSignal;
  current?: Sample;
  prior?: Sample;
};
function underTarget({ slot, current, prior }: Row) {
  return [current, prior].some((row) =>
    row?.sets.some(
      (set) =>
        (set.seconds ?? set.reps) < (slot.min ?? 0) ||
        (slot.targetRir !== undefined &&
          set.rir !== undefined &&
          set.rir < slot.targetRir),
    ),
  );
}
export function chooseAdjustment<T extends Row>(
  active: ProgramRevision,
  days: { rows: T[] }[],
  log: BlockLog,
  preferences?: TrainingPreferences,
) {
  if (active.deload) return;
  const rows = days.flatMap((d, day) => d.rows.map((row) => ({ row, day })));
  if (
    rows.some(
      ({ row }) =>
        !["keep", "hold", "raise", "check", "reduce", "rest"].includes(
          row.reason,
        ),
    )
  )
    return;
  const reduction = rows.find(({ row }) => row.signal?.reason === "reduce");
  if (reduction) return reduction.row;
  if (
    preferences?.goal !== "muscle" ||
    preferences.level !== "regular" ||
    rows.some(
      ({ row }) =>
        row.reason === "hold" ||
        row.reason === "reduce" ||
        row.reason === "rest" ||
        underTarget(row),
    )
  )
    return;
  const load = weeklyLoad(active.days);
  const candidates = rows.filter(({ row, day }) => {
    if (
      row.signal?.reason !== "addSet" ||
      row.reason !== "keep" ||
      (row.slot.credits && Object.keys(row.slot.credits).length)
    )
      return false;
    const first = row.signal.observations[0]!.week;
    for (const period of log.periods.slice(first - 1, first + 2)) {
      if (
        period.partial ||
        period.completed !== active.days.length ||
        active.days.some((d) => !period.completedDays.has(d.dayId)) ||
        period.readiness.length !== period.completed ||
        period.exertion.length !== period.completed ||
        period.readiness.some(lowReadiness) ||
        period.exertion.some(highEffort)
      )
        return false;
    }
    const dose = { ...row.slot, sets: 3 };
    const slots = active.days[day]!.slots.map((slot) =>
      slot.slotId === dose.slotId ? dose : slot,
    );
    const estimate = estimateDay(slots);
    return (
      !!estimate &&
      estimate.minutes <= preferences.minutes &&
      !load.impact(day, { ...dose, sets: 1 }).overlap
    );
  });
  const priority = (row: Row) =>
    Number(
      manifests[row.slot.exerciseId].priorities.some(
        (p) => p === preferences.priority,
      ),
    );
  return candidates.sort((a, b) => priority(b.row) - priority(a.row))[0]?.row;
}
