import { expect, it, vi } from "vitest";
import { indexedJournal } from "./indexedJournal";

vi.mock("./database", () => ({
  stores: [],
  result: async (value: unknown) => structuredClone(value),
  transaction: async (
    db: IDBDatabase,
    _stores: unknown,
    _mode: unknown,
    work: (tx: IDBDatabase) => unknown,
  ) => work(db),
}));

function fixture() {
  const rows = vi.fn(() => [
    {
      id: "session",
      finishedAt: 100,
      entries: [
        {
          entryId: "entry",
          id: "barbellBenchPress",
          sets: [{ setId: "set", weight: 40, reps: 8 }],
        },
      ],
    },
  ]);
  const programs = vi.fn();
  const meta = { layout: "tiles", favorites: [] as string[] };
  const active = {
    revision: 1,
    draft: [] as unknown[],
    history: undefined as { at: number; since: number } | undefined,
  };
  const stores = {
    meta: { get: () => meta },
    drafts: { get: () => active },
    sessions: { index: () => ({ getAll: rows }) },
    programs: { get: programs },
  };
  const db = {
    objectStore: (name: keyof typeof stores) => stores[name],
  } as unknown as IDBDatabase;
  const repository = indexedJournal({
    open: async () => ({ db, workspace: "local", legacyChanged: false }),
    close: vi.fn(),
    onClose: vi.fn(),
  });
  return { read: repository.read, rows, programs, meta, active };
}

it("reuses history across focus, preferences and draft-only revisions", async () => {
  const { read, rows, programs, meta, active } = fixture();
  const { journal } = await read();
  expect((await read()).journal).toBe(journal);
  meta.favorites.push("barbellBenchPress");
  expect((await read()).journal.favorites).toEqual(meta.favorites);
  active.revision = 4;
  active.history = { at: 4, since: 1 };
  expect((await read()).journal.sessions).toBe(journal.sessions);
  expect(rows).toHaveBeenCalledTimes(1);
  expect(programs).toHaveBeenCalledTimes(1);
});

it("refreshes after a missed history change and ignores stale markers on undo", async () => {
  const { read, rows, programs, active } = fixture();
  await read();
  active.revision = 3;
  active.history = { at: 3, since: 2 };
  await read();
  active.revision = 4;
  await read();
  active.revision = 5;
  active.history = undefined;
  await read();
  expect(rows).toHaveBeenCalledTimes(4);
  expect(programs).toHaveBeenCalledTimes(4);
});

it("still rejects draft IDs that collide with cached sets", async () => {
  const { read, active, rows } = fixture();
  await read();
  active.revision = 2;
  active.history = { at: 2, since: 1 };
  active.draft = [
    {
      entryId: "new",
      id: "barbellBenchPress",
      sets: [{ setId: "set", weight: "", reps: "", done: false }],
    },
  ];
  await expect(read()).rejects.toThrow("Invalid stored journal");
  expect(rows).toHaveBeenCalledTimes(1);
});
