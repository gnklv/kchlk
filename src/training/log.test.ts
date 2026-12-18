import { expect, it } from "vitest";
import {
  emptyJournal,
  addExercise,
  newSet,
  parseSet,
  finish,
  validJournal,
} from "./log";
it("keeps draft edits, prevents duplicate exercises and records checked sets only", () => {
  const journal = emptyJournal();
  addExercise(journal, "latPulldown");
  addExercise(journal, "barbellBenchPress");
  const entry = journal.draft[0]!;
  entry.sets[0] = { weight: "62,5", reps: "9", done: false };
  addExercise(journal, "barbellBenchPress");
  expect(journal.draft).toHaveLength(2);
  expect(finish(journal, 100)).toBe(false);
  entry.sets[0].done = true;
  entry.sets.push({ ...newSet(), weight: "55", reps: "8" });
  expect(validJournal(JSON.parse(JSON.stringify(journal)))).toBe(true);
  expect(finish(journal, 105)).toBe(true);
  expect(journal.draft).toEqual([]);
  expect(journal.sessions).toEqual([
    {
      finishedAt: 105,
      entries: [{ id: "barbellBenchPress", sets: [{ weight: 62.5, reps: 9 }] }],
    },
  ]);
  expect(validJournal(journal)).toBe(true);
});
it.each([
  ["", "1"],
  ["1.1.1", "2"],
  ["-1", "2"],
  ["10", "0"],
  ["11", "1.1"],
  ["10", "1e2"],
])("rejects invalid %s × %s", (weight, reps) => {
  expect(parseSet({ weight, reps, done: false })).toBeNull();
});
it("detects malformed saved records", () => {
  const journal = emptyJournal();
  addExercise(journal, "barbellSquat");
  journal.draft[0]!.sets[0]!.done = true;
  expect(validJournal(journal)).toBe(false);
  expect(validJournal({ ...emptyJournal(), favorites: ["missing"] })).toBe(
    false,
  );
  expect(validJournal({ ...emptyJournal(), sessions: [null] })).toBe(false);
});

it("retains finished sets when a variant is unavailable, but rejects invalid references", () => {
  const session = (id: string) => ({
    finishedAt: 105,
    entries: [{ id, sets: [{ weight: 50, reps: 8 }] }],
  });
  const journal = emptyJournal();
  journal.sessions = [session("retiredPress")];
  expect(validJournal(journal)).toBe(true);
  journal.sessions = [session(" ")];
  expect(validJournal(journal)).toBe(false);
});
