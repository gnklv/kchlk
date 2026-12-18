import { it, expect } from "vitest";
import { InvalidLegacy } from "../../training/journalRepository";
import { emptyJournal } from "../../training/log";
import { legacyJournal } from "./migrateJournal";

it("only initializes an empty journal for a missing key", () => {
  expect(legacyJournal(null)).toEqual(emptyJournal());
  for (const data of [
    "",
    "null",
    "{}",
    "{",
    JSON.stringify({ ...emptyJournal(), draft: [{}] }),
  ])
    expect(() => legacyJournal(data)).toThrow(InvalidLegacy);
});
it("keeps unparsed inputs, completed flags, tied timestamps and original order", () => {
  const id = "barbellBenchPress";
  const old = {
    layout: "list",
    favorites: [id],
    draft: [
      {
        id,
        sets: [
          { weight: "62,5", reps: "9", done: true },
          { weight: "62,", reps: "", done: false },
        ],
      },
    ],
    sessions: [9, 7].map((reps) => ({
      finishedAt: 100,
      entries: [{ id, sets: [{ weight: 50, reps }] }],
    })),
  };
  expect(legacyJournal(JSON.stringify(old))).toEqual(old);
});
