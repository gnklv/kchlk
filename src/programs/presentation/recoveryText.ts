import { muscleNames, type MuscleId } from "../../exercises/domain/muscleRoles";
import { englishNames } from "../../exercises/presentation/englishNames";
import { t } from "../../preferences";
import { recoveryPolicy as policy, type Work } from "../domain/recovery";
export const muscleLabel = (m: MuscleId) => t(muscleNames[m], englishNames[m]);
export function recoveryRule() {
  return t(
    `Автоплан оставляет день между нагрузками на одну мышцу. После ${policy.volume} рабочих подходов за день или ${policy.hardSets} подходов с RIR 0–${policy.maxRir} пауза увеличивается до двух дней. Это ориентир для расписания.`,
    `The planner leaves one day between workouts for the same muscle. It leaves two after ${policy.volume} work sets or ${policy.hardSets} sets at 0–${policy.maxRir} RIR on a single day. This is a scheduling estimate.`,
  );
}
export function workloadText(work: Work) {
  const total = t("Подходы", "Sets") + " · " + work.sets;
  if (!work.rated) return total + " · " + t("RIR не указан", "RIR unknown");
  return (
    total +
    " · RIR 0–" +
    policy.maxRir +
    " × " +
    work.hard +
    (work.rated < work.sets
      ? " · " + t("Без RIR", "Unrated") + " × " + (work.sets - work.rated)
      : "")
  );
}
