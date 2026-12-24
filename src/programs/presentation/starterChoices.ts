import type { ExerciseId } from "../../exercises/library";
import { starterPreview, type starterOptions } from "../starterPrograms";
import { sameTarget, sameSwap } from "./reviewChoices";
type Starter = ReturnType<typeof starterOptions>[number];
type Extras = Partial<Record<number, ExerciseId>>;
export function retainStarterChoices(
  previous: Starter,
  current: Starter,
  accepted: readonly string[],
  extras: Extras,
  vary: boolean,
) {
  const before = starterPreview(previous, accepted, extras, vary);
  const kept: string[] = [];
  const additions: Extras = {};
  const keepSwap =
    !current.blocked && vary && sameSwap(previous.variation, current.variation);
  if (!current.blocked)
    current.days.forEach((day, i) => {
      day.slots.forEach((slot, j) => {
        const key = i + "-" + j;
        if (
          accepted.includes(key) &&
          day.adjustments[j] &&
          sameTarget(previous.days[i]?.slots[j], slot)
        )
          kept.push(key);
      });
      const id = extras[i];
      if (id && day.extras.some((e) => e.slot.exerciseId === id))
        additions[i] = id;
    });
  const after = starterPreview(current, kept, additions, keepSwap);
  const invalidated =
    current.blocked ||
    keepSwap !== vary ||
    kept.length !== accepted.length ||
    before.length !== after.length ||
    before.some((day, i) => {
      const slots = after[i]!.slots;
      return (
        day.slots.length !== slots.length ||
        day.slots.some((slot, j) => !sameTarget(slot, slots[j]))
      );
    });
  return { accepted: kept, extras: additions, vary: keepSwap, invalidated };
}
