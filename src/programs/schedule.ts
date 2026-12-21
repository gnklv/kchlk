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
