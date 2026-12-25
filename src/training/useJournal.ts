import {
  checkpoint,
  recoverPause,
  type PauseCheckpoint,
} from "./pauseCheckpoint";
import { needsStation } from "./results";
import type { GymRef } from "../profile/gyms";
import { prepareFeedback, type FeedbackCommand } from "./sessionRatings";
import { createDraftActions } from "./draftActions";
import { prepareJournalCommand, type JournalCommand } from "./journalCommands";
import type { PreviewInput } from "../programs/previewTrainingProgram";
import type { Week } from "../programs/domain/model";
import type { ProgramCommand } from "../programs/domain/program";
import { emptyJournal, type Journal } from "./log";
import { ref, shallowRef, onScopeDispose } from "vue";
import type { ExerciseId } from "../exercises/library";
import {
  DraftConflict,
  InvalidLegacy,
  UpgradeBlocked,
  type JournalRepository,
  type Snapshot,
  type JournalWrite,
} from "./journalRepository";

type Problem = "conflict" | "invalid" | "blocked" | "storage";
export function useJournal(
  repository: JournalRepository,
  createId: () => string,
  selectedGym: () => GymRef | undefined = () => undefined,
  gymPending: () => boolean = () => false,
  pause?: PauseCheckpoint,
) {
  const journal = shallowRef(emptyJournal());
  const loading = ref(true),
    finishing = ref(false),
    saving = ref(false),
    legacyChanged = ref(false);
  const temporary = ref(false);
  const problem = ref<Problem>();
  let revision = 0,
    generation = 0,
    reading = false,
    refreshLater = false,
    disposed = false;
  const pending: JournalWrite[] = [];
  let committedLive: Journal["live"];
  let checkpointWrite: JournalWrite | undefined;
  let firstRead = true;
  function fail(error: unknown) {
    if (error instanceof DraftConflict && checkpointWrite) {
      // A stale pause must not be replayed over the other tab on a cold start.
      pause?.clear();
      checkpointWrite = undefined;
    }
    problem.value =
      error instanceof DraftConflict
        ? "conflict"
        : error instanceof InvalidLegacy
          ? "invalid"
          : error instanceof UpgradeBlocked
            ? "blocked"
            : "storage";
  }
  function applySnapshot(snapshot: Snapshot) {
    journal.value = snapshot.journal;
    revision = snapshot.revision;
    legacyChanged.value = snapshot.legacyChanged;
    committedLive = snapshot.journal.live;
    if (firstRead && pause) {
      firstRead = false;
      const live = recoverPause(pause.load(), snapshot);
      if (live) publishSnapshot(snapshot.journal.draft, live);
      else pause.clear();
    }
  }
  function flushRefresh() {
    if (refreshLater && !reading && !pending.length && !finishing.value) {
      refreshLater = false;
      void refresh();
    }
  }
  async function refresh() {
    if (disposed || temporary.value || problem.value) return;
    if (reading || pending.length || finishing.value) {
      refreshLater = true;
      return;
    }
    reading = true;
    const token = ++generation;
    try {
      const snapshot = await repository.read();
      if (token !== generation || disposed) return;
      applySnapshot(snapshot);
      loading.value = false;
    } catch (error) {
      if (token === generation && !disposed) fail(error);
    } finally {
      reading = false;
      flushRefresh();
    }
  }
  const stop = repository.subscribe(refresh);
  onScopeDispose(() => {
    disposed = true;
    stop();
    repository.close();
  });
  void refresh();

  // Keep the latest input visible while serializing immutable snapshots.
  // A failed head stays queued for retry. Never rebase a stale draft automatically.
  let flush = Promise.resolve();
  async function drain() {
    if (saving.value || problem.value) return;
    saving.value = true;
    try {
      while (pending.length) {
        const write = pending[0]!;
        await repository.commit(write, revision);
        if (
          write.kind === "draft" ||
          write.kind === "exertion" ||
          write.kind === "note"
        )
          revision++;
        if (write.kind === "draft") committedLive = write.live;
        if (write === checkpointWrite) {
          pause?.clear();
          checkpointWrite = undefined;
        }
        pending.shift();
      }
    } catch (error) {
      fail(error);
    } finally {
      saving.value = false;
    }
    flushRefresh();
  }
  function submit(write: JournalWrite) {
    if (temporary.value) return;
    generation++;
    pending.push(write);
    if (!saving.value && !problem.value) flush = drain();
  }
  function canChangeJournal() {
    return (
      !disposed &&
      !loading.value &&
      !finishing.value &&
      problem.value !== "conflict"
    );
  }
  function favorite(id: ExerciseId) {
    if (!canChangeJournal()) return;
    const favorites = new Set(journal.value.favorites);
    const selected = !favorites.has(id);
    if (selected) favorites.add(id);
    else favorites.delete(id);
    journal.value = { ...journal.value, favorites: [...favorites] };
    submit({ kind: "favorite", id, selected });
  }
  function layout(layout: Journal["layout"]) {
    if (!canChangeJournal()) return;
    journal.value = { ...journal.value, layout };
    submit({ kind: "layout", layout });
  }
  function editFeedback(command: FeedbackCommand) {
    if (disposed || loading.value || finishing.value || problem.value) return;
    const change = prepareFeedback(journal.value, command);
    if (!change) return;
    journal.value = change.next;
    submit(change.write);
  }
  function bindGym(draft: Journal["draft"], repeating = false) {
    const previous = journal.value.draft;
    if (!draft.length || previous === draft) return;
    const gym = previous.length ? previous[0]?.gym : selectedGym();
    const existing = new Set(previous.map((e) => e.entryId));
    for (const entry of draft) {
      if (existing.has(entry.entryId)) continue;
      if (repeating && needsStation(entry.id) && entry.gym?.id !== gym?.id)
        delete entry.station;
      if (gym) entry.gym = { id: gym.id, name: gym.name };
      else delete entry.gym;
    }
  }
  function publishSnapshot(draft: Journal["draft"], live: Journal["live"]) {
    const previous = journal.value.live;
    bindGym(draft);
    const note = draft.length ? journal.value.note : undefined;
    const readiness = draft.length ? journal.value.readiness : undefined;
    journal.value = { ...journal.value, draft, live, readiness, note };
    const write: JournalWrite = { kind: "draft", draft, live, readiness, note };
    if (
      pause &&
      !temporary.value &&
      live &&
      previous &&
      (previous.pausedAt !== live.pausedAt ||
        previous.pausedMs !== live.pausedMs)
    ) {
      pause.save(checkpoint(revision, committedLive, pending, live));
      checkpointWrite = write;
    }
    submit(write);
  }
  const draftActions = createDraftActions({
    read: () => journal.value,
    createId,
    canEdit: () =>
      canChangeJournal() && (!!journal.value.draft.length || !gymPending()),
    publish: publishSnapshot,
  });
  async function transition(
    command: JournalCommand,
    previewInput?: PreviewInput,
  ) {
    if (
      (command.kind === "start" || command.kind === "repeatSession") &&
      gymPending()
    )
      return false;
    if (temporary.value && command.kind !== "complete") return false;
    if (disposed || finishing.value || problem.value || loading.value)
      return false;
    finishing.value = true;
    generation++;
    try {
      await flush;
      if (disposed || problem.value) return false;
      const prepared = prepareJournalCommand(
        journal.value,
        command,
        createId,
        Date.now(),
        previewInput,
      );
      if (!prepared) return false;
      bindGym(prepared.next.draft, command.kind === "repeatSession");
      if (!temporary.value) await repository.commit(prepared.write, revision);
      revision++;
      committedLive = prepared.next.live;
      journal.value = prepared.next;
      return true;
    } catch (error) {
      fail(error);
      return false;
    } finally {
      finishing.value = false;
      flushRefresh();
    }
  }
  async function retry() {
    if (disposed || problem.value === "conflict") return;
    problem.value = undefined;
    if (pending.length) {
      flush = drain();
      await flush;
    } else await refresh();
  }
  function continueInMemory() {
    if (!loading.value || !problem.value || problem.value === "conflict")
      return;
    generation++;
    temporary.value = true;
    loading.value = false;
    problem.value = undefined;
  }
  async function reload() {
    if (disposed || problem.value !== "conflict" || loading.value) return false;
    loading.value = true;
    try {
      // Keep the frozen copy and its queue available until the read succeeds.
      const snapshot = await repository.read();
      if (disposed) return false;
      pending.length = 0;
      applySnapshot(snapshot);
      problem.value = undefined;
      return true;
    } catch {
      return false;
    } finally {
      loading.value = false;
    }
  }
  return {
    reload,
    temporary,
    continueInMemory,
    journal,
    loading,
    saving,
    problem,
    legacyChanged,
    finishing,
    favorite,
    layout,
    ...draftActions,
    setNote: (text: string, id?: string) => {
      const value = text || undefined;
      editFeedback(
        id ? { kind: "note", id, value } : { kind: "draftNote", value },
      );
    },
    setReadiness: (value?: number) =>
      editFeedback({ kind: "readiness", value }),
    setExertion: (id: string, value?: number) =>
      editFeedback({ kind: "exertion", id, value }),
    repeatSession: (entryIds: string[], start: boolean) =>
      transition({ kind: "repeatSession", entryIds, start }),
    complete: () => transition({ kind: "complete" }),
    program: (command: ProgramCommand) => transition(command),
    acceptPreview: (name: string, week: Week, current: PreviewInput) =>
      transition({ kind: "accept", name, week }, current),
    retry,
  };
}
