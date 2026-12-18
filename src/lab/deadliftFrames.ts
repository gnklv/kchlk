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
    { label: "На полу", cycle: 0 },
    { label: "Колени ↑", cycle: crossing(false) },
    { label: "Вверху", cycle: rep.turnaround },
    { label: "Колени ↓", cycle: crossing(true) },
  ];
}
