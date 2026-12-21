import { expect, it } from "vitest";
import {
  emptyJournal,
  newEntry,
  type Journal,
  type Entry,
  parseSet,
  finish,
  validJournal,
} from "./log";
function addExercise(journal: Journal, id: Entry["id"]) {
  journal.draft.unshift(newEntry(id, () => crypto.randomUUID()));
}
it("keeps counterweight separate from external load, even for retired variants", () => {
  const journal = emptyJournal();
  addExercise(journal, "assistedNeutralPullUp");
  journal.draft[0]!.sets = [
    { setId: "s1", weight: "22,5", reps: "7", done: true },
  ];
  expect(finish(journal, 11)).toBe(true);
  const entry = journal.sessions[0]!.entries[0]!;
  expect(entry.sets).toEqual([{ setId: "s1", assistanceKg: 22.5, reps: 7 }]);
  expect(validJournal(journal)).toBe(true);
  entry.id = "retiredAssisted";
  expect(validJournal(journal)).toBe(true);
  entry.id = "latPulldown";
  expect(validJournal(journal)).toBe(false);
  entry.id = "assistedNeutralPullUp";
  entry.sets = [{ setId: "s1", weight: 22.5, reps: 7 }];
  expect(validJournal(journal)).toBe(false);
});
it("persists holds as seconds and rejects ambiguous measurements", () => {
  const journal = emptyJournal();
  addExercise(journal, "forearmPlank");
  const set = journal.draft[0]!.sets[0]!;
  expect(set).toEqual({ setId: set.setId, seconds: "", done: false });
  for (const seconds of ["", "0", "-5", "1.5", "1e2", "999999999999999999999"])
    expect(parseSet("forearmPlank", { seconds, done: true })).toBeNull();
  Object.assign(set, { seconds: "45", done: true });
  expect(validJournal(journal)).toBe(true);
  expect(finish(journal, 10)).toBe(true);
  const entry = journal.sessions[0]!.entries[0]!;
  expect(entry.sets).toEqual([{ setId: set.setId, seconds: 45 }]);
  expect(validJournal(JSON.parse(JSON.stringify(journal)))).toBe(true);
  entry.id = "archivedHold";
  expect(validJournal(journal)).toBe(true);
  entry.id = "barbellSquat";
  expect(validJournal(journal)).toBe(false);
  entry.id = "forearmPlank";
  entry.sets = [{ setId: "s1", weight: 0, reps: 45 }];
  expect(validJournal(journal)).toBe(false);
});
it("keeps draft edits and records checked sets only", () => {
  const journal = emptyJournal();
  addExercise(journal, "latPulldown");
  addExercise(journal, "barbellBenchPress");
  const entry = journal.draft[0]!;
  entry.sets[0] = { setId: "first", weight: "62,5", reps: "9", done: false };
  expect(journal.draft).toHaveLength(2);
  expect(finish(journal, 100)).toBe(false);
  entry.sets[0].done = true;
  entry.sets.push({ setId: "second", done: false, weight: "55", reps: "8" });
  expect(validJournal(JSON.parse(JSON.stringify(journal)))).toBe(true);
  expect(finish(journal, 105)).toBe(true);
  expect(journal.draft).toEqual([]);
  expect(journal.sessions).toEqual([
    {
      finishedAt: 105,
      entries: [
        {
          entryId: entry.entryId,
          id: "barbellBenchPress",
          basis: "totalBarbell/both/1",
          sets: [{ setId: "first", weight: 62.5, reps: 9 }],
        },
      ],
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
  expect(parseSet("barbellSquat", { weight, reps, done: false })).toBeNull();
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
    entries: [
      { entryId: "old", id, sets: [{ setId: "old-set", weight: 50, reps: 8 }] },
    ],
  });
  const journal = emptyJournal();
  journal.sessions = [session("retiredPress")];
  expect(validJournal(journal)).toBe(true);
  journal.sessions = [session(" ")];
  expect(validJournal(journal)).toBe(false);
});

it("keeps reps-only work and total added plates separate in the same workout", () => {
  const journal = emptyJournal();
  addExercise(journal, "inclineSledLegPress");
  addExercise(journal, "floorCrunch");
  const crunch = { setId: "crunch", weight: "", reps: "15", done: true };
  journal.draft[0]!.sets[0] = crunch;
  journal.draft[1]!.sets[0] = {
    setId: "sled",
    weight: "62,5",
    reps: "8",
    done: true,
  };
  expect(validJournal(journal)).toBe(true);
  expect(parseSet("inclineSledLegPress", crunch)).toBeNull();
  expect(parseSet("floorCrunch", { ...crunch, weight: "3" })).toBeNull();
  for (const reps of ["", "0", "-2", "1.5", "2e3"])
    expect(parseSet("floorCrunch", { ...crunch, reps })).toBeNull();
  expect(finish(journal, 100)).toBe(true);
  expect(journal.sessions[0]!.entries).toEqual([
    {
      entryId: expect.any(String),
      id: "floorCrunch",
      basis: "bodyweight/both/1",
      sets: [{ setId: "crunch", weight: 0, reps: 15 }],
    },
    {
      entryId: expect.any(String),
      id: "inclineSledLegPress",
      basis: "plates/both/1",
      sets: [{ setId: "sled", weight: 62.5, reps: 8 }],
    },
  ]);
  expect(validJournal(JSON.parse(JSON.stringify(journal)))).toBe(true);
});

it("records each working side separately and leaves old results unassigned", () => {
  const id = "singleArmDumbbellRow";
  const journal = emptyJournal();
  addExercise(journal, id);
  const { sets } = journal.draft[0]!;
  const set = { setId: "s1", weight: "15", reps: "9", done: true };
  expect(parseSet(id, set)).toBeNull();
  expect(parseSet("barbellSquat", { ...set, side: "left" })).toBeNull();
  expect(validJournal(journal)).toBe(true);
  sets[0] = set;
  expect(validJournal(journal)).toBe(false);
  sets[0] = { ...set, side: "left" };
  sets.push({ ...set, setId: "s2", reps: "8", side: "right" });
  expect(validJournal(structuredClone(journal))).toBe(true);
  expect(finish(journal, 101)).toBe(true);
  const results = journal.sessions[0]!.entries[0]!.sets;
  expect(results).toEqual([
    { setId: "s1", side: "left", weight: 15, reps: 9 },
    { setId: "s2", side: "right", weight: 15, reps: 8 },
  ]);
  results.push({ setId: "old", weight: 20, reps: 5 });
  expect(validJournal(structuredClone(journal))).toBe(true);
  expect(
    validJournal(
      JSON.parse(JSON.stringify(journal).replace('"left"', '"invalid"')),
    ),
  ).toBe(false);
});

it("retains a checked draft when one row is missing its side", () => {
  const journal = emptyJournal();
  addExercise(journal, "singleArmDumbbellRow");
  const set = { setId: "s1", weight: "12", reps: "8", done: true };
  journal.draft[0]!.sets = [{ ...set, setId: "s2", side: "right" }, set];
  expect(finish(journal, 130)).toBe(false);
  expect(journal.sessions).toHaveLength(0);
  expect(journal.draft[0]!.sets).toHaveLength(2);
});
it("records the support side for each timed side plank", () => {
  const journal = emptyJournal();
  const id = "forearmSidePlank";
  addExercise(journal, id);
  const sets = journal.draft[0]!.sets;
  expect(validJournal(journal)).toBe(true);
  sets[0] = { setId: "s1", seconds: "30", done: true };
  expect(validJournal(journal)).toBe(false);
  expect(finish(journal, 10)).toBe(false);
  sets[0].side = "right";
  sets.push({ setId: "s2", seconds: "25", side: "left", done: true });
  expect(parseSet("forearmPlank", sets[0])).toBeNull();
  expect(finish(journal, 11)).toBe(true);
  const entry = journal.sessions[0]!.entries[0]!;
  expect(entry.sets).toEqual([
    { setId: "s1", seconds: 30, side: "right" },
    { setId: "s2", seconds: 25, side: "left" },
  ]);
  expect(validJournal(journal)).toBe(true);
  entry.id = "forearmPlank";
  expect(validJournal(journal)).toBe(false);
  entry.id = "retiredSideHold";
  expect(validJournal(journal)).toBe(true);
  entry.id = id;
  delete entry.sets[0]!.side;
  expect(validJournal(journal)).toBe(false);
});

it("rejects missing, blank and reused IDs across draft and history", () => {
  const journal = emptyJournal();
  addExercise(journal, "barbellSquat");
  const entry = journal.draft[0]!;
  const set = entry.sets[0]!;
  const completed = {
    id: entry.id,
    entryId: "old-entry",
    sets: [{ setId: "old-set", weight: 45, reps: 5 }],
  };
  journal.sessions.push({
    id: "session",
    finishedAt: 100,
    entries: [completed],
  });
  expect(validJournal(journal)).toBe(true);
  for (const entryId of [undefined, " ", completed.entryId])
    expect(validJournal({ ...journal, draft: [{ ...entry, entryId }] })).toBe(
      false,
    );
  for (const setId of [undefined, " ", completed.sets[0]!.setId])
    expect(
      validJournal({
        ...journal,
        draft: [{ ...entry, sets: [{ ...set, setId }] }],
      }),
    ).toBe(false);
});
