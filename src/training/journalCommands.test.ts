import { finishReview } from "./finishReview";
import { sessionReport } from "../programs/sessionReport";
import { expect, it } from "vitest";
import { emptyJournal, validJournal } from "./log";
import { prepareJournalCommand } from "./journalCommands";

function setup() {
  let n = 0;
  const id = () => String(++n);
  const saved = prepareJournalCommand(
    emptyJournal(),
    {
      kind: "save",
      input: {
        name: "Test",
        days: [
          {
            slots: [
              { exerciseId: "barbellBenchPress", sets: 2, restSeconds: 90 },
            ],
          },
        ],
      },
    },
    id,
    1,
  )!;
  const occurrenceId = saved.next.programs!.occurrences[0]!.id;
  const run = prepareJournalCommand(
    saved.next,
    { kind: "start", occurrenceId },
    id,
    1000,
  )!;
  const journal = run.next;
  const entry = journal.draft[0]!;
  Object.assign(entry.sets[0]!, { weight: "40", reps: "8", done: true });
  return { journal, occurrenceId, id, entry };
}
it("prepares a pinned partial result and cleared draft without changing the running snapshot", () => {
  const { journal, id } = setup();
  const before = structuredClone(journal);
  const { next, write } = prepareJournalCommand(
    journal,
    { kind: "complete" },
    id,
    16000,
  )!;
  expect(journal).toEqual(before);
  expect(validJournal(next)).toBe(true);
  expect(write.completed).toBe(next.sessions[0]);
  expect(write.completed).toMatchObject({
    durationSeconds: 15,
    program: { partial: true },
  });
  expect(write.programs).toBe(next.programs);
  expect(write.programs!.occurrences[0]?.status).toBe("partial");
  expect(write.draft).toEqual([]);
  expect(write.live).toBeUndefined();
});
it("focuses the replacement while keeping completed work and the original clock", () => {
  const { journal, id, occurrenceId, entry } = setup();
  const before = structuredClone(journal);
  const { next, write } = prepareJournalCommand(
    journal,
    {
      kind: "replace",
      entryId: entry.entryId,
      occurrenceId,
      exerciseId: "dumbbellBenchPress",
    },
    id,
    8000,
  )!;
  expect(journal).toEqual(before);
  expect(validJournal(next)).toBe(true);
  expect(write.draft[0]!.sets).toEqual([entry.sets[0]]);
  expect(write.live).toMatchObject({
    entryId: next.draft[1]!.entryId,
    startedAt: 1000,
  });
  expect(write.programs).toBe(next.programs);
});
it("refuses invalid completion and stale commands without mutating the draft", () => {
  const { journal, id } = setup();
  journal.draft[0]!.sets[0]!.weight = "";
  const before = structuredClone(journal);
  expect(
    prepareJournalCommand(journal, { kind: "complete" }, id, 2000),
  ).toBeUndefined();
  expect(
    prepareJournalCommand(
      journal,
      { kind: "cancel", occurrenceId: "stale" },
      id,
      2000,
    ),
  ).toBeUndefined();
  expect(journal).toEqual(before);
});

it("previews the pinned plan without changing timers, including removed sets and extra work", () => {
  const { journal, entry, id } = setup();
  entry.sets.pop();
  entry.sets.push(
    { ...entry.sets[0]!, setId: id(), warmup: true },
    { ...entry.sets[0]!, setId: id() },
  );
  const before = structuredClone(journal);
  const review = finishReview(journal);
  expect(journal).toEqual(before);
  expect(review).toEqual({
    work: 2,
    warmups: 1,
    unchecked: 0,
    requiresConfirmation: true,
    plan: { day: 1, completed: 1, planned: 2, partial: true },
  });
  const { next } = prepareJournalCommand(
    journal,
    { kind: "complete" },
    id,
    16000,
  )!;
  expect(sessionReport(next.sessions[0]!, next.programs)).toMatchObject({
    completed: 1,
    planned: 2,
  });
});
it("counts unchecked data separately from unfilled plan rows and skips confirmation for a complete day", () => {
  const { journal, entry, id } = setup();
  expect(finishReview(journal)).toMatchObject({
    unchecked: 0,
    requiresConfirmation: true,
  });
  Object.assign(entry.sets[1]!, { reps: "8", weight: "40" });
  expect(finishReview(journal).unchecked).toBe(1);
  entry.sets[1]!.done = true;
  expect(finishReview(journal)).toMatchObject({
    unchecked: 0,
    requiresConfirmation: false,
    plan: { completed: 2, partial: false },
  });
  journal.draft.push({
    entryId: id(),
    id: "forearmPlank",
    sets: [{ setId: id(), done: false, seconds: "20" }],
  });
  expect(finishReview(journal)).toMatchObject({
    unchecked: 1,
    requiresConfirmation: true,
    plan: { partial: false },
  });
});
it("warns about unchecked data in a free workout without counting blank rows", () => {
  const { entry, id } = setup();
  const journal = { ...emptyJournal(), draft: [entry] };
  expect(finishReview(journal)).toMatchObject({
    plan: undefined,
    requiresConfirmation: false,
  });
  entry.sets.push({ setId: id(), done: false, weight: "0", reps: "" });
  expect(finishReview(journal)).toMatchObject({
    unchecked: 1,
    requiresConfirmation: true,
  });
});
