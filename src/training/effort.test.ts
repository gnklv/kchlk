import { expect, it } from "vitest";
import { emptyJournal, finish, newEntry, parseSet, validJournal } from "./log";
const bench = "barbellBenchPress";
const done = { weight: "45", reps: "8", done: true };
it("distinguishes no reps in reserve and no pain from absent feedback", () => {
  expect(parseSet(bench, done)).toEqual({ weight: 45, reps: 8 });
  const journal = emptyJournal();
  const entry = newEntry(bench, () => "id");
  journal.draft.push(entry);
  Object.assign(entry.sets[0]!, done, { rir: 0, pain: false, warmup: true });
  expect(validJournal(journal)).toBe(true);
  expect(finish(journal, 100)).toBe(true);
  const result = journal.sessions[0]!.entries[0]!.sets[0]!;
  expect(result).toMatchObject({
    weight: 45,
    reps: 8,
    rir: 0,
    pain: false,
    warmup: true,
  });
  expect(validJournal(journal)).toBe(true);
  result.rir = 11;
  expect(validJournal(journal)).toBe(false);
});
it("rejects invalid ratings on unfinished and finished work", () => {
  const journal = emptyJournal();
  const entry = newEntry(bench, () => "id");
  journal.draft.push(entry);
  for (const patch of [
    { rir: -1 },
    { rir: 0.5 },
    { rir: 11 },
    { rir: NaN },
    { rir: null },
    { pain: 1 },
    { warmup: "yes" },
  ]) {
    Object.assign(
      entry.sets[0]!,
      { rir: undefined, pain: undefined, warmup: undefined },
      patch,
    );
    expect(validJournal(journal)).toBe(false);
    expect(
      parseSet(bench, { ...entry.sets[0]!, ...done, seconds: undefined }),
    ).toBeNull();
  }
});
it("allows pain feedback but no rep rating on timed sets", () => {
  const hold = { seconds: "25", done: true, pain: true };
  expect(parseSet("forearmPlank", hold)).toEqual({ seconds: 25, pain: true });
  expect(parseSet("forearmPlank", { ...hold, rir: 1 })).toBeNull();
});
