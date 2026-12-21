import { sessionReport } from "../sessionReport";
import type { MuscleId } from "../../exercises/domain/muscleRoles";
import { isExerciseId, manifests } from "../../exercises/library";
import type { Session } from "../../training/log";
import type { ProgramState, SlotInput } from "./programState";
import { localDate } from "./calendar";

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
};

function targets(slots: readonly Pick<SlotInput, "exerciseId" | "credits">[]) {
  const result = new Set<MuscleId>();
  for (const { exerciseId, credits } of slots) {
    const roles = manifests[exerciseId].roles;
    for (const muscle of roles.primary) result.add(muscle);
    for (const muscle of roles.secondary)
      if (credits?.[muscle] === "direct") result.add(muscle);
  }
  return result;
}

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
  const { weekdays, nextWeek, replaceDates } = options;
  const version = state.versions.at(-1);
  if (
    !version ||
    !weekdays.length ||
    weekdays.some((n) => !Number.isInteger(n) || n < 0 || n > 6) ||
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
  const occupied = new Map<number, Set<MuscleId>>();
  function reserve(day: number, muscles: Set<MuscleId>) {
    const existing = occupied.get(day);
    if (!existing) occupied.set(day, muscles);
    else for (const id of muscles) existing.add(id);
  }
  const start = ordinal(today);
  if (!Number.isFinite(start)) return [];
  let cursor = start + (nextWeek ? 7 - weekday(start) : 0);
  for (const session of sessions) {
    const day = ordinal(localDate(new Date(session.finishedAt)));
    if (day < cursor - 1 || day > start) continue;
    const work = session.entries.flatMap((e) =>
      isExerciseId(e.id) && e.sets.some((s) => !s.warmup)
        ? [{ exerciseId: e.id }]
        : [],
    );
    if (!work.length) continue;
    const muscles = targets(work);
    for (const credit of sessionReport(session, state)?.credits ?? []) {
      if (credit.kind === "direct" && (credit.left || credit.right))
        muscles.add(credit.muscle);
    }
    reserve(day, muscles);
  }
  if (!replaceDates)
    for (const day of version.days) {
      const fixed = pending.get(day.dayId)?.plannedDate;
      if (fixed) reserve(ordinal(fixed.date), targets(day.slots));
    }
  const result: SuggestedDate[] = [];
  for (const [index, day] of version.days.entries()) {
    const item = pending.get(day.dayId);
    if (!item) continue;
    if (item.plannedDate && !replaceDates) {
      const anchor = ordinal(item.plannedDate.date);
      // A later pinned day may leave too little room for earlier workouts.
      if (result.length && anchor < cursor) return [];
      cursor = Math.max(cursor, anchor + 1);
      continue;
    }
    const muscles = targets(day.slots);
    const rest = new Set<MuscleId>();
    // The earliest eligible date also leaves the most room for all later days.
    for (; ; cursor++) {
      if (cursor > lastDay) return [];
      if (!weekdays.includes(weekday(cursor)) || occupied.has(cursor)) continue;
      const repeated = [...muscles].filter(
        (m) =>
          occupied.get(cursor - 1)?.has(m) || occupied.get(cursor + 1)?.has(m),
      );
      if (!repeated.length) break;
      for (const m of repeated) rest.add(m);
    }
    reserve(cursor, muscles);
    result.push({
      id: item.id,
      number: index + 1,
      previous: item.plannedDate?.date,
      date: new Date(cursor * dayMs).toISOString().slice(0, 10),
      rest: [...rest],
    });
    cursor++;
  }
  return result;
}
