import { applyProgram } from "../programs/domain/program";
import { estimateDay } from "../programs/firstWeek";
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

it("keeps actual time separate when skipping rest or moving equipment after the timer", () => {
  let seq = 0;
  const allocate = () => String(++seq);
  const slots = [
    { exerciseId: "barbellBenchPress", sets: 2, restSeconds: 180 },
    { exerciseId: "barbellSquat", sets: 1, restSeconds: 90 },
  ] as const;
  const saved = applyProgram(
    emptyJournal(),
    {
      kind: "save",
      input: { name: "Transitions", days: [{ slots: [...slots] }] },
    },
    allocate,
    0,
  )!;
  const run = applyProgram(
    saved,
    { kind: "start", occurrenceId: saved.programs!.occurrences[0]!.id },
    allocate,
    0,
  )!;
  run.live = begin(run.draft[0]!.entryId, 0);
  function complete(index: number, seconds: number) {
    const entry = run.draft[index]!;
    const set = entry.sets.find((s) => !s.done)!;
    Object.assign(set, { done: true, reps: "6", weight: "50" });
    run.live = reconcile(run, run.draft, seconds * 1000, {
      entryId: entry.entryId,
      setId: set.setId,
    });
  }
  complete(0, 540);
  run.live = navigate(run.live, run.draft, { kind: "skipRest" }, 540000);
  expect(run.live?.rest).toBeUndefined();
  complete(0, 600);
  expect(remaining(run.live!, 600000)).toBe(180);
  // Finish resting, then spend two more minutes changing equipment.
  complete(1, 600 + 180 + 120 + 60);
  expect(run.live?.rest).toBeUndefined();
  expect(finish(run, 960000)).toBe(true);
  expect(run.sessions[0]?.durationSeconds).toBe(16 * 60);
  expect(estimateDay(run.programs!.versions[0]!.days[0]!.slots)?.minutes).toBe(
    17,
  );
});

it("keeps a paused rest intact across reload and rejects timer adjustments until resume", () => {
  const { journal } = fixture();
  const paused = structuredClone(
    navigate(journal.live, journal.draft, { kind: "pause" }, 21000)!,
  );
  for (const command of [
    { kind: "skipRest" },
    { kind: "adjust", seconds: 15 },
    { kind: "freeRest", seconds: 60 },
  ] as const) {
    expect(navigate(paused, journal.draft, command, 41000)).toBeUndefined();
  }
  const resumed = navigate(paused, journal.draft, { kind: "resume" }, 85000)!;
  expect(remaining(resumed, 85000)).toBe(70);
  expect(elapsed(resumed, 85000)).toBe(20);
  expect(
    navigate(resumed, journal.draft, { kind: "resume" }, 86000),
  ).toBeUndefined();
});
