import { expect, it } from "vitest";
import { emptyJournal, finish, type Journal } from "../training/log";
import { applyProgram, type SlotInput } from "./domain/program";
import { sessionReport } from "./sessionReport";

const bench = {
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
function setup(slots: SlotInput[]) {
  let n = 0;
  const next = () => String(++n);
  const saved = applyProgram(
    emptyJournal(),
    { kind: "save", input: { name: "A", days: [{ slots }] } },
    next,
    1,
  )!;
  const occurrenceId = saved.programs!.occurrences[0]!.id;
  const journal = applyProgram(
    saved,
    { kind: "start", occurrenceId },
    next,
    2,
  )!;
  return { journal, next, occurrenceId };
}
function report(j: Journal) {
  expect(finish(j, 100)).toBe(true);
  return sessionReport(j.sessions[0]!, j.programs)!;
}
const done = { done: true, reps: "8", weight: "40" };
it("distinguishes completion from reaching a target and keeps extra work separate", () => {
  const { journal, next } = setup([bench, bench]);
  const first = journal.draft[0]!;
  Object.assign(first.sets[0]!, done);
  Object.assign(first.sets[1]!, done, { reps: "5" });
  first.sets.push(
    { setId: next(), ...done },
    { setId: next(), ...done, warmup: true },
  );
  journal.draft[1]!.sets.pop();
  const r = report(journal);
  expect([r.completed, r.planned]).toEqual([2, 4]);
  expect(r.rows.map((s) => s.done)).toEqual([2, 0]);
  expect(r.rows[0]).toMatchObject({ inRange: 1, values: [8, 5] });
  expect(r.extras).toEqual([
    { id: first.id, entryId: first.entryId, count: 1 },
  ]);
  expect(r.credits).toEqual([
    {
      muscle: "pectoralisMajor",
      kind: "direct",
      planned: 4,
      left: 2,
      right: 2,
    },
    {
      muscle: "tricepsBrachii",
      kind: "indirect",
      planned: 4,
      left: 2,
      right: 2,
    },
  ]);
});
it("keeps timed sides separate when one was not logged", () => {
  const { journal } = setup([plank]);
  Object.assign(journal.draft[0]!.sets[1]!, { done: true, seconds: "30" });
  const r = report(journal);
  expect(r.rows[0]).toMatchObject({
    left: 0,
    right: 1,
    inRange: 1,
    planned: 2,
  });
  expect(r.credits[0]).toMatchObject({ planned: 1, left: 0, right: 1 });
});
it("counts a substitution without transferring muscle marks", () => {
  const { journal, next, occurrenceId } = setup([bench]);
  const first = journal.draft[0]!;
  Object.assign(first.sets[0]!, done);
  const split = applyProgram(
    journal,
    {
      kind: "replace",
      entryId: first.entryId,
      occurrenceId,
      exerciseId: "dumbbellBenchPress",
    },
    next,
    4,
  )!;
  Object.assign(
    split.draft.find((e) => e.id === "dumbbellBenchPress")!.sets[0]!,
    done,
  );
  const r = report(split);
  expect(r.rows[0]).toMatchObject({
    done: 2,
    inRange: 2,
    replacements: [["dumbbellBenchPress", 1]],
  });
  expect(r.credits[0]).toMatchObject({ planned: 2, left: 1, right: 1 });
  expect(r.extras).toEqual([]);
});
it("uses the pinned revision and refuses a mismatched session link", () => {
  const { journal, next } = setup([bench]);
  Object.assign(journal.draft[0]!.sets[0]!, done);
  const updated = applyProgram(
    journal,
    {
      kind: "save",
      baseId: journal.programs!.versions[0]!.revisionId,
      input: { name: "B", days: [{ slots: [plank] }] },
    },
    next,
    5,
  )!;
  expect(report(updated).rows[0]?.slot.exerciseId).toBe(bench.exerciseId);
  const session = updated.sessions[0]!;
  expect(
    sessionReport({ ...session, id: "other" }, updated.programs),
  ).toBeUndefined();
  expect(
    sessionReport({ ...session, program: undefined }, updated.programs),
  ).toBeUndefined();
  expect(sessionReport(session)).toBeUndefined();
});
