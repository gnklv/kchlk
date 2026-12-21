import { t } from "../../preferences";
import { timing } from "../domain/timing";

export function timingText() {
  const prep = timing.preparation / 60,
    change = timing.transition / 60;
  return t(
    `На подготовку закладываем ${prep} мин, на каждый подход — от ${timing.attempt} с. Стороны считаем отдельно. Смена упражнения занимает около ${change} мин и идёт одновременно с отдыхом. Учитываем то, что дольше. После последнего подхода тренировки отдых не добавляем.`,
    `Allow ${prep} min to prepare and at least ${timing.attempt} s per set. Count each side separately. Changing exercises takes about ${change} min and overlaps rest. We count the longer interval and exclude rest after the final set of the workout.`,
  );
}
