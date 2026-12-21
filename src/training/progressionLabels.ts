import { t } from "../preferences";
import { reassessDays } from "./progression";
export function progressionLabels() {
  return {
    sameDay: t(
      "Обе записи за один день. Для изменения нагрузки нужны сопоставимые тренировки в разные дни.",
      "Both entries are from the same day. Load changes need comparable workouts on different days.",
    ),
    stale: t(
      `Проверьте даты тренировок. После перерыва от ${reassessDays} дней подберите вес заново. Для прогрессии запишите два свежих результата с запасом повторов и отметкой о боли.`,
      `Check your workout dates. After a break of ${reassessDays} days or more, reassess the load. Log two fresh results with RIR and pain feedback for progression.`,
    ),
    check: t(
      "Дважды достигнута верхняя граница с нужным запасом без боли. Рассмотрите минимальный доступный шаг веса.",
      "Twice at the top of the range with the target reserve and no pain. Consider the smallest available weight increase.",
    ),
  };
}
