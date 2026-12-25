import { emptyProfile } from "../profile/profile";
import type { Week } from "../programs/domain/model";
import { effectScope } from "vue";
import { expect, it, vi, afterEach } from "vitest";
import {
  DraftConflict,
  type JournalRepository,
  type JournalWrite,
} from "./journalRepository";
import { emptyJournal, validJournal } from "./log";
import { type PauseCheckpoint, recoverPause } from "./pauseCheckpoint";
import { nextEntry } from "./live";
import { calculateWarmup } from "./warmup";
import { useJournal } from "./useJournal";

const bench = "barbellBenchPress";
const scopes: ReturnType<typeof effectScope>[] = [];
afterEach(() => {
  for (const scope of scopes.splice(0)) scope.stop();
});

async function setup(
  gym?: () => { id: string; name: string },
  pending?: () => boolean,
  pause?: PauseCheckpoint,
  initial = emptyJournal(),
) {
  let sequence = 0;
  const scope = effectScope();
  scopes.push(scope);
  const commit = vi
    .fn<JournalRepository["commit"]>()
    .mockResolvedValue(undefined);
  const read = vi.fn<JournalRepository["read"]>().mockResolvedValue({
    journal: initial,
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
      () => "id-" + ++sequence,
      gym,
      pending,
      pause,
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
  const entryId = state.add(bench)!;
  const { setId } = state.journal.value.draft[0]!.sets[0]!;
  state.update(entryId, setId, { weight: "62,5", reps: "9" });
  state.update(entryId, setId, { done: true });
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
    id: "id-3",
    entries: [{ id: bench, sets: [{ weight: 62.5, reps: 9 }] }],
  });
});

it("keeps a checked draft on a failed finish", async () => {
  const { state, commit } = await setup();
  const entryId = state.add(bench)!;
  const { setId } = state.journal.value.draft[0]!.sets[0]!;
  state.update(entryId, setId, { weight: "50", reps: "7", done: true });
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
  const entryId = state.add(bench)!;
  const { setId } = state.journal.value.draft[0]!.sets[0]!;
  state.update(entryId, setId, { weight: "62," });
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
it("freezes the local copy and rejects stale commands until the winning draft is read", async () => {
  const { state, commit, read, refresh } = await setup();
  const entry = state.add(bench)!;
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  const winner = structuredClone(state.journal.value);
  const set = winner.draft[0]!.sets[0]!;
  set.weight = "35";
  commit.mockRejectedValueOnce(new DraftConflict());
  state.update(entry, set.setId, { weight: "40" });
  state.update(entry, set.setId, { reps: "8" });
  await vi.waitFor(() => expect(state.problem.value).toBe("conflict"));
  const local = structuredClone(state.journal.value);
  expect(local.draft[0]!.sets[0]).toMatchObject({ weight: "40", reps: "8" });
  state.update(entry, set.setId, { weight: "42", done: true });
  state.append(entry);
  state.remove(entry, set.setId);
  state.repeat(bench);
  state.control({ kind: "pause" });
  state.setNote("stale");
  state.setReadiness(4);
  state.favorite(bench);
  state.layout("list");
  expect(await state.complete()).toBe(false);
  await state.retry();
  refresh();
  expect(state.journal.value).toEqual(local);
  expect(commit).toHaveBeenCalledTimes(2);
  expect(read).toHaveBeenCalledTimes(1);

  read.mockRejectedValueOnce(new Error("read failed"));
  await state.reload();
  expect(state.problem.value).toBe("conflict");
  expect(state.journal.value).toEqual(local);
  expect(state.loading.value).toBe(false);
  read.mockResolvedValueOnce({
    journal: winner,
    revision: 18,
    legacyChanged: false,
  });
  const reload = state.reload();
  state.continueInMemory();
  state.append(entry);
  await reload;
  expect(state.temporary.value).toBe(false);
  expect(state.problem.value).toBeUndefined();
  expect(state.journal.value).toEqual(winner);
  state.update(entry, set.setId, { reps: "9" });
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  expect(commit.mock.calls.map(([, rev]) => rev)).toEqual([12, 13, 18]);
});

it("keeps a transient storage error retryable while new input is queued", async () => {
  const { state, commit } = await setup();
  commit.mockRejectedValueOnce(new Error("quota"));
  const entry = state.add(bench)!;
  await vi.waitFor(() => expect(state.problem.value).toBe("storage"));
  state.update(entry, state.journal.value.draft[0]!.sets[0]!.setId, {
    weight: "45",
  });
  await state.retry();
  expect(commit.mock.calls.map(([, rev]) => rev)).toEqual([12, 12, 13]);
  expect(state.journal.value.draft[0]!.sets[0]!.weight).toBe("45");
});

it("coalesces notifications during a read and picks up the final revision", async () => {
  const { read, refresh, state } = await setup();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  read.mockImplementationOnce(async () => {
    await gate;
    return { journal: emptyJournal(), revision: 12, legacyChanged: false };
  });
  read.mockResolvedValueOnce({
    journal: { ...emptyJournal(), layout: "list" },
    revision: 13,
    legacyChanged: false,
  });
  refresh();
  refresh();
  refresh();
  refresh();
  expect(read).toHaveBeenCalledTimes(2);
  release();
  await vi.waitFor(() => expect(state.journal.value.layout).toBe("list"));
  expect(read).toHaveBeenCalledTimes(3);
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

it("keeps repeats independent through deletion, stale events, reload and finish", async () => {
  const { state, commit, read, refresh } = await setup();
  const original = state.add(bench)!;
  const first = state.journal.value.draft[0]!.sets[0]!.setId;
  state.update(original, first, { weight: "50", reps: "10", done: true });
  const repeated = state.repeat(bench)!;
  expect(state.add(bench)).toBe(repeated);
  expect(state.journal.value.draft).toHaveLength(2);
  expect(original).not.toBe(repeated);
  const removed = state.journal.value.draft[0]!.sets[0]!.setId;
  state.append(repeated);
  const kept = state.journal.value.draft[0]!.sets[1]!.setId;
  expect(new Set([removed, kept, first]).size).toBe(3);
  state.remove(repeated, removed);
  state.update(repeated, kept, { weight: "62,", reps: "8" });
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  const last = commit.mock.calls.at(-1)![0];
  if (last.kind !== "draft") throw Error("Expected a draft");
  read.mockResolvedValueOnce({
    journal: { ...emptyJournal(), draft: structuredClone(last.draft) },
    revision: 18,
    legacyChanged: false,
  });
  await refresh();
  const before = state.journal.value;
  state.update(repeated, removed, { weight: "999" });
  state.remove(original, kept);
  state.append("stale");
  expect(state.journal.value).toBe(before);
  expect(commit).toHaveBeenCalledTimes(6);
  expect(before.draft[0]!.sets[0]!.weight).toBe("62,");
  state.update(repeated, kept, { weight: "62,5", done: true });
  expect(await state.complete()).toBe(true);
  expect(state.journal.value.sessions[0]!.entries).toEqual([
    {
      id: bench,
      entryId: repeated,
      basis: "totalBarbell/both/1",
      sets: [{ setId: kept, weight: 62.5, reps: 8 }],
    },
    {
      id: bench,
      entryId: original,
      basis: "totalBarbell/both/1",
      sets: [{ setId: first, weight: 50, reps: 10 }],
    },
  ]);
});
it("removes only the targeted card when its last set goes away", async () => {
  const { state } = await setup();
  const first = state.add(bench)!;
  const other = state.repeat(bench)!;
  const removed = state.journal.value.draft[0]!.sets[0]!.setId;
  state.remove(other, removed);
  expect(state.journal.value.draft.map((e) => e.entryId)).toEqual([first]);
});

it("retains the running day and checked draft on a failed program finish", async () => {
  const { state, commit } = await setup();
  expect(
    await state.program({
      kind: "save",
      input: {
        name: "Upper",
        days: [{ slots: [{ exerciseId: bench, sets: 1, restSeconds: 60 }] }],
      },
    }),
  ).toBe(true);
  const occurrenceId = state.journal.value.programs!.occurrences[0]!.id;
  expect(await state.program({ kind: "start", occurrenceId })).toBe(true);
  const entry = state.journal.value.draft[0]!;
  const setId = entry.sets[0]!.setId;
  state.update(entry.entryId, setId, { weight: "50", reps: "8" });
  state.update(entry.entryId, setId, { done: true });
  await vi.waitFor(() => expect(commit).toHaveBeenCalledTimes(4));
  commit.mockRejectedValueOnce(new Error("quota"));
  expect(await state.complete()).toBe(false);
  const journal = state.journal.value;
  expect(journal.sessions).toHaveLength(0);
  expect(journal.programs!.occurrences[0]!.status).toBe("running");
  expect(journal.draft[0]!.sets[0]!.done).toBe(true);
});

it("refuses unverified program proposals before writing", async () => {
  const { state, commit } = await setup();
  const week: Week = {
    templateId: "untrusted",
    templateVersion: 1,
    ruleVersion: "1",
    days: [
      {
        dayId: "A",
        volume: {},
        estimatedSeconds: 60,
        slots: [
          {
            slotId: "press",
            objective: "flatPress",
            exerciseId: bench,
            revision: 1,
            load: "totalBarbell",
            sets: [
              {
                role: "work",
                restAfterSeconds: 0,
                target: { unit: "reps", min: 6, max: 8 },
              },
            ],
            reason: "required-lift",
            requirements: [],
          },
        ],
      },
    ],
    unmeasuredSlots: [],
    volume: {},
  };
  expect(await state.program({ kind: "accept", name: "Preview", week })).toBe(
    false,
  );
  expect(
    await state.acceptPreview("Preview", week, {
      preferences: emptyProfile().training,
      inventory: {},
    }),
  ).toBe(false);
  expect(commit).not.toHaveBeenCalled();
});

it.each([0, 45])(
  "uses %i seconds from the scheduled slot and clears live state on finish",
  async (restSeconds) => {
    const { state } = await setup();
    await state.program({
      kind: "save",
      input: {
        name: "Upper",
        days: [{ slots: [{ exerciseId: bench, sets: 2, restSeconds }] }],
      },
    });
    const occurrenceId = state.journal.value.programs!.occurrences[0]!.id;
    await state.program({ kind: "start", occurrenceId });
    const { entryId, sets } = state.journal.value.draft[0]!;
    const started = state.journal.value.live!.startedAt;
    const now = vi.spyOn(Date, "now").mockReturnValue(started + 10000);
    try {
      state.update(entryId, sets[0]!.setId, {
        weight: "60",
        reps: "8",
        done: true,
      });
      expect(state.journal.value.live?.rest?.endsAt).toBe(
        restSeconds ? started + 10000 + restSeconds * 1000 : undefined,
      );
      state.control({ kind: "pause" });
      now.mockReturnValue(started + 30000);
      state.control({ kind: "resume" });
      now.mockReturnValue(started + 36000);
      state.update(entryId, sets[1]!.setId, {
        weight: "60",
        reps: "8",
        done: true,
      });
      expect(state.journal.value.live?.rest).toBeUndefined();
      expect(await state.complete()).toBe(true);
      expect(state.journal.value.live).toBeUndefined();
      expect(state.journal.value.sessions[0]?.durationSeconds).toBe(16);
    } finally {
      now.mockRestore();
    }
  },
);

const originalWorkout = () => ({
  finishedAt: 123,
  entries: [
    {
      entryId: "original",
      id: bench,
      sets: [{ setId: "recorded", weight: 60, reps: 8 }],
    },
  ],
});

it("starts a free repeat in one draft write and refuses to overwrite it", async () => {
  const { state, commit } = await setup();
  state.journal.value.sessions.push(originalWorkout());
  expect(await state.repeatSession(["original"], true)).toBe(true);
  const { draft, live } = state.journal.value;
  expect(live?.entryId).toBe(draft[0]!.entryId);
  expect(commit).toHaveBeenCalledWith({ kind: "draft", draft, live }, 12);
  expect(await state.repeatSession(["original"], false)).toBe(false);
  expect(commit).toHaveBeenCalledTimes(1);
});

it("does not publish a repeated draft after a revision conflict", async () => {
  const { state, commit } = await setup();
  state.journal.value.sessions.push(originalWorkout());
  commit.mockRejectedValueOnce(new DraftConflict());
  expect(await state.repeatSession(["original"], false)).toBe(false);
  expect(state.problem.value).toBe("conflict");
  expect(state.journal.value).toMatchObject({
    draft: [],
    sessions: [originalWorkout()],
  });
  expect(state.journal.value.live).toBeUndefined();
});

it("keeps readiness tied to one workout and queues effort edits under the same revision", async () => {
  const { state, commit } = await setup();
  state.setReadiness(2);
  expect(commit).not.toHaveBeenCalled();
  const entry = state.add(bench)!;
  const set = state.journal.value.draft[0]!.sets[0]!.setId;
  state.setReadiness(4);
  state.update(entry, set, { weight: "50", reps: "8", done: true });
  state.setReadiness(1);
  expect(await state.complete()).toBe(true);
  const session = state.journal.value.sessions[0]!;
  expect(session.readiness).toBe(4);
  expect(state.journal.value.readiness).toBeUndefined();
  state.setExertion(session.id!, 10);
  state.setExertion(session.id!, undefined);
  state.setExertion(session.id!, 6);
  state.add(bench);
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  expect(state.journal.value.sessions[0]?.exertion).toBe(6);
  expect(session.exertion).toBeUndefined();
  expect(state.journal.value.readiness).toBeUndefined();
  expect(commit.mock.calls.map((c) => c[1])).toEqual([
    12, 13, 14, 15, 16, 17, 18, 19,
  ]);
});
it("drops readiness with the last draft set and rejects invalid or missing ratings", async () => {
  const { state, commit } = await setup();
  const entry = state.add(bench)!;
  state.setReadiness(6);
  state.setExertion("absent", 8);
  expect(state.journal.value.readiness).toBeUndefined();
  state.setReadiness(1);
  state.remove(entry, state.journal.value.draft[0]!.sets[0]!.setId);
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  expect(state.journal.value.readiness).toBeUndefined();
  expect(commit).toHaveBeenCalledTimes(3);
});

it("prepends warm-ups in one write without consuming planned attempts", async () => {
  const { state, commit } = await setup();
  await state.program({
    kind: "save",
    input: {
      name: "Press",
      days: [{ slots: [{ exerciseId: bench, sets: 1, restSeconds: 60 }] }],
    },
  });
  const occurrenceId = state.journal.value.programs!.occurrences[0]!.id;
  await state.program({ kind: "start", occurrenceId });
  const entry = state.journal.value.draft[0]!;
  const work = entry.sets[0]!;
  const rows = [
    { weight: 40, reps: 6 },
    { weight: 80, reps: 6 },
  ];
  expect(state.warmup(entry.entryId, rows, 100)).toBe(true);
  expect(state.warmup(entry.entryId, rows)).toBe(false);
  await vi.waitFor(() => expect(commit).toHaveBeenCalledTimes(3));
  const sets = state.journal.value.draft[0]!.sets;
  expect(sets[2]).toEqual({ ...work, weight: "100" });
  expect(new Set(sets.map((s) => s.setId)).size).toBe(3);
  for (const set of sets.slice(0, 2)) {
    expect(set).toMatchObject({ done: false, warmup: true });
    state.update(entry.entryId, set.setId, { done: true });
  }
  state.update(entry.entryId, work.setId, { reps: "8", done: true });
  expect(await state.complete()).toBe(true);
  const session = state.journal.value.sessions[0]!;
  expect(session.program?.partial).toBe(false);
  expect(session.entries[0]!.sets.map((s) => !!s.warmup)).toEqual([
    true,
    true,
    false,
  ]);
  expect(state.journal.value.programs!.occurrences[0]!.attempts).toMatchObject([
    { setId: work.setId, outcome: "completed" },
  ]);
});
it.each([0, 1, 2])(
  "replaces a press after %i warm-ups without sending the athlete back",
  async (completed) => {
    const gym = { id: "g", name: "Club" };
    const { state } = await setup(() => gym);
    await state.program({
      kind: "save",
      input: {
        name: "Upper",
        days: [
          {
            slots: [
              { exerciseId: bench, sets: 1, restSeconds: 120 },
              { exerciseId: "latPulldown", sets: 1, restSeconds: 60 },
            ],
          },
        ],
      },
    });
    const occurrenceId = state.journal.value.programs!.occurrences[0]!.id;
    await state.program({ kind: "start", occurrenceId });
    const original = state.journal.value.draft[0]!;
    state.warmup(
      original.entryId,
      [
        { weight: 40, reps: 6 },
        { weight: 80, reps: 6 },
      ],
      100,
    );
    const warmups = state.journal.value.draft[0]!.sets.slice(0, completed);
    for (const s of warmups)
      state.update(original.entryId, s.setId, { done: true });
    const rest = state.journal.value.live!.rest;
    expect(
      await state.program({
        kind: "replace",
        entryId: original.entryId,
        occurrenceId,
        exerciseId: "dumbbellBenchPress",
      }),
    ).toBe(true);
    const j = state.journal.value;
    expect(validJournal(j)).toBe(true);
    const replacement = j.draft.find((e) => e.id === "dumbbellBenchPress")!;
    expect(replacement.gym).toEqual(gym);
    expect(j.live!.entryId).toBe(replacement.entryId);
    expect(j.live!.rest).toEqual(rest);
    expect(
      j.draft.filter((e) => e.id === bench).flatMap((e) => e.sets),
    ).toEqual(warmups.map((s) => ({ ...s, done: true })));
    expect(replacement.sets).toMatchObject([
      { done: false, weight: "", reps: "" },
    ]);
    expect(nextEntry(j.draft, replacement.entryId)?.id).toBe("latPulldown");
    const rows = calculateWarmup(20, { step: 2 }, "short")!.rows!;
    expect(state.warmup(replacement.entryId, rows, 20)).toBe(true);
    const fresh = state.journal.value.draft.find(
      (e) => e.entryId === replacement.entryId,
    )!;
    expect(fresh.sets.map((s) => s.weight)).toEqual(["8", "16", "20"]);
    for (const s of fresh.sets)
      state.update(fresh.entryId, s.setId, { reps: "8", done: true });
    const last = j.draft.at(-1)!;
    state.update(last.entryId, last.sets[0]!.setId, {
      weight: "35",
      reps: "8",
      done: true,
    });
    expect(nextEntry(state.journal.value.draft, last.entryId)).toBeUndefined();
    expect(state.journal.value.live?.rest).toBeUndefined();
    expect(await state.complete()).toBe(true);
    const saved = state.journal.value;
    expect(saved.sessions[0]!.program?.partial).toBe(false);
    expect(
      saved.sessions[0]!.entries.flatMap((e) => e.sets).filter((s) => s.warmup),
    ).toHaveLength(completed + 2);
    expect(saved.programs!.occurrences[0]!.attempts).toHaveLength(2);
    expect(validJournal(saved)).toBe(true);
  },
);
it("protects user input and checked sets from warm-up insertion", async () => {
  const { state } = await setup();
  const id = state.add(bench)!;
  const setId = state.journal.value.draft[0]!.sets[0]!.setId;
  state.update(id, setId, { weight: "50", reps: "8" });
  expect(state.warmup(id, [{ weight: 20, reps: 6 }], 60)).toBe(false);
  expect(state.warmup(id, [{ weight: 50, reps: 6 }])).toBe(false);
  state.update(id, setId, { done: true });
  expect(state.warmup(id, [{ weight: 20, reps: 6 }])).toBe(false);
  expect(state.journal.value.draft[0]!.sets).toMatchObject([
    { weight: "50", reps: "8", done: true },
  ]);
});
it("inserts both sides and leaves a blank work set unchanged by default", async () => {
  const { state } = await setup();
  const id = state.add("singleArmCableLateralRaise")!;
  expect(state.warmup(id, [{ weight: 5, reps: 6 }])).toBe(true);
  expect(state.journal.value.draft[0]!.sets).toMatchObject([
    { side: "left", weight: "5" },
    { side: "right", weight: "5" },
    { weight: "" },
  ]);
});

it("keeps draft creation locked until a gym switch completes", async () => {
  let pending = false;
  const gym = { id: "b", name: "Club" };
  const { state, commit } = await setup(
    () => gym,
    () => pending,
  );
  await state.program({
    kind: "save",
    input: {
      name: "Plan",
      days: [{ slots: [{ exerciseId: bench, sets: 1, restSeconds: 60 }] }],
    },
  });
  const occurrenceId = state.journal.value.programs!.occurrences[0]!.id;
  state.journal.value.sessions.push(originalWorkout());
  pending = true;
  expect(state.add(bench)).toBeUndefined();
  expect(await state.repeatSession(["original"], true)).toBe(false);
  expect(await state.program({ kind: "start", occurrenceId })).toBe(false);
  expect(state.journal.value.draft).toHaveLength(0);
  expect(commit).toHaveBeenCalledTimes(1);
  pending = false;
  expect(await state.program({ kind: "start", occurrenceId })).toBe(true);
  expect(state.journal.value.draft[0]!.gym).toEqual(gym);
});
it("pins a workout to its first gym and resets machine labels for a repeat elsewhere", async () => {
  let gym = { id: "a", name: "Home" };
  const { state } = await setup(() => gym);
  const id = state.add("latPulldown")!;
  state.advise(id, { station: "A" });
  const set = state.journal.value.draft[0]!.sets[0]!;
  state.update(id, set.setId, { weight: "30", reps: "10", done: true });
  gym = { id: "b", name: "Club" };
  state.add("barbellBenchPress");
  expect(state.journal.value.draft.every((e) => e.gym?.id === "a")).toBe(true);
  expect(await state.complete()).toBe(true);
  expect(state.journal.value.sessions[0]!.entries[0]!.gym?.id).toBe("a");
  expect(await state.repeatSession([id], false)).toBe(true);
  const copy = state.journal.value.draft[0]!;
  expect(copy.gym?.id).toBe("b");
  expect(copy.station).toBeUndefined();
});

it("moves a note to history, supports edits and does not repeat it", async () => {
  const { state, commit } = await setup();
  state.setNote("orphan");
  expect(commit).not.toHaveBeenCalled();
  const entry = state.add(bench)!;
  const set = state.journal.value.draft[0]!.sets[0]!.setId;
  state.setNote(" first ");
  state.setReadiness(3);
  state.setNote("x".repeat(501));
  state.update(entry, set, { weight: "40", reps: "8", done: true });
  expect(await state.complete()).toBe(true);
  const session = state.journal.value.sessions[0]!;
  expect(session).toMatchObject({ note: "first", readiness: 3 });
  expect(state.journal.value.note).toBeUndefined();
  state.setNote("updated", session.id);
  state.setExertion(session.id!, 7);
  expect(await state.repeatSession([entry], false)).toBe(true);
  expect(state.journal.value.sessions[0]).toMatchObject({
    note: "updated",
    exertion: 7,
  });
  expect(state.journal.value.note).toBeUndefined();
  state.setNote("new");
  state.setNote("", session.id);
  expect(state.journal.value.sessions[0]?.note).toBeUndefined();
  expect(state.journal.value.note).toBe("new");
  const repeated = state.journal.value.draft[0]!;
  state.remove(repeated.entryId, repeated.sets[0]!.setId);
  expect(state.journal.value.note).toBeUndefined();
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  expect(commit.mock.calls.map((c) => c[1])).toEqual(
    commit.mock.calls.map((_, i) => i + 12),
  );
});

it("recovers only pending clock changes across reloads and clears them after commit", async () => {
  let raw: string | null = null;
  const pause: PauseCheckpoint = {
    save: (value) => {
      raw = value;
    },
    load: () => raw,
    clear: () => {
      raw = null;
    },
  };
  const { state: original } = await setup();
  const entryId = original.add(bench)!;
  original.append(entryId);
  const setId = original.journal.value.draft[0]!.sets[0]!.setId;
  original.update(entryId, setId, { weight: "60", reps: "8", done: true });
  const initial = original.journal.value;
  const { state, commit } = await setup(undefined, undefined, pause, initial);
  // Simulate navigation before the first IndexedDB transaction finishes.
  commit.mockImplementation(() => new Promise(() => {}));
  const now = vi
    .spyOn(Date, "now")
    .mockReturnValue(initial.live!.startedAt + 10000);
  try {
    state.control({ kind: "pause" });
    const paused = state.journal.value;
    const snapshot = { journal: initial, revision: 12, legacyChanged: false };
    expect(recoverPause(raw, snapshot)).toEqual(paused.live);
    expect(recoverPause(raw, { ...snapshot, revision: 13 })).toBeUndefined();
    expect(
      recoverPause(raw, {
        ...snapshot,
        journal: { ...initial, live: { ...initial.live!, startedAt: 1 } },
      }),
    ).toBeUndefined();
    expect(recoverPause("{", snapshot)).toBeUndefined();

    now.mockReturnValue(initial.live!.startedAt + 30000);
    state.control({ kind: "resume" });
    const resumed = state.journal.value.live!;
    expect(resumed.rest!.endsAt).toBe(initial.live!.rest!.endsAt + 20000);
    // The pause may already have reached disk, even if its callback never ran.
    expect(
      recoverPause(raw, { ...snapshot, journal: paused, revision: 13 }),
    ).toEqual(resumed);
    const restored = await setup(undefined, undefined, pause, initial);
    expect(restored.state.journal.value.live).toEqual(resumed);
    expect(restored.commit).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "draft", live: resumed }),
      12,
    );
    expect(pause.load()).toBeNull();
  } finally {
    now.mockRestore();
  }
});

it("clears a conflicting pause checkpoint without dropping the local paused draft", async () => {
  const pause = { save: vi.fn(), clear: vi.fn(), load: () => null };
  const { state, commit } = await setup(undefined, undefined, pause);
  const entry = state.add(bench)!;
  state.append(entry);
  const set = state.journal.value.draft[0]!.sets[0]!;
  state.update(entry, set.setId, { weight: "50", reps: "8", done: true });
  await vi.waitFor(() => expect(state.saving.value).toBe(false));
  pause.clear.mockClear();
  commit.mockRejectedValueOnce(new DraftConflict());
  expect(state.control({ kind: "pause" })).toBe(true);
  expect(pause.save).toHaveBeenCalledOnce();
  await vi.waitFor(() => expect(state.problem.value).toBe("conflict"));
  expect(pause.clear).toHaveBeenCalledOnce();
  expect(state.control({ kind: "resume" })).toBe(false);
  expect(state.journal.value.live?.pausedAt).toBeDefined();
  expect(pause.save).toHaveBeenCalledOnce();
});
