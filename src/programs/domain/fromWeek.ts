import { matchesObjective } from "./selectionPolicy";
import { planningAllowed } from "./catalogPolicy";
import { plannedTimer } from "./timing";
import { manifests } from "../../exercises/library";
import type { Week } from "./model";
import type { ProgramInput, SlotInput } from "./programState";

// Only accept weeks that the editor and journal can represent without losing targets.
export function fromWeek(name: string, week: Week): ProgramInput | undefined {
  const days: ProgramInput["days"] = [];
  for (const day of week.days) {
    const slots: SlotInput[] = [];
    for (const [index, slot] of day.slots.entries()) {
      const hasNext =
        index < day.slots.length - 1 && week.ruleVersion !== "weekly-v2";
      const def = manifests[slot.exerciseId];
      const first = slot.sets[0];
      if (
        !def ||
        !matchesObjective(slot.exerciseId, slot.objective) ||
        !planningAllowed(slot.exerciseId, slot.objective, slot.revision) ||
        ![def.gear, ...def.supports].every((key) =>
          slot.requirements.includes(key),
        ) ||
        !first ||
        slot.load !== def.load ||
        slot.sideBasis !== def.sideBasis
      )
        return;
      const { min, max, unit } = first.target;
      const restSeconds = first.restAfterSeconds;
      if (unit !== (slot.load === "duration" ? "seconds" : "reps")) return;
      if (
        slot.sets.some(
          (set, i) =>
            set.role !== "work" ||
            set.side !==
              (slot.sideBasis ? (i % 2 ? "right" : "left") : undefined) ||
            set.target.unit !== unit ||
            set.target.min !== min ||
            set.target.max !== max ||
            set.restAfterSeconds !==
              plannedTimer(restSeconds, i, slot.sets.length, hasNext),
        )
      )
        return;
      slots.push({
        exerciseId: slot.exerciseId,
        sets: slot.sets.length / (slot.sideBasis ? 2 : 1),
        min,
        max,
        restSeconds,
      });
    }
    days.push({ slots });
  }
  return { name, days };
}
