import { it, expect } from "vitest";
import conventional from "../exercises/library/conventionalBarbellDeadlift/motion";
import { locale } from "../preferences";
import { deadliftFrames } from "./deadliftFrames";
import {
  conventionalBarbellDeadliftRepetition as rep,
  getConventionalBarbellDeadliftPose,
} from "../exercises/domain/conventionalBarbellDeadlift";
import { getFigureProportions } from "../exercises/domain/proportions";
import { getInspectionPose } from "../exercises/domain/inspection";
import { validateCycle } from "./validation";
it.each([false, true])(
  "locates knee crossings and validates deadlift contacts in both phases, woman=%s",
  (woman) => {
    const marks = deadliftFrames(woman, conventional);
    expect(marks[0]!.cycle).toBe(0);
    expect(marks[2]!.cycle).toBe(rep.turnaround);
    for (const i of [1, 3]) {
      const { progress, returning } = rep.sample(marks[i]!.cycle);
      expect(returning).toBe(i === 3);
      const pose = getConventionalBarbellDeadliftPose(
        progress,
        getFigureProportions(woman),
      );
      expect(pose.bar[1]).toBeCloseTo(pose.right.knee[1], 3);
    }
    const checks = validateCycle(
      (t) =>
        getInspectionPose(
          "conventionalBarbellDeadlift",
          woman,
          rep.sample(t).progress,
        ),
      132,
    );
    expect(checks.every((c) => !c.failed)).toBe(true);
  },
);

it("translates existing landmarks without moving the selected frame", () => {
  const previous = locale.value;
  try {
    locale.value = "ru";
    const marks = deadliftFrames(false, conventional);
    const cycles = marks.map((mark) => mark.cycle);
    expect(marks[1]?.label).toBe("Колени ↑");
    locale.value = "en";
    expect(marks.map((mark) => mark.label)).toEqual([
      "Floor",
      "Knees ↑",
      "Top",
      "Knees ↓",
    ]);
    expect(marks.map((mark) => mark.cycle)).toEqual(cycles);
  } finally {
    locale.value = previous;
  }
});
