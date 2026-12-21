import type { ExerciseId } from "../exercises/library";
import { manifests } from "../exercises/library";
import { t } from "../preferences";
import { reassessDays } from "./progression";
export function progressionLabels() {
  return {
    hold: t(
      "Цель выполнена, но на двух тренировках подряд вы отмечали низкое самочувствие или высокую нагрузку. Пока сохраните прежнюю цель.",
      "You met the target, but reported low readiness twice or high effort twice. Keep the current target for now.",
    ),
    readiness: t(
      "Сегодня вы отметили низкое самочувствие. Отложите прибавку и оцените нагрузку после разминки.",
      "You reported low readiness today. Hold off on increasing the load and reassess after warming up.",
    ),
    recovery: t(
      "Эти мышцы недавно работали и могут ещё восстанавливаться. Пока отложите прибавку.",
      "These muscles worked recently and may still be recovering. Hold off on increasing the load for now.",
    ),
    rest: t(
      "Дважды не хватило повторов в последнем подходе. Можно увеличить отдых между подходами.",
      "The final set fell short twice. Try more rest between sets.",
    ),
    sameDay: t(
      "Обе записи за один день. Для изменения нагрузки нужны сопоставимые тренировки в разные дни.",
      "Both entries are from the same day. Load changes need comparable workouts on different days.",
    ),
    stale: t(
      `Проверьте даты тренировок. После перерыва от ${reassessDays} дней пересмотрите цель. Для прогрессии нужны два свежих результата с обратной связью.`,
      `Check your workout dates. After a break of ${reassessDays} days or more, review the target. Log two fresh results with feedback for progression.`,
    ),
    raise: t(
      "Во всех подходах дважды превысили минимум с нужным запасом. Можно добавить один повтор к нижней границе.",
      "Every set beat the minimum with enough reserve twice. Consider raising the minimum by one rep.",
    ),
    raiseTime: t(
      "Все удержания в двух тренировках были дольше минимума. Можно увеличить время в пределах диапазона.",
      "Every hold exceeded the minimum in both workouts. Consider a longer target within the range.",
    ),
  };
}

export function ceilingLabel(id: ExerciseId, assistance?: number) {
  switch (manifests[id].load) {
    case "duration":
      return t(
        "Дважды достигли верхней границы времени. Сохраните её и проверьте технику перед усложнением.",
        "You reached the time limit twice. Maintain it and review your form before progressing.",
      );
    case "assistance":
      return assistance && assistance > 0
        ? t(
            "Дважды достигли максимума с запасом. На том же тренажёре можно уменьшить противовес на минимальный шаг.",
            "You reached the top of the range twice with reserve. Consider one step less assistance on the same machine.",
          )
        : t(
            "Противовес уже на нуле. Проверьте технику перед переходом к варианту без помощи.",
            "Assistance is already zero. Review your form before trying the unassisted variation.",
          );
    case "bodyweight":
      return id === "pronatedPullUp" || id === "parallelBarDip"
        ? t(
            "Дважды достигли максимума с запасом. Если техника стабильна, можно отдельно попробовать вариант с отягощением.",
            "You reached the top of the range twice with reserve. If your form is consistent, consider trying the weighted variation separately.",
          )
        : t(
            "Дважды достигли максимума с запасом. Сохраните цель или выберите более сложный вариант вручную.",
            "You reached the top of the range twice with reserve. Keep the target or choose a harder variation manually.",
          );
    case "addedWeight":
      return t(
        "Дважды достигли максимума с запасом. Рассмотрите минимальную прибавку к отягощению.",
        "You reached the top of the range twice with reserve. Consider the smallest increase in added weight.",
      );
    default:
      return t(
        "Дважды достигли верхней границы с нужным запасом без боли. Рассмотрите минимальный доступный шаг веса.",
        "Twice at the top of the range with the target reserve and no pain. Consider the smallest available weight increase.",
      );
  }
}
