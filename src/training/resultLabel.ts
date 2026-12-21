import type { ExerciseId } from "../exercises/library";
import { addedWeight } from "./results";
import { locale, t } from "../preferences";
import { repsOnly, type Result } from "./log";

export function resultLabel(id: ExerciseId, set: Result) {
  if (set.seconds !== undefined) return set.seconds + t(" с", " s");
  if (repsOnly(id)) return set.reps + t(" повт.", " reps");
  const kg = (set.assistanceKg ?? set.weight).toLocaleString(locale.value, {
    maximumFractionDigits: 10,
  });
  return (
    (set.assistanceKg !== undefined
      ? t("противовес ", "assistance ")
      : addedWeight(id)
        ? "+"
        : "") +
    kg +
    t(" кг × ", " kg × ") +
    set.reps
  );
}
