import { repeatDraft, type RepeatRequest } from "./repeatSession";
import { begin, navigate, reconcile, type LiveCommand } from "./live";
import { needsStation } from "./results";
import { respond, type AdviceCommand } from "./progress";
import {
  previewTrainingProgram,
  type PreviewInput,
} from "../programs/previewTrainingProgram";
import type { Week } from "../programs/domain/model";
import {
  applyProgram,
  runningDay,
  type ProgramCommand,
} from "../programs/domain/program";
import { ref, shallowRef, onScopeDispose } from "vue";
import type { ExerciseId } from "../exercises/library";
import {
  emptyJournal,
  newEntry,
  parseSet,
  validEffort,
  requiresSide,
  type DraftPatch,
  finish,
  newSet,
  type Entry,
  type Journal,
} from "./log";
import {
  DraftConflict,
  InvalidLegacy,
  UpgradeBlocked,
  type JournalRepository,
  type JournalWrite,
} from "./journalRepository";

type Problem = "conflict" | "invalid" | "blocked" | "storage";
export function useJournal(
  repository: JournalRepository,
  createId: () => string,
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
    refreshLater = false,
    disposed = false;
  const pending: JournalWrite[] = [];
  function fail(error: unknown) {
    problem.value =
      error instanceof DraftConflict
        ? "conflict"
        : error instanceof InvalidLegacy
          ? "invalid"
          : error instanceof UpgradeBlocked
            ? "blocked"
            : "storage";
  }
  async function refresh() {
    if (disposed || temporary.value || problem.value) return;
    if (pending.length || finishing.value) {
      refreshLater = true;
      return;
    }
    const token = ++generation;
    try {
      const snapshot = await repository.read();
      if (token !== generation || disposed) return;
      journal.value = snapshot.journal;
      revision = snapshot.revision;
      legacyChanged.value = snapshot.legacyChanged;
      loading.value = false;
    } catch (error) {
      if (token === generation) fail(error);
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
        if (write.kind === "draft") revision++;
        pending.shift();
      }
    } catch (error) {
      fail(error);
    } finally {
      saving.value = false;
    }
    if (refreshLater && !finishing.value) {
      refreshLater = false;
      void refresh();
    }
  }
  function submit(write: JournalWrite) {
    if (temporary.value) return;
    generation++;
    pending.push(write);
    if (!saving.value && !problem.value) flush = drain();
  }
  function favorite(id: ExerciseId) {
    const favorites = new Set(journal.value.favorites);
    const selected = !favorites.has(id);
    if (selected) favorites.add(id);
    else favorites.delete(id);
    journal.value = { ...journal.value, favorites: [...favorites] };
    submit({ kind: "favorite", id, selected });
  }
  function layout(layout: Journal["layout"]) {
    journal.value = { ...journal.value, layout };
    submit({ kind: "layout", layout });
  }
  function edit(
    change: (draft: Entry[]) => boolean,
    command?: LiveCommand,
    checked?: { entryId: string; setId: string },
  ) {
    if (loading.value || finishing.value || disposed) return false;
    const draft = structuredClone(journal.value.draft);
    if (!change(draft)) return false;
    const now = Date.now();
    const live = command
      ? navigate(journal.value.live, draft, command, now)
      : reconcile(journal.value, draft, now, checked);
    if (command && !live) return false;
    journal.value = { ...journal.value, draft, live };
    submit({ kind: "draft", draft, live });

    return true;
  }
  function control(command: LiveCommand) {
    return edit(() => true, command);
  }
  // Catalog navigation reopens an existing card. Only an explicit repeat creates a second occurrence.
  function add(id: ExerciseId) {
    const entry = journal.value.draft.find((e) => e.id === id);
    if (!entry) return repeat(id);
    if (journal.value.live && entry.entryId !== journal.value.live.entryId)
      control({ kind: "focus", entryId: entry.entryId });
    return entry.entryId;
  }
  function repeat(id: ExerciseId) {
    const entry = newEntry(id, createId);
    return edit(
      (draft) => {
        draft.unshift(entry);
        return true;
      },
      journal.value.live
        ? { kind: "focus", entryId: entry.entryId }
        : undefined,
    )
      ? entry.entryId
      : undefined;
  }
  function update(entryId: string, setId: string, patch: DraftPatch) {
    const checked =
      patch.done === true &&
      !journal.value.draft
        .find((e) => e.entryId === entryId)
        ?.sets.find((s) => s.setId === setId)?.done;
    if (checked && journal.value.live?.pausedAt !== undefined) return;
    edit(
      (draft) => {
        const entry = draft.find((e) => e.entryId === entryId);
        const set = entry?.sets.find((s) => s.setId === setId);
        if (!entry || !set) return false;
        // Only editable fields can cross the event boundary.
        if (set.seconds !== undefined) {
          if (patch.seconds !== undefined) set.seconds = patch.seconds;
        } else {
          if (patch.weight !== undefined) set.weight = patch.weight;
          if (patch.reps !== undefined) set.reps = patch.reps;
        }
        if (
          (patch.side !== undefined || patch.warmup) &&
          runningDay(journal.value.programs)?.occurrence.attempts?.some(
            (a) => a.setId === setId,
          )
        )
          return false;
        if (patch.side !== undefined && requiresSide(entry.id))
          set.side = patch.side;
        if ("rir" in patch) set.rir = patch.rir;
        if ("pain" in patch) set.pain = patch.pain;
        if ("warmup" in patch) set.warmup = patch.warmup;
        if (!validEffort(set)) return false;
        if (patch.done !== undefined) set.done = patch.done;
        return !set.done || !!parseSet(entry.id, set);
      },
      undefined,
      checked ? { entryId, setId } : undefined,
    );
  }
  function advise(entryId: string, command: AdviceCommand) {
    return edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (!entry) return false;
      if ("station" in command) {
        if (
          !needsStation(entry.id) ||
          command.station.length > 48 ||
          entry.sets.some((s) => s.done) ||
          entry.decision
        )
          return false;
        entry.station = command.station;
        return true;
      }
      return respond(journal.value, entry, command);
    });
  }
  function append(entryId: string) {
    edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (!entry) return false;
      entry.sets.push(newSet(entry.id, createId()));
      return true;
    });
  }
  function remove(entryId: string, setId: string) {
    edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (!entry) return false;
      const index = entry.sets.findIndex((s) => s.setId === setId);
      if (index < 0) return false;
      entry.sets.splice(index, 1);
      if (!entry.sets.length) draft.splice(draft.indexOf(entry), 1);
      return true;
    });
  }
  async function transition(
    command?: ProgramCommand | RepeatRequest,
    previewInput?: PreviewInput,
  ) {
    if (command && temporary.value) return false;
    if (finishing.value || problem.value || loading.value) return false;
    finishing.value = true;
    generation++;
    try {
      await flush;
      if (problem.value) return false;
      if (command?.kind === "accept") {
        if (!previewInput) return false;
        const fresh = previewTrainingProgram(previewInput);
        if (
          fresh.kind !== "ready" ||
          JSON.stringify(fresh.week) !== JSON.stringify(command.week)
        )
          return false;
        command = { kind: "accept", name: command.name, week: fresh.week };
      }
      const now = Date.now();
      const replay = command?.kind === "repeatSession";
      const next =
        command && command.kind !== "repeatSession"
          ? applyProgram(journal.value, command, createId, now)
          : { ...journal.value, sessions: [...journal.value.sessions] };
      if (!next) return false;
      if (command?.kind === "repeatSession") {
        const draft = repeatDraft(journal.value, command.entryIds, createId);
        if (!draft) return false;
        next.draft = draft;
        next.live = command.start ? begin(draft[0]!.entryId, now) : undefined;
      } else if (command) {
        next.live =
          command.kind === "start"
            ? begin(next.draft[0]!.entryId, now)
            : reconcile(journal.value, next.draft, now);
        if (command.kind === "replace" && next.live) {
          const replacement = next.draft.find(
            (e) =>
              !journal.value.draft.some((old) => old.entryId === e.entryId),
          );
          if (replacement) next.live.entryId = replacement.entryId;
        }
      } else if (!finish(next, now)) return false;
      const completed = command ? undefined : next.sessions[0];
      if (completed) completed.id ??= createId();
      if (!temporary.value) {
        const write: JournalWrite = {
          kind: "draft",
          draft: next.draft,
          live: next.live,
        };
        if (completed) write.completed = completed;
        if ((command && !replay) || completed?.program)
          write.programs = next.programs;
        await repository.commit(write, revision);
      }
      revision++;
      journal.value = next;
      return true;
    } catch (error) {
      fail(error);
      return false;
    } finally {
      finishing.value = false;
      if (refreshLater) {
        refreshLater = false;
        void refresh();
      }
    }
  }
  async function retry() {
    problem.value = undefined;
    if (pending.length) {
      flush = drain();
      await flush;
    } else await refresh();
  }
  function continueInMemory() {
    if (!loading.value || !problem.value) return;
    generation++;
    temporary.value = true;
    loading.value = false;
    problem.value = undefined;
  }
  function reload() {
    pending.length = 0;
    loading.value = true;
    problem.value = undefined;
    void refresh();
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
    add,
    repeat,
    update,
    append,
    advise,
    control,
    remove,
    repeatSession: (entryIds: string[], start: boolean) =>
      transition({ kind: "repeatSession", entryIds, start }),
    complete: () => transition(),
    program: (command: ProgramCommand) => transition(command),
    acceptPreview: (name: string, week: Week, current: PreviewInput) =>
      transition({ kind: "accept", name, week }, current),
    retry,
  };
}
