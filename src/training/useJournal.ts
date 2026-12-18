import { ref, shallowRef, onScopeDispose } from "vue";
import type { ExerciseId } from "../exercises/domain/movements";
import {
  emptyJournal,
  addExercise,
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
  function edit(change: (draft: Entry[]) => void) {
    const draft = structuredClone(journal.value.draft);
    change(draft);
    journal.value = { ...journal.value, draft };
    submit({ kind: "draft", draft });
  }
  function add(id: ExerciseId) {
    if (!journal.value.draft.some((e) => e.id === id))
      edit((draft) => addExercise({ ...journal.value, draft }, id));
  }
  function update(
    id: ExerciseId,
    index: number,
    patch: Partial<Entry["sets"][number]>,
  ) {
    edit((entries) =>
      Object.assign(entries.find((e) => e.id === id)!.sets[index]!, patch),
    );
  }
  function append(id: ExerciseId) {
    edit((entries) => entries.find((e) => e.id === id)!.sets.push(newSet()));
  }
  function remove(id: ExerciseId, index: number) {
    edit((entries) => {
      const i = entries.findIndex((e) => e.id === id);
      const { sets } = entries[i]!;
      sets.splice(index, 1);
      if (!sets.length) entries.splice(i, 1);
    });
  }
  async function complete() {
    if (finishing.value || problem.value || loading.value) return false;
    finishing.value = true;
    generation++;
    try {
      await flush;
      if (problem.value) return false;
      const next = { ...journal.value, sessions: [...journal.value.sessions] };
      if (!finish(next, Date.now())) return false;
      const completed = next.sessions[0]!;
      completed.id = createId();
      if (!temporary.value)
        await repository.commit(
          { kind: "draft", draft: [], completed },
          revision,
        );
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
    update,
    append,
    remove,
    complete,
    retry,
  };
}
