import { expect, it } from "vitest";
import {
  applyProgram,
  type ProgramCommand,
  type SlotInput,
} from "./domain/program";
import { emptyJournal, finish } from "../training/log";
import { programCycles, weekReport } from "./weekReport";

const press = {
  exerciseId: "barbellBenchPress",
  sets: 2,
  min: 6,
  max: 8,
  restSeconds: 60,
  credits: { pectoralisMajor: "direct", tricepsBrachii: "indirect" },
} as const;
const plank = {
  exerciseId: "forearmSidePlank",
  sets: 1,
  min: 20,
  max: 30,
  restSeconds: 0,
  credits: { obliques: "direct" },
} as const;
const done = { done: true, weight: "40", reps: "7" };
function setup(...slots: SlotInput[]) {
  let n = 0;
  const next = () => String(++n);
  let journal = emptyJournal();
  function command(c: ProgramCommand) {
    const updated = applyProgram(journal, c, next, 100);
    if (!updated) throw new Error(c.kind);
    journal = updated;
  }
  command({
    kind: "save",
    input: { name: "A", days: slots.map((s) => ({ slots: [s] })) },
  });
  const ids = journal.programs!.occurrences.map((o) => o.id);
  function report(index = 0) {
    const state = journal.programs!;
    return weekReport(programCycles(state)[index]!, state, journal.sessions);
  }
  function start(i: number) {
    command({ kind: "start", occurrenceId: ids[i]! });
    return journal.draft[0]!;
  }
  function save(seconds?: number) {
    expect(finish(journal, 200)).toBe(true);
    journal.sessions[0]!.durationSeconds = seconds;
  }
  return {
    command,
    report,
    start,
    save,
    ids,
    next,
    get journal() {
      return journal;
    },
  };
}
it("keeps all planned days but distinguishes partial, skipped, ongoing and scheduled work", () => {
  const x = setup(press, plank, press, press);
  const d = x.start(0);
  Object.assign(d.sets[0]!, done);
  d.sets.push(
    { ...done, setId: x.next() },
    { ...done, setId: x.next(), warmup: true },
  );
  x.save(300);
  x.command({ kind: "skip", occurrenceId: x.ids[1]! });
  Object.assign(x.start(2).sets[0]!, done);
  const r = x.report();
  expect(r.days.map((d) => d.status)).toEqual([
    "partial",
    "skipped",
    "running",
    "scheduled",
  ]);
  expect(r).toMatchObject({
    planned: 8,
    completed: 1,
    finished: 1,
    skipped: 1,
    extras: 1,
    targeted: 1,
    inRange: 1,
    seconds: 300,
    minutes: 43,
  });
  expect(r.credits[0]).toMatchObject({ planned: 6, left: 1, right: 1 });
  expect(r.credits[2]).toMatchObject({ planned: 1, left: 0, right: 0 });
});
it("preserves original targets and removes obsolete future schedules after an edit", () => {
  const x = setup(press, press);
  const d = x.start(0);
  const v = x.journal.programs!.versions[0]!;
  Object.assign(d.sets[0]!, done);
  x.save();
  x.command({
    kind: "save",
    baseId: v.revisionId,
    input: {
      name: "edited",
      days: v.days.map((day) => ({
        dayId: day.dayId,
        slots: [{ ...press, sets: 5 }],
      })),
    },
  });
  const r = x.report();
  expect(r.days.map((d) => d.version)).toEqual([1, 2]);
  expect(r).toMatchObject({ planned: 7, completed: 1, missingTimes: 1 });
  expect(r.credits[0]).toMatchObject({ planned: 7, left: 1, right: 1 });
});
it("separates repeated cycles, unrelated programs, free sessions and missing history", () => {
  const x = setup(press);
  const first = x.start(0);
  first.sets.forEach((s) => Object.assign(s, done));
  x.save(80);
  x.journal.sessions.push({
    finishedAt: 202,
    durationSeconds: 500,
    entries: [],
  });
  x.command({
    kind: "repeat",
    revisionId: x.journal.programs!.versions[0]!.revisionId,
  });
  expect(x.report()).toMatchObject({ planned: 2, completed: 0, seconds: 0 });
  x.command({
    kind: "skip",
    occurrenceId: x.journal.programs!.occurrences.at(-1)!.id,
  });
  x.command({ kind: "save", input: { name: "B", days: [{ slots: [plank] }] } });
  expect(x.report()).toMatchObject({ finished: 0, skipped: 0 });
  expect(x.report(1).skipped).toBe(1);
  expect(x.report(2)).toMatchObject({ finished: 1, completed: 2, seconds: 80 });
  x.journal.sessions.shift();
  expect(x.report(2)).toMatchObject({
    missingResults: 1,
    finished: 0,
    completed: 0,
  });
});
it("aggregates asymmetric holds and counts hits only against explicit ranges", () => {
  const x = setup(plank, plank, { ...press, min: undefined, max: undefined });
  Object.assign(x.start(0).sets[0]!, { done: true, seconds: "20" });
  x.save(90);
  x.start(1).sets.forEach((s) =>
    Object.assign(s, { done: true, seconds: "35" }),
  );
  x.save(100);
  Object.assign(x.start(2).sets[0]!, done);
  x.save();
  const r = x.report();
  expect(r).toMatchObject({
    planned: 6,
    completed: 4,
    finished: 3,
    targeted: 3,
    inRange: 1,
    seconds: 190,
    missingTimes: 1,
  });
  expect(r.credits[0]).toMatchObject({ planned: 2, left: 2, right: 1 });
});
it("does not transfer user credits to substituted sets", () => {
  const x = setup(press);
  const d = x.start(0);
  Object.assign(d.sets[0]!, done);
  x.command({
    kind: "replace",
    occurrenceId: x.ids[0]!,
    entryId: d.entryId,
    exerciseId: "dumbbellBenchPress",
  });
  Object.assign(x.journal.draft[1]!.sets[0]!, done);
  x.save();
  expect(x.report()).toMatchObject({ completed: 2, replaced: 1, extras: 0 });
  expect(x.report().credits[1]).toMatchObject({
    kind: "indirect",
    planned: 2,
    left: 1,
    right: 1,
  });
});
