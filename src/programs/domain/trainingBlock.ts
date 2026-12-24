import { countedSets } from "../../training/results";
import { localDate, shiftDate, validPlannedDate } from "./calendar";
import { mismatch, type Sample } from "../../training/exerciseHistory";
import { reassessDays } from "../../training/progression";
import type { Session } from "../../training/log";
import type {
  ProgramInput,
  ProgramRevision,
  ProgramSlot,
  ProgramState,
} from "./programState";
export const blockLengths = [4, 6, 8] as const;
export type BlockLength = (typeof blockLengths)[number];
export type TrainingBlock = { start: string; weeks: BlockLength };
export function validBlock(block: TrainingBlock) {
  return (
    !!block &&
    blockLengths.includes(block.weeks) &&
    validPlannedDate({ date: block.start, zone: "UTC" }) &&
    block.start < "9999-01-01"
  );
}
export function blockStatus(block: TrainingBlock, today: string) {
  const end = shiftDate(block.start, 7 * block.weeks - 1);
  const week = Array.from({ length: block.weeks }, (_, i) =>
    shiftDate(block.start, i * 7),
  ).filter((day) => day <= today).length;
  return { ...block, end, week, finished: today > end };
}

// A temporary revision can undo only set reductions. Never roll back unrelated edits.
export function reducedSlots(base: ProgramRevision, input: ProgramInput) {
  if (
    base.deload ||
    input.name !== base.name ||
    base.days.length !== input.days.length
  )
    return;
  const changed: string[] = [];
  for (const [i, day] of input.days.entries()) {
    const original = base.days[i]!;
    if (
      day.dayId !== original.dayId ||
      day.slots.length !== original.slots.length
    )
      return;
    for (const [k, s] of day.slots.entries()) {
      const prior = original.slots[k]!;
      if (
        s.slotId !== prior.slotId ||
        s.pinned !== prior.pinned ||
        s.exerciseId !== prior.exerciseId ||
        s.min !== prior.min ||
        s.max !== prior.max ||
        s.restSeconds !== prior.restSeconds ||
        s.targetRir !== prior.targetRir ||
        JSON.stringify(s.credits ?? {}) !== JSON.stringify(prior.credits ?? {})
      )
        return;
      if (s.sets === prior.sets) continue;
      if (s.sets < 1 || s.sets !== prior.sets - 1) return;
      changed.push(prior.slotId);
    }
  }
  return changed.length ? changed : undefined;
}

// A deliberately narrow observation. A changing reserve can represent progress.
export function unchangedPerformance(
  slot: ProgramSlot,
  history: Sample[],
  today: string,
) {
  const rows = history.slice(0, 4);
  const latest = rows[0];
  if (
    rows.length !== 4 ||
    !latest ||
    slot.sideBasis ||
    !slot.min ||
    !slot.max ||
    slot.targetRir === undefined ||
    !latest.sets[0]?.weight
  )
    return;
  const dates = rows.map((row) => localDate(new Date(row.time)));
  if (
    rows.some((row, i) => {
      const previous = rows[i + 1];
      return (
        !row.knownBasis ||
        row.pain ||
        row.problem ||
        row.slot?.slotId !== slot.slotId ||
        row.slot.exerciseId !== slot.exerciseId ||
        row.slot.load !== slot.load ||
        row.slot.sideBasis !== slot.sideBasis ||
        row.cycle === undefined ||
        row.time > Date.now() ||
        dates[i]! > today ||
        dates[i]! <= shiftDate(today, -reassessDays) ||
        (previous && (dates[i]! <= dates[i + 1]! || mismatch(row, previous))) ||
        row.sets.length !== slot.sets ||
        row.sets.some(
          (set, k) =>
            set.pain !== false ||
            set.rir === undefined ||
            set.rir !== latest.sets[k]?.rir ||
            set.weight !== latest.sets[0]!.weight ||
            set.reps === undefined ||
            set.reps < slot.min! ||
            set.reps > slot.max! ||
            set.reps !== latest.sets[k]?.reps,
        )
      );
    })
  )
    return;
  return dates.reverse();
}

export function blockLog(
  state: ProgramState,
  sessions: Session[],
  today: string,
) {
  const active = state.versions.at(-1);
  if (!active?.block) return;
  const { start, end, week } = blockStatus(active.block, today);
  const periods = Array.from({ length: week }, (_, index) => ({
    week: index + 1,
    start: shiftDate(start, index * 7),
    completed: 0,
    workSets: 0,
    completedDays: new Set<string>(),
    partial: 0,
    readiness: [] as number[],
    exertion: [] as number[],
  }));
  const eligible = new Map<string, number>();
  const deloads = new Set(
    state.versions.filter((v) => v.deload).map((v) => v.revisionId),
  );
  const revisions = new Set(
    state.versions
      .filter(
        (v) =>
          v.programId === active.programId &&
          v.block?.start === start &&
          v.block.weeks === active.block?.weeks,
      )
      .map((v) => v.revisionId),
  );
  const days = new Map(
    state.occurrences
      .filter((o) => revisions.has(o.revisionId))
      .map((o) => [o.id, o]),
  );
  let completed = 0,
    partial = 0;
  for (const s of sessions) {
    if (!s.program || !s.id || s.finishedAt > Date.now()) continue;
    const day = days.get(s.program.occurrenceId);
    if (
      !day ||
      day.sessionId !== s.id ||
      day.revisionId !== s.program.revisionId
    )
      continue;
    const date = localDate(new Date(s.finishedAt));
    if (date < start || date > end || date > today) continue;
    const period = periods[periods.filter((p) => p.start <= date).length - 1];
    if (!period || (day.status !== "completed" && day.status !== "partial"))
      continue;
    period[day.status]++;
    for (const _ of countedSets(s)) period.workSets++;
    if (day.status === "completed") {
      completed++;
      if (!s.program.partial && !deloads.has(day.revisionId)) {
        eligible.set(s.id, period.week);
        period.completedDays.add(day.dayId);
      }
    } else partial++;
    if (s.readiness !== undefined) period.readiness.push(s.readiness);
    if (s.exertion !== undefined) period.exertion.push(s.exertion);
  }
  // Skipped occurrences have no completion timestamp. Only their planned
  // date can place them in a block, including when a cycle was repeated later.
  let skipped = 0;
  let hasUndatedSkips = false;
  for (const { status, plannedDate } of days.values()) {
    if (status !== "skipped") continue;
    if (!plannedDate) hasUndatedSkips = true;
    else if (
      plannedDate.date >= start &&
      plannedDate.date <= end &&
      plannedDate.date <= today
    )
      skipped++;
  }
  const workSets = periods.reduce((sum, w) => sum + w.workSets, 0);
  return {
    totals: { completed, partial },
    skipped,
    hasUndatedSkips,
    workSets,
    periods,
    eligible,
  };
}
