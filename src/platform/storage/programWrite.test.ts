import { it, expect } from "vitest";
import { emptyJournal, finish, type Journal } from "../../training/log";
import { applyProgram } from "../../programs/domain/program";
import { DraftConflict } from "../../training/journalRepository";
import { checkProgramWrite, sameCompletion } from "./programWrite";

function transition(journal: Journal) {
  return {
    kind: "draft" as const,
    draft: journal.draft,
    programs: journal.programs,
    completed: journal.sessions[0],
  };
}
function scenario() {
  let id = 0;
  const allocate = () => String(++id);
  const saved = applyProgram(
    emptyJournal(),
    {
      kind: "save",
      input: {
        name: "Core",
        days: [
          { slots: [{ exerciseId: "forearmPlank", sets: 1, restSeconds: 60 }] },
        ],
      },
    },
    allocate,
    100,
  )!;
  const occurrenceId = saved.programs!.occurrences[0]!.id;
  const running = applyProgram(
    saved,
    { kind: "start", occurrenceId },
    allocate,
    101,
  )!;
  return { saved, running };
}

it("prevents a stale program start from overwriting another draft or changing a saved version", () => {
  const { saved, running } = scenario();
  checkProgramWrite(undefined, [], transition(saved));
  checkProgramWrite(saved.programs, [], transition(running));
  expect(() =>
    checkProgramWrite(saved.programs, running.draft, transition(running)),
  ).toThrow(DraftConflict);
  running.programs!.versions[0]!.name = "Changed";
  expect(() =>
    checkProgramWrite(saved.programs, [], transition(running)),
  ).toThrow(DraftConflict);
});

it("binds the completed workout to the reserved session and accepts only identical retries", () => {
  const { running } = scenario();
  Object.assign(running.draft[0]!.sets[0]!, { seconds: "25", done: true });
  const done = structuredClone(running);
  expect(finish(done, 102)).toBe(true);
  const write = transition(done);
  checkProgramWrite(running.programs, running.draft, write);
  const stored = { ...structuredClone(write.completed!), workspace: "gym" };
  expect(sameCompletion(done.programs, write, stored)).toBe(true);
  const changed = {
    ...write,
    completed: { ...write.completed!, finishedAt: 110 },
  };
  expect(sameCompletion(done.programs, changed, stored)).toBe(false);
  expect(() =>
    checkProgramWrite(running.programs, running.draft, {
      ...write,
      programs: undefined,
    }),
  ).toThrow(DraftConflict);
  expect(() =>
    checkProgramWrite(running.programs, running.draft, {
      ...write,
      completed: { ...write.completed!, id: "different" },
    }),
  ).toThrow(DraftConflict);
});

it("allows scheduling separately but locks the planned date on start", () => {
  const { saved, running } = scenario();
  const dated = structuredClone(saved);
  dated.programs!.occurrences[0]!.plannedDate = {
    date: "2026-11-03",
    zone: "UTC",
  };
  checkProgramWrite(saved.programs, [], transition(dated));
  expect(() =>
    checkProgramWrite(dated.programs, [], transition(running)),
  ).toThrow(DraftConflict);
});

it("verifies the readiness snapshot against the persisted planned workout", () => {
  const { running } = scenario();
  running.readiness = 3;
  Object.assign(running.draft[0]!.sets[0]!, { seconds: "25", done: true });
  const next = structuredClone(running);
  expect(finish(next, 102)).toBe(true);
  const write = transition(next);
  checkProgramWrite(running.programs, running.draft, write, running.live, 3);
  expect(() =>
    checkProgramWrite(running.programs, running.draft, write, running.live, 2),
  ).toThrow(DraftConflict);
});
