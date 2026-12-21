import type { assessCapacity } from "./capacity";
import { manifests, type ExerciseId } from "../../exercises/library";
import type { SlotInput } from "./programState";
import { weeklyLoad, type LoadDay, type RecentLoad } from "./weeklyLoad";

export type Addition = {
  slot: SlotInput;
  minutes: number;
  priority: boolean;
  familiar: boolean;
  favorite: boolean;
  advanced: boolean;
  capacity: ReturnType<typeof assessCapacity>;
  outsideKit: boolean;
  novel: boolean;
  related: boolean;
};

// Reserve the first suggestion for each day. A user's choices always override
// reservations, and the remaining days are then ranked from the edited week.
export function rankWeek(
  days: readonly LoadDay[],
  pools: readonly (readonly Addition[])[],
  history: RecentLoad,
  chosen: Partial<Record<number, ExerciseId>> = {},
) {
  const scheduled = days.map((day) => ({ slots: [...day.slots] }));
  const used = new Set(
    scheduled.flatMap((day) => day.slots.map((s) => s.exerciseId)),
  );
  const actual = weeklyLoad(days, history);
  let forecast = actual;
  return pools.map((pool, i) => {
    const rows = pool
      .map((row) => {
        const id = row.slot.exerciseId;
        const { pressure, overlap } = forecast.impact(i, row.slot);
        const repeat = used.has(id);
        const suggested =
          !row.advanced && !row.outsideKit && !overlap && !repeat;
        return {
          ...row,
          pressure,
          overlap: overlap && actual.impact(i, row.slot).overlap,
          repeat,
          suggested,
        };
      })
      .sort(
        (a, b) =>
          Number(b.suggested) - Number(a.suggested) ||
          Number(a.overlap) - Number(b.overlap) ||
          Number(a.advanced) - Number(b.advanced) ||
          Number(a.outsideKit) - Number(b.outsideKit) ||
          Number(a.repeat) - Number(b.repeat) ||
          Number(b.priority) - Number(a.priority) ||
          Number(b.novel) - Number(a.novel) ||
          Number(b.favorite) - Number(a.favorite) ||
          Number(b.familiar) - Number(a.familiar) ||
          Number(b.related) - Number(a.related) ||
          a.pressure - b.pressure ||
          a.minutes - b.minutes,
      );
    const seen = new Set<string>();
    const first: typeof rows = [],
      others: typeof rows = [];
    for (const row of rows) {
      const family = manifests[row.slot.exerciseId].family;
      if (!row.suggested || seen.has(family)) others.push(row);
      else {
        seen.add(family);
        first.push(row);
      }
    }
    const best = first[0];
    if (!chosen[i] && best) {
      scheduled[i]!.slots.push(best.slot);
      used.add(best.slot.exerciseId);
      forecast = weeklyLoad(scheduled, history);
    }
    return [...first, ...others];
  });
}
