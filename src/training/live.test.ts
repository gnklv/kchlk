import { expect, it } from "vitest";
import { emptyJournal, newEntry, finish } from "./log";
import {
  clock,
  elapsed,
  remaining,
  begin,
  navigate,
  nextEntry,
  reconcile,
  totals,
} from "./live";

function fixture() {
  let n = 0;
  const id = () => String(++n);
  const a = newEntry("barbellBenchPress", id);
  const b = newEntry(a.id, id);
  const journal = emptyJournal();
  journal.draft = [a, b];
  const set = a.sets[0]!;
  Object.assign(set, { weight: "60", reps: "8", done: true });
  const checked = { entryId: a.entryId, setId: set.setId };
  journal.live = reconcile(journal, journal.draft, 1000, checked);
  return { journal, a, b, checked };
}
it("resumes both clocks from persisted deadlines without counting paused time", () => {
  const { journal } = fixture();
  const first = journal.live!;
  const paused = navigate(first, journal.draft, { kind: "pause" }, 21000)!;
  expect(remaining(paused, 200000)).toBe(70);
  expect(elapsed(paused, 200000)).toBe(20);
  const resumed = navigate(paused, journal.draft, { kind: "resume" }, 200000)!;
  expect(remaining(resumed, 220001)).toBe(50);
  expect(elapsed(resumed, 220001)).toBe(40);
  expect(remaining(resumed, 500000)).toBe(0);
  expect(clock(3661)).toBe("01:01:01");
});
it("keeps rest across navigation and cancels it on undo", () => {
  const { journal, a, b } = fixture();
  expect(nextEntry(journal.draft, a.entryId)).toBe(b);
  expect(nextEntry(journal.draft, b.entryId)).toBeUndefined();
  const focus = navigate(
    journal.live,
    journal.draft,
    { kind: "focus", entryId: b.entryId },
    2000,
  )!;
  expect(focus.rest).toEqual(journal.live!.rest);
  a.sets[0]!.done = false;
  expect(nextEntry(journal.draft, b.entryId)).toBe(a);
  expect(reconcile(journal, journal.draft, 3000)?.rest).toBeUndefined();
  expect(reconcile(journal, [b], 3000)?.entryId).toBe(b.entryId);
  expect(reconcile(journal, [], 3000)).toBeUndefined();
});
it("adjusts, skips and disables free rest", () => {
  const { journal, a, checked } = fixture();
  const plus = navigate(
    journal.live,
    journal.draft,
    { kind: "adjust", seconds: 15 },
    100000,
  )!;
  expect(remaining(plus, 100000)).toBe(15);
  expect(
    navigate(plus, journal.draft, { kind: "skipRest" }, 100000)?.rest,
  ).toBeUndefined();
  journal.live = navigate(
    begin(a.entryId, 0),
    journal.draft,
    { kind: "freeRest", seconds: 0 },
    500,
  )!;
  expect(
    reconcile(journal, journal.draft, 1000, checked)?.rest,
  ).toBeUndefined();
});
it("separates holds and warmups and counts distinct exercises", () => {
  const { journal, b } = fixture();
  Object.assign(b.sets[0]!, {
    weight: "20",
    reps: "10",
    done: true,
    warmup: true,
  });
  const hold = newEntry("forearmSidePlank", () => crypto.randomUUID());
  Object.assign(hold.sets[0]!, { seconds: "25", side: "left", done: true });
  journal.draft.push(hold);
  expect(finish(journal, 20000)).toBe(true);
  expect(totals(journal.sessions[0]!)).toEqual({
    exercises: 2,
    sets: 2,
    warmups: 1,
    reps: 8,
    seconds: 25,
  });
});
