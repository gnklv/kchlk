import type { MuscleId } from "../../exercises/domain/muscleRoles";
import { manifests } from "../../exercises/library";
import type { Session } from "../../training/log";
import type { ProgramState, SlotInput } from "./programState";
import {
  dailyWork,
  recoveryPolicy,
  recoveryDays,
  limitingSide,
  plannedLoad,
  type Work,
} from "./recovery";
import { shiftDate } from "./calendar";

export type RecentLoad = ReadonlyMap<MuscleId, number>;
export function recentLoad(
  today: string,
  sessions: readonly Session[],
  state?: ProgramState,
) {
  const recent = new Map<MuscleId, number>();
  const history = dailyWork(sessions, state, shiftDate(today, -2), today);
  for (let ago = 0; ago <= 2; ago++) {
    const load = history.get(shiftDate(today, -ago));
    if (!load) continue;
    for (const [muscle, sides] of load) {
      const offset = recoveryDays(limitingSide(sides)) - ago;
      if (offset > 0)
        recent.set(muscle, Math.max(offset, recent.get(muscle) ?? 0));
    }
  }
  return recent;
}
export type LoadDay = { slots: readonly SlotInput[] };
type Exposure = {
  direct: number;
  indirect: number;
  byDay: number[];
  conflicts: number[];
};
// A provisional, repeating seven-day pattern. Pinned dates belong to the calendar.
const patterns: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 4],
};
export function weeklyLoad(
  days: readonly LoadDay[],
  recent: RecentLoad = new Map(),
) {
  const offsets =
    patterns[days.length] ??
    days.map((_, i) => Math.floor((i * 7) / days.length));
  const rows = new Map<MuscleId, Exposure>();
  const work = days.map(({ slots }, day) => {
    for (const slot of slots) {
      const { primary, secondary } = manifests[slot.exerciseId].roles;
      for (const muscle of new Set([...primary, ...secondary])) {
        const row: Exposure = rows.get(muscle) ?? {
          direct: 0,
          indirect: 0,
          byDay: days.map(() => 0),
          conflicts: [],
        };
        const role =
          slot.credits?.[muscle] ??
          (primary.includes(muscle) ? "direct" : "indirect");
        row[role] += slot.sets;
        if (role === "direct") row.byDay[day] = row.byDay[day]! + slot.sets;
        rows.set(muscle, row);
      }
    }
    const result = new Map<MuscleId, Work>();
    for (const [muscle, sides] of plannedLoad(slots))
      result.set(muscle, limitingSide(sides));
    return result;
  });
  function conflict(muscle: MuscleId, day: number, added = 0, hard = 0) {
    const offset = offsets[day]!;
    if ((recent.get(muscle) ?? 0) > offset) return true;
    const own = work[day]!.get(muscle);
    const interval = recoveryDays({
      sets: (own?.sets ?? 0) + added,
      hard: (own?.hard ?? 0) + hard,
      rated: own?.rated ?? 0,
    });
    for (let i = 0; i < work.length; i++) {
      if (i === day) continue;
      const other = work[i]!.get(muscle);
      if (!other) continue;
      const gap = (offsets[i]! - offset + 7) % 7;
      if (gap < interval || 7 - gap < recoveryDays(other)) return true;
    }
    return false;
  }
  for (const [i, load] of work.entries())
    for (const muscle of load.keys())
      if (conflict(muscle, i)) rows.get(muscle)!.conflicts.push(i);
  // Fractional indirect exposure is only a ranking heuristic.
  function impact(
    day: number,
    slot: Pick<SlotInput, "exerciseId" | "sets" | "targetRir">,
  ) {
    const muscles = manifests[slot.exerciseId].roles.primary;
    let pressure = 0,
      overlap = false;
    for (const m of muscles) {
      const row = rows.get(m);
      pressure = Math.max(
        pressure,
        (row?.direct ?? 0) + (row?.indirect ?? 0) / 2,
      );
      if (
        conflict(
          m,
          day,
          slot.sets,
          slot.targetRir !== undefined &&
            slot.targetRir <= recoveryPolicy.maxRir
            ? slot.sets
            : 0,
        )
      )
        overlap = true;
    }
    return { pressure, overlap };
  }
  const conflicts = [...rows]
    .filter(([, row]) => row.conflicts.length)
    .map(([id]) => id);
  return { offsets, rows, conflicts, impact };
}
