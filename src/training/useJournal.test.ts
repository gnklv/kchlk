import { effectScope } from "vue";
import { expect, it, vi, afterEach } from "vitest";
import {
  DraftConflict,
  type JournalRepository,
  type JournalWrite,
} from "./journalRepository";
import { emptyJournal } from "./log";
import { useJournal } from "./useJournal";

const bench = "barbellBenchPress";
const scopes: ReturnType<typeof effectScope>[] = [];
afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop();
});

async function setup() {
  const scope = effectScope();
  scopes.push(scope);
  const commit = vi
    .fn<JournalRepository["commit"]>()
    .mockResolvedValue(undefined);
  const read = vi
    .fn<JournalRepository["read"]>()
    .mockResolvedValue({
      journal: emptyJournal(),
      revision: 12,
      legacyChanged: false,
    });
  let refresh = () => {};
  const state = scope.run(() =>
    useJournal(
      {
        commit,
        read,
        close: vi.fn(),
        subscribe: (fn) => {
          refresh = fn;
          return vi.fn();
        },
      },
      () => "session-id",
    ),
  )!;
  await vi.waitFor(() => expect(state.loading.value).toBe(false));
  return { state, commit, read, refresh: () => refresh() };
}

it("queues edits in order and publishes history only when the terminal transaction commits", async () => {
  const { state, commit } = await setup();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  commit.mockImplementation(async (write: JournalWrite) => {
    if (write.kind === "draft" && write.completed) await gate;
  });
  state.add(bench);
  state.update(bench, 0, { weight: "62,5", reps: "9" });
  state.update(bench, 0, { done: true });
  const completing = state.complete();
  expect(await state.complete()).toBe(false);
  await vi.waitFor(() => expect(commit).toHaveBeenCalledTimes(4));
  expect(commit.mock.calls.map((c) => c[1])).toEqual([12, 13, 14, 15]);
  expect(commit.mock.calls[0]![0]).toMatchObject({
    draft: [{ sets: [{ weight: "", done: false }] }],
  });
  expect(state.journal.value.sessions).toHaveLength(0);
  expect(state.journal.value.draft).toHaveLength(1);
  release();
  expect(await completing).toBe(true);
  expect(state.journal.value.sessions[0]).toMatchObject({
    id: "session-id",
    entries: [{ id: bench, sets: [{ weight: 62.5, reps: 9 }] }],
  });
});

it("keeps a checked draft on a failed finish", async () => {
  const { state, commit } = await setup();
  state.add(bench);
  state.update(bench, 0, { weight: "50", reps: "7", done: true });
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  commit.mockRejectedValueOnce(new Error("quota"));
  expect(await state.complete()).toBe(false);
  expect(state.problem.value).toBe("storage");
  expect(state.journal.value.sessions).toEqual([]);
  expect(state.journal.value.draft[0]?.sets[0]?.done).toBe(true);
});

it("retains uncommitted fields until retry and ignores incoming refreshes while unsaved", async () => {
  const { state, commit, refresh } = await setup();
  commit.mockRejectedValueOnce(new Error("quota"));
  state.add(bench);
  state.update(bench, 0, { weight: "62," });
  await vi.waitFor(() => expect(state.problem.value).toBe("storage"));
  refresh();
  expect(state.journal.value.draft[0]?.sets[0]?.weight).toBe("62,");
  await state.retry();
  expect(commit.mock.calls.map((c) => c[1])).toEqual([12, 12, 13]);
  expect(state.problem.value).toBeUndefined();
});

it("never overwrites a newer draft after a conflict", async () => {
  const { state, commit, read, refresh } = await setup();
  commit.mockRejectedValueOnce(new DraftConflict());
  state.add(bench);
  await vi.waitFor(() => expect(state.problem.value).toBe("conflict"));
  refresh();
  expect(read).toHaveBeenCalledTimes(1);
  expect(state.journal.value.draft[0]?.id).toBe(bench);
  state.reload();
  await vi.waitFor(() => expect(state.loading.value).toBe(false));
  expect(state.journal.value.draft).toEqual([]);
  expect(commit).toHaveBeenCalledTimes(1);
});
it("ignores a slow read started before a local edit", async () => {
  const { state, read, refresh, commit } = await setup();
  refresh();
  state.layout("list");
  state.favorite(bench);
  state.add(bench);
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  expect(read).toHaveBeenCalledTimes(2);
  expect(state.journal.value.layout).toBe("list");
  expect(state.journal.value.favorites).toEqual([bench]);
  expect(commit.mock.calls.map((c) => c[1])).toEqual([12, 12, 12]);
});
