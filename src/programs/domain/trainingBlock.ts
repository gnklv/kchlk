import { localDate, shiftDate, validPlannedDate } from "./calendar";
import { mismatch, type Sample } from "../../training/exerciseHistory";
import { reassessDays } from "../../training/progression";
import type { Session } from "../../training/log";
import type { ProgramSlot, ProgramState } from "./programState";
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

export function blockResults(
  state: ProgramState,
  sessions: Session[],
  today: string,
) {
  const active = state.versions.at(-1);
  if (!active?.block) return;
  const { start, end } = blockStatus(active.block, today);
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
    if (day.status === "completed") completed++;
    if (day.status === "partial") partial++;
  }
  return { completed, partial };
}
