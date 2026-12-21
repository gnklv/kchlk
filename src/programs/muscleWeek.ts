import { manifests, type ExerciseId } from "../exercises/library";
import type { MuscleId } from "../exercises/domain/muscleRoles";
import type { EditableSlot } from "./firstWeek";
import type { SetCredit } from "./domain/programState";

export type Source = {
  day: number;
  index: number;
  exerciseId: ExerciseId;
  sets: number;
  perSide: boolean;
  role: "primary" | "secondary" | "stabilizers";
  credit?: SetCredit;
};
export type CreditChange = Pick<Source, "day" | "index" | "credit"> & {
  muscle: MuscleId;
};
export type MuscleWeekRow = {
  muscle: MuscleId;
  sources: Source[];
  days: number[];
  direct: number;
  indirect: number;
};

// Roles describe where a muscle appears. Only explicit user entries contribute sets.
export function muscleWeek(days: readonly (readonly EditableSlot[])[]) {
  const rows = new Map<MuscleId, MuscleWeekRow>();
  days.forEach((slots, day) =>
    slots.forEach((slot, index) => {
      const { exerciseId } = slot;
      if (!exerciseId) return;
      const sets = Number(slot.sets);
      if (!Number.isInteger(sets) || sets < 1 || sets > 20) return;
      const { roles, sideBasis } = manifests[exerciseId];
      for (const role of ["primary", "secondary", "stabilizers"] as const) {
        for (const muscle of roles[role]) {
          let row = rows.get(muscle);
          if (!row) {
            row = { muscle, sources: [], days: [], direct: 0, indirect: 0 };
            rows.set(muscle, row);
          }
          if (!row.days.includes(day)) row.days.push(day);
          const credit =
            role === "stabilizers" ? undefined : slot.credits?.[muscle];
          row.sources.push({
            day,
            index,
            exerciseId,
            role,
            sets,
            credit,
            perSide: !!sideBasis,
          });
          if (credit) row[credit] += sets;
        }
      }
    }),
  );
  return [...rows.values()].sort((a, b) => b.days.length - a.days.length);
}
