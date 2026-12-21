import { it, expect } from "vitest";
import type { Session, SetSide } from "../../training/log";
import { dailyWork } from "./recovery";
import { loadSources, recoveryMap } from "./recoveryMap";
import { muscleNames } from "../../exercises/domain/muscleRoles";
import { loadRegions } from "../../exercises/illustration/loadRegions";

const today = "2026-12-31";
function log(day: number, side?: SetSide, rir?: number): Session {
  return {
    finishedAt: new Date(2026, 11, day, 12).getTime(),
    entries: [
      {
        id: side ? "dumbbellReverseLunge" : "barbellSquat",
        entryId: "leg",
        sets: [1, 2, 3].map((i) => ({
          setId: String(i),
          side,
          weight: 12,
          reps: 8,
          rir,
        })),
      },
    ],
  };
}
function map(...sessions: Session[]) {
  const days = dailyWork(sessions, undefined, "2026-12-27", "2027-01-04");
  return (date: string) => recoveryMap(days, date, today);
}
it("merges bilateral targets and stops showing them on the planner date", () => {
  const normal = map(log(31));
  expect(normal(today)).toHaveLength(2);
  expect(normal("2027-01-01")[0]).toMatchObject({
    side: "both",
    date: today,
    next: "2027-01-02",
    work: { sets: 3 },
  });
  expect(normal("2027-01-02")).toEqual([]);
  const hard = map(log(31, undefined, 1));
  expect(hard("2027-01-02")[0]?.next).toBe("2027-01-03");
  expect(hard("2027-01-03")).toEqual([]);
});
it("keeps different sides and their dates separate and never leaks later work", () => {
  const rows = map(log(30, "right", 1), log(31, "left"), log(32, "left", 1));
  expect(rows("2026-12-30").map((r) => r.side)).toEqual(["right", "right"]);
  expect(
    rows(today)
      .filter((r) => r.muscle === "quadriceps")
      .map((r) => [r.side, r.date]),
  ).toEqual([
    ["left", today],
    ["right", "2026-12-30"],
  ]);
  expect(rows("2027-01-02")).toEqual([]);
});
it("uses the actual working exercises for the highlighted side and day", () => {
  const sessions = [
    log(30),
    log(31, "left"),
    log(31, "right"),
    log(31, "left"),
  ];
  sessions[1]!.entries[0]!.sets[0]!.warmup = true;
  const row = map(...sessions)(today).find((r) => r.side === "left")!;
  expect(row.work.sets).toBe(5);
  expect(loadSources(row, sessions)).toEqual([
    { id: "dumbbellReverseLunge", left: 5, right: 0 },
  ]);
});
it("uses the volume threshold across multiple workouts without inventing RIR", () => {
  const rows = map(log(31), log(31), log(31));
  expect(rows("2027-01-02")[0]?.work).toEqual({ sets: 9, rated: 0, hard: 0 });
});
it.each([false, true])(
  "provides a surface region for every catalog muscle, woman=%s",
  (woman) => {
    const regions = loadRegions(woman);
    expect(Object.keys(regions).sort()).toEqual(
      Object.keys(muscleNames).sort(),
    );
    for (const r of Object.values(regions)) {
      expect(r.path).toMatch(/^M.+Z$/);
      expect(r.groups.length).toBeGreaterThan(0);
    }
  },
);
