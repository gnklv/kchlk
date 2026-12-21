import { weeklyLoad, type RecentLoad } from "./weeklyLoad";
import type { Template } from "./templates";
import type { Group, Option } from "./selection";
import { timing } from "./timing";

function ranked(group: Group, chosen: Option[][], recent?: RecentLoad) {
  if (group.options.length <= 1) return group.options;
  // Sparse rows during backtracking contain only the already assigned slots.
  const load = weeklyLoad(
    chosen.map((day) => ({
      slots: day.flatMap((o) => [
        { exerciseId: o.slot.exerciseId, sets: o.setsPerSide, restSeconds: 0 },
      ]),
    })),
    recent,
  );
  const impact = (o: Option) =>
    load.impact(group.day, {
      exerciseId: o.slot.exerciseId,
      sets: o.setsPerSide,
    });

  const previous = chosen[group.day]![group.index - 1]?.slot.requirements ?? [];
  const changes = (option: Option) =>
    option.slot.requirements.filter((k) => !previous.includes(k)).length;
  // Stable sort retains catalog ID order as the final tie-break.
  return [...group.options].sort(
    (a, b) =>
      a.unknown.length - b.unknown.length ||
      Number(impact(a).overlap) - Number(impact(b).overlap) ||
      Number(b.slot.reason === "comparable-history") -
        Number(a.slot.reason === "comparable-history") ||
      Number(b.slot.exerciseId === group.spec.preferred) -
        Number(a.slot.exerciseId === group.spec.preferred) ||
      changes(a) - changes(b) ||
      impact(a).pressure - impact(b).pressure,
  );
}

export type Budget = { remaining: number };

// A visit consumes one candidate assignment, independent of the speed of the device.
export function search(
  template: Template,
  groups: Group[],
  seconds: number,
  budget: Budget,
  recent?: RecentLoad,
): Option[][] | "limit" | undefined {
  if (groups.some((group) => !group.options.length)) return;
  const order = [...groups].sort((a, b) => a.options.length - b.options.length);
  const chosen: Option[][] = template.days.map(() => []);
  const minimum = order.map((g) =>
    Math.min(...g.options.map((o) => o.seconds)),
  );
  const time = template.days.map<number>(() => timing.preparation);
  order.forEach((group, i) => (time[group.day]! += minimum[i]!));
  if (time.some((t) => t > seconds)) return;
  const target = template.target;
  // Reserve the maximum remaining direct credit per day. A different day
  // cannot compensate for an omitted exposure, even if the weekly sum fits.
  const remaining = target ? [...target.directByDay] : [];
  const credit = (option: Option) =>
    target && option.mapping?.direct.includes(target.muscle)
      ? option.setsPerSide
      : 0;
  const maximum = order.map((group) => Math.max(...group.options.map(credit)));
  const capacity = template.days.map(() => 0);
  order.forEach((group, i) => (capacity[group.day]! += maximum[i]!));
  if (remaining.some((sets, day) => sets > capacity[day]!)) return;

  function visit(i: number): boolean | "limit" {
    if (i === order.length) return remaining.every((sets) => sets === 0);
    const group = order[i]!;
    const { day, index } = group;
    for (const option of ranked(group, chosen, recent)) {
      if (budget.remaining <= 0) return "limit";
      budget.remaining--;
      const extra = option.seconds - minimum[i]!;
      if (time[day]! + extra > seconds) continue;
      const sets = credit(option);
      if (target) {
        const needed = remaining[day]! - sets;
        if (needed < 0 || needed > capacity[day]! - maximum[i]!) continue;
        remaining[day] = needed;
        capacity[day]! -= maximum[i]!;
      }
      chosen[day]![index] = option;
      time[day]! += extra;

      const result = visit(i + 1);
      if (result) return result;
      if (target) {
        remaining[day]! += sets;
        capacity[day]! += maximum[i]!;
      }
      time[day]! -= extra;
      delete chosen[day]![index];
    }
    return false;
  }
  const result = visit(0);
  return result === "limit" ? "limit" : result ? chosen : undefined;
}
