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
