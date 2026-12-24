import {
  pendingRecovery,
  extraRest,
  limitingSide,
  dailyWork,
  plannedLoad,
  type DailyLoad,
  type Work,
} from "./recovery";
import type { MuscleId } from "../../exercises/domain/muscleRoles";
import type { Session } from "../../training/log";
import type { ProgramState } from "./programState";
import { shiftDate, validWeekdays } from "./calendar";

export type ScheduleOptions = {
  weekdays: number[]; // Monday = 0
  nextWeek: boolean;
  replaceDates: boolean;
};
export type SuggestedDate = {
  id: string;
  number: number;
  previous?: string;
  date: string;
  rest: MuscleId[];
  extended: (Work & { muscle: MuscleId; date: string })[];
};

// Integer civil days keep the spacing independent of daylight saving changes.
const dayMs = 86400000;
const ordinal = (date: string) => Date.parse(date + "T00:00:00Z") / dayMs;
const lastDay = ordinal("9999-12-31");
const weekday = (day: number) => (((day + 3) % 7) + 7) % 7;

export function suggestDates(
  state: ProgramState,
  sessions: readonly Session[],
  today: string,
  options: ScheduleOptions,
): SuggestedDate[] {
  if (!Number.isFinite(ordinal(today))) return [];
  return scheduleWithHistory(
    state,
    today,
    options,
    dailyWork(sessions, state, shiftDate(today, -2), today),
  );
}

export function changesSchedule(
  state: ProgramState,
  d: SuggestedDate,
  weekdays: number[],
) {
  const saved = state.occurrences.find((o) => o.id === d.id)?.plannedDate
    ?.weekdays;
  return (
    d.previous !== d.date ||
    saved?.length !== weekdays.length ||
    weekdays.some((n) => !saved.includes(n))
  );
}

// Preview starting now without moving the booking or treating future sessions as logged work.
export function earlyStartImpact(
  state: ProgramState,
  sessions: readonly Session[],
  today: string,
  id: string,
) {
  const item = state.occurrences.find(
    (o) => o.id === id && o.status === "scheduled",
  );
  const version = state.versions.at(-1);
  const day = version?.days.find((d) => d.dayId === item?.dayId);
  if (
    !item?.plannedDate ||
    item.plannedDate.date <= today ||
    !version ||
    item.revisionId !== version.revisionId ||
    !day
  )
    return;
  const history = dailyWork(sessions, state, shiftDate(today, -2), today);
  const affected = pendingRecovery(history, day.slots, today);
  const earliest = affected
    .map((row) => row.next)
    .sort()
    .at(-1);
  const muscles = [...new Set(affected.map((row) => row.muscle))];
  // Include work already logged today when estimating the combined daily load.
  const load = plannedLoad(day.slots, history.get(today));
  const targets = plannedLoad(day.slots);
  const projected = new Map([[today, load]]);
  const through = shiftDate(today, 2);
  const upcoming = state.occurrences
    .flatMap((o) => {
      const date = o.plannedDate?.date;
      if (
        o.id === id ||
        o.status !== "scheduled" ||
        o.revisionId !== version.revisionId ||
        !date ||
        date < today ||
        date > through
      )
        return [];
      const next = version.days.find((d) => d.dayId === o.dayId);
      if (!next) return [];
      const overlap = pendingRecovery(projected, next.slots, date).filter(
        (row) => targets.has(row.muscle),
      );
      return overlap.length
        ? [
            {
              id: o.id,
              day: version.days.indexOf(next) + 1,
              date,
              muscles: overlap.map((row) => row.muscle),
            },
          ]
        : [];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
  return {
    day: version.days.indexOf(day) + 1,
    date: item.plannedDate.date,
    earliest,
    muscles,
    upcoming,
  };
}

export function recoveryNotice(
  state: ProgramState,
  sessions: readonly Session[],
  today: string,
  id: string,
) {
  const item = state.occurrences.find(
    (o) => o.id === id && o.status === "scheduled",
  );
  if (!item || state.occurrences.some((o) => o.status === "running")) return;
  const day = state.versions.at(-1)?.days.find((d) => d.dayId === item.dayId);
  if (!day) return;
  const date = item.plannedDate?.date;
  const intended = date && date > today ? date : today;
  const history = dailyWork(sessions, state, shiftDate(today, -2), today);
  const affected = pendingRecovery(history, day.slots, intended);
  if (!affected.length) return;
  const earliest = affected
    .map((row) => row.next)
    .sort()
    .at(-1)!;
  // Check a single move against the other dates, without creating or moving any of them.
  const [move] = scheduleWithHistory(
    state,
    today,
    {
      weekdays: item.plannedDate?.weekdays ?? [0, 1, 2, 3, 4, 5, 6],
      nextWeek: false,
      replaceDates: false,
    },
    history,
    id,
  );
  return {
    muscles: [...new Set(affected.map((row) => row.muscle))],
    earliest,
    suggested: move?.date,
  };
}

function scheduleWithHistory(
  state: ProgramState,
  today: string,
  options: ScheduleOptions,
  history: Map<string, DailyLoad>,
  onlyId?: string,
): SuggestedDate[] {
  const { weekdays, nextWeek, replaceDates } = options;
  const version = state.versions.at(-1);
  if (
    !version ||
    !validWeekdays(weekdays) ||
    state.occurrences.some((o) => o.status === "running")
  )
    return [];
  const pending = new Map(
    state.occurrences
      .filter(
        (o) => o.status === "scheduled" && o.revisionId === version.revisionId,
      )
      .map((o) => [o.dayId, o]),
  );
  const occupied = new Map<number, DailyLoad>();
  const start = ordinal(today);
  if (!Number.isFinite(start)) return [];
  let cursor = start + (nextWeek ? 7 - weekday(start) : 0);
  for (const [date, load] of history) occupied.set(ordinal(date), load);
  if (!replaceDates) {
    for (const day of version.days) {
      const item = pending.get(day.dayId);
      if (!item || item.id === onlyId) continue;
      const fixed = item.plannedDate;
      if (!fixed) continue;
      const at = ordinal(fixed.date);
      // Overdue plans are not evidence of completed work.
      if (at >= start)
        occupied.set(at, plannedLoad(day.slots, occupied.get(at)));
    }
  }
  const result: SuggestedDate[] = [];
  for (const [index, day] of version.days.entries()) {
    const item = pending.get(day.dayId);
    if (!item) continue;
    if (item.plannedDate && !replaceDates && item.id !== onlyId) {
      const anchor = ordinal(item.plannedDate.date);
      // A later pinned day may leave too little room for earlier workouts.
      if (result.length && anchor < cursor) return [];
      cursor = Math.max(cursor, anchor + 1);
      continue;
    }
    if (onlyId && item.id !== onlyId) continue;
    const load = plannedLoad(day.slots);
    const extended = new Map<MuscleId, SuggestedDate["extended"][number]>();
    const rest = new Set<MuscleId>();
    // The earliest eligible date also leaves the most room for all later days.
    for (; ; cursor++) {
      if (cursor > lastDay) return [];
      if (!weekdays.includes(weekday(cursor)) || occupied.has(cursor)) continue;
      let blocked = false;
      for (const [muscle, sides] of load) {
        const earlier = occupied.get(cursor - 2)?.get(muscle);
        // The earlier workout sets the interval in either direction.
        const prior = earlier && limitingSide(earlier);
        const own = limitingSide(sides);
        if (prior && extraRest(prior)) {
          extended.set(muscle, {
            muscle,
            date: new Date((cursor - 2) * dayMs).toISOString().slice(0, 10),
            ...prior,
          });
        } else if (!(
          occupied.get(cursor - 1)?.has(muscle) ||
          occupied.get(cursor + 1)?.has(muscle) ||
          (extraRest(own) && occupied.get(cursor + 2)?.has(muscle))
        ))
          continue;
        rest.add(muscle);
        blocked = true;
      }
      if (!blocked) break;
    }
    occupied.set(cursor, load);
    result.push({
      id: item.id,
      number: index + 1,
      previous: item.plannedDate?.date,
      date: new Date(cursor * dayMs).toISOString().slice(0, 10),
      rest: [...rest],
      extended: [...extended.values()],
    });
    cursor++;
  }
  return result;
}
