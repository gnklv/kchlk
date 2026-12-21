import { it, expect } from "vitest";
import { emptyProfile } from "../profile/profile";
import type { Session } from "../training/log";
import { basis } from "../training/progress";
import { weekDraft } from "./weekDraft";
const bench = "barbellBenchPress";
const plank = "forearmSidePlank";
const prefs = emptyProfile().training;
function session(time: number): Session {
  return {
    finishedAt: time,
    entries: [
      {
        entryId: "e" + time,
        id: bench,
        basis: basis(bench),
        sets: [
          { setId: "warmup", reps: 10, weight: 30, warmup: true },
          { setId: "work", reps: 6, weight: 60, rir: 2 },
        ],
      },
    ],
  };
}
it("uses only the latest sessions in chronological order and leaves history untouched", () => {
  const sessions = [session(3), session(2), session(1)];
  const { days } = weekDraft({ ...prefs, days: 2 }, sessions);
  expect(days.map((day) => day.source)).toEqual([2, 3]);
  expect(days[0]?.slots).toEqual([
    { exerciseId: bench, sets: 1, restSeconds: 0 },
  ]);
  expect(sessions.map((s) => s.finishedAt)).toEqual([3, 2, 1]);
});
it("leaves missing days blank and does not fill from incompatible equipment or old measurements", () => {
  expect(weekDraft(prefs, []).days).toEqual([
    { slots: [] },
    { slots: [] },
    { slots: [] },
  ]);
  const previous = session(3);
  expect(weekDraft({ ...prefs, gear: ["cable"] }, [previous]).omitted).toBe(1);
  delete previous.entries[0]!.basis;
  expect(weekDraft(prefs, [previous]).omitted).toBe(1);
});
it("omits exercises flagged for pain across the selected sessions", () => {
  const previous = session(3);
  previous.entries[0]!.sets[1]!.pain = true;
  expect(weekDraft(prefs, [previous, session(2)]).omitted).toBe(2);
});
it("counts matched sides once and rejects asymmetric histories", () => {
  const entry: Session["entries"][number] = {
    entryId: "e",
    id: plank,
    basis: basis(plank),
    sets: [{ setId: "l", side: "left", seconds: 30 }],
  };
  const sessions = [{ finishedAt: 1, entries: [entry] }];
  expect(weekDraft(prefs, sessions).omitted).toBe(1);
  entry.sets.push({ setId: "r", side: "right", seconds: 25 });
  expect(weekDraft(prefs, sessions).days[0]?.slots[0]?.sets).toBe(1);
});
it("skips partial programs, removed variants and unsupported set counts", () => {
  const partial = session(3);
  partial.program = {
    name: "A",
    version: 1,
    dayId: "d",
    occurrenceId: "o",
    revisionId: "r",
    dayNumber: 1,
    partial: true,
  };
  const old = session(2);
  old.entries[0]!.id = "retired";
  const long = session(1);
  long.entries[0]!.sets = Array.from({ length: 21 }, (_, i) => ({
    setId: String(i),
    weight: 30,
    reps: 5,
  }));
  expect(weekDraft(prefs, [partial, old, long]).omitted).toBe(3);
});
