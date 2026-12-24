import type { SlotInput } from "../domain/programState";
import type { Variation } from "../domain/variation";
import { proposedSlot, type nextCycle } from "../nextCycle";

type Review = NonNullable<ReturnType<typeof nextCycle>>;
export function sameTarget(a: SlotInput | undefined, b: SlotInput | undefined) {
  return (
    !!a &&
    !!b &&
    a.exerciseId === b.exerciseId &&
    a.sets === b.sets &&
    a.min === b.min &&
    a.max === b.max &&
    a.restSeconds === b.restSeconds &&
    a.targetRir === b.targetRir
  );
}

// A favorite or a newer history sample can change the explanation without
// changing the exercise the user actually chose.
export function sameSwap(a?: Variation, b?: Variation) {
  return (
    !!a &&
    !!b &&
    a.day === b.day &&
    a.index === b.index &&
    a.from === b.from &&
    a.to === b.to
  );
}

export function retainCycleChoices(
  previous: Review,
  current: Review,
  accepted: readonly string[],
  vary: boolean,
  oldSwap?: Variation,
  newSwap?: Variation,
) {
  const kept = accepted.filter((id) => {
    const day = previous.days.find((d) =>
      d.rows.some((r) => r.slot.slotId === id),
    );
    const before = day?.rows.find((r) => r.slot.slotId === id);
    const after = current.days
      .find((d) => d.dayId === day?.dayId)
      ?.rows.find((r) => r.slot.slotId === id);
    return (
      before &&
      after &&
      before.reason === after.reason &&
      !after.reviewRest &&
      sameTarget(before.slot, after.slot) &&
      sameTarget(proposedSlot(before), proposedSlot(after))
    );
  });
  const keepSwap = vary && sameSwap(oldSwap, newSwap);
  return {
    accepted: kept,
    vary: keepSwap,
    invalidated: kept.length !== accepted.length || keepSwap !== vary,
  };
}
