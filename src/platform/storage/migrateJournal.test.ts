import { rowMigration } from "./migrateIdentities";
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
  const journal = legacyJournal(JSON.stringify(old));
  expect(journal).toMatchObject(old);
  const entries = [
    ...journal.draft,
    ...journal.sessions.flatMap((s) => s.entries),
  ];
  expect(new Set(entries.map((e) => e.entryId)).size).toBe(3);
  const sets = entries.flatMap((e) => e.sets.map((s) => s.setId));
  expect(new Set(sets).size).toBe(4);
  expect(new Set(journal.sessions.map((s) => s.id)).size).toBe(2);
  expect(legacyJournal(JSON.stringify(journal))).toEqual(journal);
});

it("upgrades stored rows without changing revisions, metadata or existing IDs", () => {
  let next = 0;
  const migrate = rowMigration(() => String(++next));
  const draft = {
    revision: 8,
    draft: [
      {
        id: "forearmSidePlank",
        entryId: "hold",
        sets: [
          { seconds: "25", side: "left", done: true },
          { seconds: "", done: false, setId: "right" },
        ],
      },
    ],
  };
  expect(migrate("drafts", "gym", structuredClone(draft))).toEqual({
    revision: 8,
    draft: [
      {
        id: "forearmSidePlank",
        entryId: "hold",
        sets: [
          { seconds: "25", side: "left", done: true, setId: "1" },
          { seconds: "", done: false, setId: "right" },
        ],
      },
    ],
  });
  const session = {
    id: "existing",
    workspace: "gym",
    finishedAt: 100,
    entries: [{ id: "retired", sets: [{ assistanceKg: 7, reps: 4 }] }],
  };
  const updated = migrate("sessions", 45, session);
  expect(updated).toEqual({
    id: "existing",
    workspace: "gym",
    finishedAt: 100,
    entries: [
      {
        id: "retired",
        entryId: "2",
        sets: [{ assistanceKg: 7, reps: 4, setId: "3" }],
      },
    ],
  });
  const replay = rowMigration(() => {
    throw new Error("Unexpected allocation");
  });
  expect(replay("sessions", 45, structuredClone(updated))).toEqual(updated);
});
it.each([
  ["entry", "new-set"],
  ["new-entry", "set"],
])(
  "rejects duplicate identities across stores in the same workspace (%s, %s)",
  (entryId, setId) => {
    const migrate = rowMigration(() => {
      throw new Error("Unexpected allocation");
    });
    migrate("drafts", "gym", {
      revision: 3,
      draft: [
        {
          id: "forearmPlank",
          entryId: "entry",
          sets: [{ seconds: "", done: false, setId: "set" }],
        },
      ],
    });
    const session = {
      id: "old",
      finishedAt: 100,
      entries: [
        { id: "forearmPlank", entryId, sets: [{ seconds: 12, setId }] },
      ],
    };
    expect(() =>
      migrate("sessions", 1, { ...session, workspace: "other" }),
    ).not.toThrow();
    expect(() =>
      migrate("sessions", 2, { ...session, workspace: "gym" }),
    ).toThrow("Duplicate journal identity");
  },
);
it("rejects malformed storage records before writing them", () => {
  const migrate = rowMigration(() => "new");
  expect(() => migrate("drafts", "w", { revision: 2, draft: [{}] })).toThrow();
  expect(() => migrate("drafts", "w", { revision: "2", draft: [] })).toThrow();
  expect(() =>
    migrate("sessions", 1, { workspace: "w", id: "session", entries: [] }),
  ).toThrow();
});
