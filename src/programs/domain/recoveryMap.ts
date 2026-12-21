import type { MuscleId } from "../../exercises/domain/muscleRoles";
import type { ExerciseId } from "../../exercises/library";
import type { ProgramState } from "./programState";
import type { SetSide, Session } from "../../training/log";
import { localDate, shiftDate } from "./calendar";
import {
  loggedSets,
  nextLoadDate,
  type DailyLoad,
  type Work,
} from "./recovery";

export type RegionLoad = {
  muscle: MuscleId;
  side: SetSide | "both";
  date: string;
  next: string;
  work: Work;
};

// Only work already logged by the selected date can contribute. A later
// session supersedes an earlier one on that side, never the opposite side.
export function recoveryMap(
  days: ReadonlyMap<string, DailyLoad>,
  selected: string,
  today: string,
) {
  const byMuscle = new Map<MuscleId, Partial<Record<SetSide, RegionLoad>>>();
  for (let offset = -2; offset <= 0; offset++) {
    const date = shiftDate(selected, offset);
    if (date > today) continue;
    const load = days.get(date);
    if (!load) continue;
    for (const [muscle, sides] of load) {
      const pair = byMuscle.get(muscle) ?? {};
      for (const side of ["left", "right"] as const) {
        const work = sides[side];
        if (!work.sets) continue;
        const next = nextLoadDate(date, work);
        if (selected < next) pair[side] = { muscle, side, date, next, work };
      }
      byMuscle.set(muscle, pair);
    }
  }
  const rows: RegionLoad[] = [];
  for (const { left, right } of byMuscle.values()) {
    if (
      left &&
      right &&
      left.date === right.date &&
      left.work.sets === right.work.sets &&
      left.work.hard === right.work.hard &&
      left.work.rated === right.work.rated
    ) {
      rows.push({ ...left, side: "both" });
    } else {
      if (left) rows.push(left);
      if (right) rows.push(right);
    }
  }
  return rows.sort(
    (a, b) => b.date.localeCompare(a.date) || b.next.localeCompare(a.next),
  );
}

export function loadSources(
  row: RegionLoad,
  sessions: readonly Session[],
  state?: ProgramState,
) {
  const sources = new Map<ExerciseId, { left: number; right: number }>();
  for (const session of sessions) {
    if (localDate(new Date(session.finishedAt)) !== row.date) continue;
    for (const { id, set, targets } of loggedSets(session, state)) {
      if (
        !targets.has(row.muscle) ||
        (row.side !== "both" && set.side && set.side !== row.side)
      )
        continue;
      const counts = sources.get(id) ?? { left: 0, right: 0 };
      if (set.side !== "right") counts.left++;
      if (set.side !== "left") counts.right++;
      sources.set(id, counts);
    }
  }
  return [...sources].map(([id, counts]) => ({ id, ...counts }));
}
