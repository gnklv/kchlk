import { expect, it } from "vitest";
import { emptyJournal, finish, validJournal } from "./log";
import {
  repeatable,
  repeatDraft,
  previousResults,
  programSlots,
} from "./repeatSession";

function fixture() {
  let sequence = 0;
  const allocate = () => "new-" + ++sequence;
  const journal = emptyJournal();
  journal.sessions.push(
    {
      finishedAt: 20,
      entries: [
        {
          id: "latPulldown",
          entryId: "recent",
          station: "A",
          sets: [{ setId: "top", weight: 60, reps: 8 }],
        },
      ],
    },
    {
      finishedAt: 10,
      entries: [
        {
          id: "latPulldown",
          entryId: "a",
          station: "A",
          sets: [
            { setId: "warm", weight: 20, reps: 12, warmup: true },
            { setId: "work", weight: 40, reps: 8, pain: true, rir: 2 },
          ],
        },
        {
          id: "forearmSidePlank",
          entryId: "b",
          sets: [
            { setId: "l", side: "left", seconds: 30 },
            { setId: "r", side: "right", seconds: 40 },
          ],
        },
        {
          id: "assistedNeutralPullUp",
          entryId: "c",
          sets: [{ setId: "help", assistanceKg: 15, reps: 6 }],
        },
        {
          id: "latPulldown",
          entryId: "d",
          sets: [{ setId: "last", weight: 25, reps: 10 }],
        },
      ],
    },
  );
  return { journal, allocate, entries: journal.sessions[1]!.entries };
}

it("copies the selected entry order with fresh identities and blank inputs", () => {
  const { journal, allocate } = fixture();
  journal.draft = repeatDraft(journal, ["d", "a", "c", "b"], allocate)!;
  expect(journal.draft.map((e) => e.id)).toEqual([
    "latPulldown",
    "latPulldown",
    "assistedNeutralPullUp",
    "forearmSidePlank",
  ]);
  const [, pull, assist, plank] = journal.draft;
  expect(pull!.station).toBe("A");
  expect(pull!.sets[0]).toMatchObject({ warmup: true, previousSetId: "warm" });
  expect(pull!.sets[1]).toEqual({
    setId: "new-5",
    previousSetId: "work",
    weight: "",
    reps: "",
    done: false,
  });
  expect(assist!.sets[0]).toMatchObject({ weight: "", reps: "", done: false });
  expect(plank!.sets[1]).toMatchObject({
    seconds: "",
    side: "right",
    done: false,
  });
  expect(validJournal(JSON.parse(JSON.stringify(journal)))).toBe(true);
  expect(repeatDraft(journal, ["b"], allocate)).toBeUndefined();
});

it("keeps the chosen result after removing a set and hides mismatched hints", () => {
  const { journal, allocate } = fixture();
  journal.draft = repeatDraft(journal, ["a", "b"], allocate)!;
  const [pull, plank] = journal.draft;
  pull!.sets.shift();
  const set = pull!.sets[0]!;
  expect(previousResults(journal).get(set.setId)).toMatchObject({
    at: 10,
    result: { weight: 40 },
  });
  set.warmup = true;
  expect(previousResults(journal).has(set.setId)).toBe(false);
  delete set.warmup;
  pull!.station = "B";
  plank!.sets[0]!.side = "right";
  expect(previousResults(journal).size).toBe(1);
});

it("saves only newly checked results and keeps the original history intact", () => {
  const { journal, allocate } = fixture();
  const before = structuredClone(journal.sessions);
  journal.draft = repeatDraft(journal, ["a", "c"], allocate)!;
  const set = journal.draft[0]!.sets[1]!;
  Object.assign(set, { done: true, weight: "45", reps: "7" });
  expect(finish(journal, 30)).toBe(true);
  expect(journal.sessions.slice(1)).toEqual(before);
  expect(journal.sessions[0]!.entries).toHaveLength(1);
  expect(journal.sessions[0]!.entries[0]!.sets).toEqual([
    { setId: set.setId, weight: 45, reps: 7 },
  ]);
});

it("rejects stale, duplicate, mixed and incompatible selections atomically", () => {
  const { journal, allocate, entries } = fixture();
  entries[1]!.id = "archived";
  entries[2]!.basis = "old";
  entries[3]!.sets = [];
  for (const ids of [
    [],
    ["missing"],
    ["a", "a"],
    ["a", "recent"],
    ["a", "b"],
    ["c"],
    ["d"],
  ])
    expect(repeatDraft(journal, ids, allocate)).toBeUndefined();
  expect(journal.draft).toEqual([]);
});

it("imports working sets per side only when a program can represent them", () => {
  const { entries } = fixture();
  const selected = entries.filter(repeatable);
  expect(programSlots(selected)?.map((s) => s.sets)).toEqual([1, 1, 1, 1]);
  selected[1]!.sets.pop();
  expect(programSlots(selected)).toBeUndefined();
  expect(programSlots([])).toBeUndefined();
});
