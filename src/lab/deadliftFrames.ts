import { t } from "../preferences";

import type { Movement } from "../exercises/library";
import { getFigureProportions } from "../exercises/domain/proportions";

export function deadliftFrames(woman: boolean, movement: Movement) {
  const shape = getFigureProportions(woman);
  const { repetition: rep } = movement;
  function height(cycle: number) {
    const pose = movement.pose(rep.sample(cycle).progress, shape);
    if (!("deadlift" in pose)) throw new Error("Expected barbell hinge");
    return pose.deadlift.bar[1] - pose.deadlift.right.knee[1];
  }
  const startsHigh = height(0) > 0;
  function crossing(lo: number, hi: number, rising: boolean) {
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      if (height(mid) < 0 === rising) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  return [
    {
      get label() {
        return startsHigh ? t("Вверху", "Top") : t("На полу", "Floor");
      },
      cycle: 0,
    },
    {
      get label() {
        return startsHigh ? t("Колени ↓", "Knees ↓") : t("Колени ↑", "Knees ↑");
      },
      cycle: crossing(0, rep.turnaround, !startsHigh),
    },
    {
      get label() {
        return startsHigh ? t("Внизу", "Bottom") : t("Вверху", "Top");
      },
      cycle: rep.turnaround,
    },
    {
      get label() {
        return startsHigh ? t("Колени ↑", "Knees ↑") : t("Колени ↓", "Knees ↓");
      },
      cycle: crossing(rep.turnaround, 1, startsHigh),
    },
  ];
}
