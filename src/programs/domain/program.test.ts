import { expect, it } from "vitest";
import {
  emptyJournal,
  finish,
  newEntry,
  validJournal,
  type Journal,
} from "../../training/log";
import {
  applyProgram,
  type ProgramCommand,
  type ProgramInput,
} from "./program";

const bench = {
  exerciseId: "barbellBenchPress",
  sets: 1,
  min: 6,
  max: 8,
  restSeconds: 120,
} as const;

function scenario(
  input: ProgramInput = {
    name: "Upper",
    days: [{ slots: [bench] }, { slots: [bench] }],
  },
) {
  let next = 0;
  const allocate = () => "id-" + ++next;
  function apply(journal: Journal, command: ProgramCommand) {
    const before = structuredClone(journal);
    const result = applyProgram(journal, command, allocate, 100);
    expect(journal).toEqual(before);
    return result;
  }
  function run(journal: Journal, command: ProgramCommand) {
    const result = apply(journal, command);
    if (!result) throw Error("Rejected " + command.kind);
    expect(validJournal(result)).toBe(true);
    return result;
  }
  const saved = run(emptyJournal(), { kind: "save", input });
  const version = saved.programs!.versions[0]!;
  const occurrenceId = saved.programs!.occurrences[0]!.id;
  const start = { kind: "start", occurrenceId } as const;
  return { saved, version, occurrenceId, start, run, apply, allocate };
}

it("pins active work to its initial revision and reschedules only future days", () => {
  const { saved, version, occurrenceId, start, run, apply } = scenario();
  const active = run(saved, start);
  const running = active.programs!.occurrences.find(
    (o) => o.id === occurrenceId,
  )!;
  expect(running.status).toBe("running");
  expect(running.sessionId).toBeTruthy();
  Object.assign(active.draft[0]!.sets[0]!, {
    weight: "55",
    reps: "8",
    done: true,
  });
  const edit: ProgramCommand = {
    kind: "save",
    baseId: version.revisionId,
    input: {
      name: "Updated",
      days: version.days.map((day) => ({
        dayId: day.dayId,
        slots: day.slots.map((slot) => ({ ...slot, sets: 3 })),
      })),
    },
  };
  const revised = run(active, edit);
  expect(revised.draft).toEqual(active.draft);
  const { versions, occurrences } = revised.programs!;
  expect(versions).toHaveLength(2);
  expect(versions[0]).toEqual(version);
  const latest = versions[1]!;
  expect(latest).toMatchObject({
    parentId: version.revisionId,
    version: 2,
    programId: version.programId,
  });
  expect(occurrences.filter((o) => o.status === "scheduled")).toMatchObject([
    { revisionId: latest.revisionId, dayId: version.days[1]!.dayId },
  ]);
  expect(
    occurrences.find((o) => o.id === saved.programs!.occurrences[1]!.id)
      ?.status,
  ).toBe("superseded");
  expect(apply(revised, edit)).toBeUndefined();
  expect(finish(revised, 101)).toBe(true);
  expect(revised.sessions[0]).toMatchObject({
    id: running.sessionId,
    program: {
      name: "Upper",
      version: 1,
      revisionId: version.revisionId,
      occurrenceId,
      partial: false,
    },
  });
  expect(
    revised.programs!.occurrences.find((o) => o.id === occurrenceId)?.status,
  ).toBe("completed");
  expect(finish(revised, 102)).toBe(false);
  expect(revised.sessions).toHaveLength(1);
  const future = run(revised, {
    kind: "start",
    occurrenceId: occurrences.find((o) => o.status === "scheduled")!.id,
  });
  expect(future.draft[0]!.sets).toHaveLength(3);
});

it("refuses to overwrite a manual or already active draft", () => {
  const { saved, apply, run, start, allocate } = scenario();
  const manual = { ...saved, draft: [newEntry("forearmPlank", allocate)] };
  expect(apply(manual, start)).toBeUndefined();
  const running = run(saved, start);
  expect(apply(running, start)).toBeUndefined();
  expect(
    apply(running, {
      kind: "start",
      occurrenceId: saved.programs!.occurrences[1]!.id,
    }),
  ).toBeUndefined();
});

it("skips without fabricated results and repeats explicitly with fresh identities", () => {
  const { saved, apply, run, start, occurrenceId, version } = scenario({
    name: "A",
    days: [{ slots: [bench] }],
  });
  const repeat = { kind: "repeat", revisionId: version.revisionId } as const;
  expect(apply(saved, repeat)).toBeUndefined();
  const skipped = run(saved, { kind: "skip", occurrenceId });
  expect(skipped.sessions).toHaveLength(0);
  expect(apply(skipped, start)).toBeUndefined();
  const again = run(skipped, repeat);
  const scheduled = again.programs!.occurrences.find(
    (o) => o.status === "scheduled",
  )!;
  expect(scheduled.id).not.toBe(occurrenceId);
  expect(scheduled.cycle).toBe(saved.programs!.occurrences[0]!.cycle + 1);
  const active = run(again, { kind: "start", occurrenceId: scheduled.id });
  expect(finish(active, 101)).toBe(false);
  const cancelled = run(active, { kind: "cancel", occurrenceId: scheduled.id });
  expect(cancelled.sessions).toEqual([]);
  expect(cancelled.draft).toEqual([]);
  expect(
    cancelled.programs!.occurrences.find((o) => o.id === scheduled.id)?.status,
  ).toBe("skipped");
});

it("expands unilateral work and preserves side, set and slot identity in partial outcomes", () => {
  const { saved, start, run, occurrenceId } = scenario({
    name: "Hold",
    days: [
      {
        slots: [
          {
            exerciseId: "forearmSidePlank",
            sets: 2,
            min: 15,
            max: 25,
            restSeconds: 60,
          },
        ],
      },
    ],
  });
  const active = run(saved, start);
  const entry = active.draft[0]!;
  expect(entry.sets.map((s) => s.side).sort()).toEqual([
    "left",
    "left",
    "right",
    "right",
  ]);
  const [done, incomplete, blank, removed] = entry.sets;
  Object.assign(done!, { seconds: "23", done: true });
  Object.assign(incomplete!, { seconds: "1" });
  entry.sets.pop();
  expect(finish(active, 102)).toBe(true);
  expect(active.sessions[0]!.program?.partial).toBe(true);
  expect(active.sessions[0]!.entries[0]!.sets).toEqual([
    { setId: done!.setId, seconds: 23, side: done!.side },
  ]);
  const result = active.programs!.occurrences.find(
    (o) => o.id === occurrenceId,
  )!;
  expect(result.status).toBe("partial");
  const outcomes = Object.fromEntries(
    result.attempts!.map((a) => [a.setId, a.outcome]),
  );
  expect(outcomes).toEqual({
    [done!.setId]: "completed",
    [incomplete!.setId]: "incomplete",
    [blank!.setId]: "unrecorded",
    [removed!.setId]: "skipped",
  });
  expect(validJournal(active)).toBe(true);
});

it("replaces only outstanding attempts without inheriting a different load", () => {
  const { saved, start, run, occurrenceId } = scenario({
    name: "Upper",
    days: [{ slots: [{ ...bench, sets: 2 }] }],
  });
  const active = run(saved, start);
  const entry = active.draft[0]!;
  Object.assign(entry.sets[0]!, { done: true, weight: "60", reps: "7" });
  entry.sets[1]!.weight = "60";
  const next = run(active, {
    kind: "replace",
    entryId: entry.entryId,
    occurrenceId,
    exerciseId: "dumbbellBenchPress",
  });
  expect(next.draft[0]!.sets).toEqual([entry.sets[0]]);
  const fresh = next.draft[1]!.sets[0]!;
  expect(fresh.setId).not.toBe(entry.sets[1]!.setId);
  expect(fresh.weight).toBe("");
  Object.assign(fresh, { done: true, weight: "20", reps: "7" });
  expect(finish(next, 10)).toBeTruthy();
  expect(next.programs!.occurrences[0]!.status).toBe("completed");
  expect(validJournal(next)).toBe(true);
});

it("snapshots manual muscle credits independently across program revisions", () => {
  const { saved, version, run } = scenario({
    name: "A",
    days: [{ slots: [{ ...bench, credits: { tricepsBrachii: "indirect" } }] }],
  });
  const credits = { tricepsBrachii: "direct" } as const;
  const updated = run(saved, {
    kind: "save",
    baseId: version.revisionId,
    input: { name: "B", days: [{ slots: [{ ...bench, credits }] }] },
  });
  const [before, after] = updated.programs!.versions.map(
    (v) => v.days[0]!.slots[0]!.credits,
  );
  expect(before).toEqual({ tricepsBrachii: "indirect" });
  expect(after).toEqual(credits);
  expect(after).not.toBe(credits);
  expect(updated.programs!.versions[1]!.preview).toBeUndefined();
});

it("records a local cycle boundary for repeat and advance, preserving it across edits", () => {
  const input = {
    name: "Upper",
    days: [{ slots: [bench] }],
    blockWeeks: 4 as const,
  };
  const { saved, version, occurrenceId, run, allocate } = scenario(input);
  const skipped = run(saved, { kind: "skip", occurrenceId });
  const at = new Date(2026, 0, 10, 0, 5).getTime();
  const repeat = applyProgram(
    skipped,
    { kind: "repeat", revisionId: version.revisionId },
    allocate,
    at,
  )!;
  expect(repeat.programs!.currentCycleCreatedOn).toBe("2026-01-10");
  const edit = applyProgram(
    repeat,
    {
      kind: "save",
      baseId: version.revisionId,
      input: { name: "Edited", days: version.days },
    },
    allocate,
    new Date(2026, 0, 12).getTime(),
  )!;
  expect(edit.programs!.currentCycleCreatedOn).toBe("2026-01-10");
  const advance = applyProgram(
    skipped,
    {
      kind: "advance",
      baseId: version.revisionId,
      cycle: 1,
      input: { name: "Next", days: version.days },
    },
    allocate,
    at,
  )!;
  expect(advance.programs!.currentCycleCreatedOn).toBe("2026-01-10");
  expect(advance.programs!.occurrences.at(-1)?.plannedDate).toBeUndefined();
});
