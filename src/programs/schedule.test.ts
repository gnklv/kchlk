import { expect, it } from "vitest";
import {
  closedCycleAfterBlock,
  calendarWeek,
  cycleSchedule,
  nextWorkout,
} from "./schedule";
import { applyProgram } from "./domain/program";
import { emptyJournal } from "../training/log";

function schedule(...dates: (string | undefined)[]) {
  let id = 0;
  const journal = applyProgram(
    emptyJournal(),
    {
      kind: "save",
      input: {
        name: "Strength",
        days: dates.map(() => ({
          slots: [{ exerciseId: "barbellSquat", sets: 3, restSeconds: 60 }],
        })),
      },
    },
    () => String(++id),
    1,
  )!;
  const state = journal.programs!;
  state.occurrences.forEach((day, i) => {
    const date = dates[i];
    if (date) day.plannedDate = { date, zone: "UTC" };
  });
  return cycleSchedule(state, []);
}
const today = "2026-01-01";
it("starts the week on Monday through Sunday across year boundaries", () => {
  const dates = [
    "2025-12-29",
    "2025-12-30",
    "2025-12-31",
    today,
    "2026-01-02",
    "2026-01-03",
    "2026-01-04",
  ];
  for (const d of dates) expect(calendarWeek(d)).toEqual(dates);
  expect(calendarWeek("2024-03-01")[3]).toBe("2024-02-29");
});
it("prioritizes today in program order and then the earliest future date", () => {
  const days = schedule(
    undefined,
    "2025-12-31",
    "2026-02-01",
    today,
    today,
    "2026-01-03",
  );
  expect(nextWorkout(days, today)?.number).toBe(4);
  days[3]!.status = "partial";
  expect(nextWorkout(days, today)?.number).toBe(5);
  days[4]!.status = "completed";
  expect(nextWorkout(days, today)?.number).toBe(6);
  expect(days.map((d) => d.number)).toEqual([1, 2, 3, 4, 5, 6]);
});
it("offers the most recent overdue workout without skipping it, then undated days", () => {
  const days = schedule(undefined, "2025-11-12", "2025-12-02", undefined);
  expect(nextWorkout(days, today)).toBe(days[2]);
  expect(days[2]!.status).toBe("scheduled");
  days[2]!.status = "skipped";
  days[1]!.status = "completed";
  expect(nextWorkout(days, today)).toBe(days[0]);
  days[0]!.status = "partial";
  days[3]!.status = "running";
  expect(nextWorkout(days, today)).toBeUndefined();
});

it("keeps the last in-block cycle separate from undated repeats after the block", () => {
  const days = schedule(undefined, undefined).map((day) => ({
    ...day,
    cycle: 5,
    status: "skipped" as const,
  }));
  const result = { number: 5, completed: 0, partial: 0, skipped: 2 };
  expect(closedCycleAfterBlock(days, today, today)).toBeUndefined();
  expect(closedCycleAfterBlock(days, today, "2026-01-02")).toEqual(result);
  expect(closedCycleAfterBlock(days, today)).toEqual(result);
  expect(
    closedCycleAfterBlock(
      days.map((d) => ({ ...d, cycle: 1 })),
      today,
    ),
  ).toBeUndefined();
  expect(
    closedCycleAfterBlock(schedule(undefined), today, "2026-01-02"),
  ).toBeUndefined();
});
it("uses available workout dates without inventing dates for other skips", () => {
  const days = schedule(undefined, undefined);
  days[0]!.status = "partial";
  days[1]!.status = "skipped";
  days[0]!.actual = "2026-01-02";
  expect(closedCycleAfterBlock(days, today)).toEqual({
    number: 1,
    completed: 0,
    partial: 1,
    skipped: 1,
  });
  days[0]!.actual = today;
  expect(closedCycleAfterBlock(days, today)).toBeUndefined();
  expect(days[1]!.planned).toBeUndefined();
});
