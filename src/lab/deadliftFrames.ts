import { t } from "../preferences";
import {
  conventionalBarbellDeadliftRepetition as rep,
  getConventionalBarbellDeadliftPose,
} from "../exercises/domain/conventionalBarbellDeadlift";
import { getFigureProportions } from "../exercises/domain/proportions";

// Find the actual crossing on each phase's easing curve.
export function deadliftFrames(woman: boolean) {
  const shape = getFigureProportions(woman);
  function crossing(returning: boolean) {
    let lo = returning ? rep.turnaround : 0,
      hi = returning ? 1 : rep.turnaround;
    for (let i = 0; i < 20; i++) {
      const mid = (lo + hi) / 2;
      const pose = getConventionalBarbellDeadliftPose(
        rep.sample(mid).progress,
        shape,
      );
      if (pose.bar[1] < pose.right.knee[1] !== returning) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }
  return [
    {
      get label() {
        return t("На полу", "Floor");
      },
      cycle: 0,
    },
    {
      get label() {
        return t("Колени ↑", "Knees ↑");
      },
      cycle: crossing(false),
    },
    {
      get label() {
        return t("Вверху", "Top");
      },
      cycle: rep.turnaround,
    },
    {
      get label() {
        return t("Колени ↓", "Knees ↓");
      },
      cycle: crossing(true),
    },
  ];
}
