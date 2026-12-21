import { muscleWeek } from "./muscleWeek";
import { manifests } from "../exercises/library";
import type { Group } from "../exercises/library/manifest";
import { attemptsFor, estimateDay, type EditableSlot } from "./firstWeek";

export type WeekRows = readonly { slots: readonly EditableSlot[] }[];

export function weekOverview(rows: WeekRows, limit?: number) {
  const groups = new Map<Group, number>();
  let attempts = 0,
    minutes = 0;
  const days = rows.map(({ slots }) => {
    const estimate = estimateDay(slots);
    const incomplete = !estimate || slots.some((s) => !s.exerciseId);
    if (!estimate) return { incomplete, estimate, extra: 0 };
    attempts += estimate.attempts;
    minutes += estimate.minutes;
    for (const slot of slots) {
      if (!slot.exerciseId) continue;
      const { group } = manifests[slot.exerciseId];
      groups.set(
        group,
        (groups.get(group) ?? 0) +
          attemptsFor(slot.exerciseId, Number(slot.sets)),
      );
    }
    return {
      estimate,
      incomplete,
      extra: limit === undefined ? 0 : Math.max(0, estimate.minutes - limit),
    };
  });
  return {
    days,
    minutes,
    attempts,
    incomplete: days.some((d) => d.incomplete),
    muscles: muscleWeek(
      rows.map((row, i) => (days[i]?.estimate ? row.slots : [])),
    ),
    groups: [...groups].sort((a, b) => b[1] - a[1]),
  };
}
