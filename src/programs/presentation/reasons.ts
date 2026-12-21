import type { Blocker, PlannedSlot } from "../domain/model";
import type { Translation } from "../../exercises/library/manifest";

// The caller can show the affected day, capability or exercise next to the reason.
export const programReasons = {
  unreviewed: [
    "Нет допуска к автоматическому подбору",
    "Automatic selection has not been approved",
  ],
  "unsupported-schedule": [
    "Нет программы для этих параметров",
    "No program matches these preferences",
  ],
  "no-compatible-variant": [
    "Нет подходящего упражнения",
    "No compatible exercise",
  ],
  capacity: [
    "Проверьте, подходит ли цель по повторам или времени",
    "Check your rep or hold capacity for this target",
  ],
  unplayable: ["Демонстрация недоступна", "Demonstration unavailable"],
  "unsupported-log": [
    "Нельзя задать подходы для этого варианта",
    "Unsupported set prescription",
  ],
  excluded: ["Упражнение исключено", "Exercise excluded"],
  "missing-setup": [
    "Не хватает оборудования",
    "Required equipment unavailable",
  ],
  "confirm-capability": [
    "Уточните доступность оборудования",
    "Confirm equipment availability",
  ],
  "time-limit": [
    "Тренировка не укладывается в отведённое время",
    "Session exceeds the time budget",
  ],
  "weekly-volume": [
    "Не удалось распределить прямые подходы по дням",
    "Daily direct-set targets could not be met",
  ],
  "search-limit": [
    "Поиск приостановлен до проверки всех вариантов",
    "Search stopped before checking all combinations",
  ],
  "required-lift": ["Обязательное упражнение программы", "Required lift"],
  "template-preference": [
    "Предпочтительный вариант программы",
    "Preferred template variant",
  ],
  "comparable-history": [
    "Есть сопоставимые результаты",
    "Comparable history available",
  ],
  "setup-fit": ["Подходит по оборудованию", "Fits the available equipment"],
} satisfies Record<Blocker["code"] | PlannedSlot["reason"], Translation>;
