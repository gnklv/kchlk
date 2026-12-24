import type { Session } from "../training/log";
import { completionDate } from "./domain/calendar";
import type { ProgramState } from "./domain/programState";
import { programCycles, weekReport } from "./weekReport";

export function cycleSchedule(
  state: ProgramState,
  sessions: readonly Session[],
) {
  const cycle = programCycles(state)[0];
  if (!cycle) return [];
  const report = weekReport(cycle, state, sessions);
  return cycle.days.map(({ day }, index) => {
    const d = report.days[index]!;
    return {
      id: d.id,
      cycle: cycle.number,
      number: d.number,
      status: d.status,
      planned: d.plannedDate?.date,
      actual:
        d.finishedAt === undefined
          ? undefined
          : completionDate(d.finishedAt, d.plannedDate?.zone),
      slots: day.slots,
      minutes: d.estimate,
    };
  });
}

type ScheduleDay = ReturnType<typeof cycleSchedule>[number];
// Only decide which result to lead with. Undated skips never acquire a
// workout date or contribute to a block's dated totals.
export function closedCycleAfterBlock(
  days: readonly ScheduleDay[],
  end: string,
  createdOn?: string,
) {
  const first = days[0];
  if (
    !first ||
    days.some((d) => d.status === "scheduled" || d.status === "running")
  )
    return;
  const dates = days.flatMap((day) => {
    const date = day.actual ?? day.planned;
    return date ? [date] : [];
  });
  // Legacy repeats have no creation date. Prefer the known cycle result
  // over attributing a completely undated repeat to an expired block.
  const undatedRepeat =
    !createdOn &&
    first.cycle > 1 &&
    !dates.length &&
    days.every((day) => day.status === "skipped");
  const datedAfter = dates.length > 0 && dates.every((date) => date > end);
  if (!(createdOn && createdOn > end) && !datedAfter && !undatedRepeat) return;
  const count = (status: ScheduleDay["status"]) =>
    days.filter((day) => day.status === status).length;
  return {
    number: first.cycle,
    completed: count("completed"),
    partial: count("partial"),
    skipped: count("skipped"),
  };
}

export function nextWorkout(days: readonly ScheduleDay[], today: string) {
  const pending = days.filter((d) => d.status === "scheduled");
  const dated = pending
    .filter((d) => d.planned)
    .sort((a, b) => a.planned!.localeCompare(b.planned!));
  return dated.find((d) => d.planned! >= today) ?? dated.at(-1) ?? pending[0];
}

export function calendarWeek(today: string) {
  const date = new Date(today + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, () => {
    const day = date.toISOString().slice(0, 10);
    date.setUTCDate(date.getUTCDate() + 1);
    return day;
  });
}
