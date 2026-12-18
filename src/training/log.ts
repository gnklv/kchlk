import { manifests, isExerciseId, type ExerciseId } from "../exercises/library";

export type DraftSet = { weight: string; reps: string; done: boolean };
export type Entry = { id: ExerciseId; sets: DraftSet[] };
export type Result = { weight: number; reps: number };
export type Session = {
  id?: string;
  finishedAt: number;
  // Completed work can outlive a catalog variant. Only active IDs open a viewer.
  entries: { id: string; sets: Result[] }[];
};
export type Journal = {
  favorites: ExerciseId[];
  layout: "tiles" | "list";
  draft: Entry[];
  sessions: Session[];
};
export function emptyJournal(): Journal {
  return { favorites: [], layout: "tiles", draft: [], sessions: [] };
}
export function newSet(): DraftSet {
  return { weight: "", reps: "", done: false };
}
export function addExercise(journal: Journal, id: ExerciseId) {
  if (!journal.draft.some((entry) => entry.id === id))
    journal.draft.unshift({ id, sets: [newSet()] });
}
export function repsOnly(id: string) {
  return isExerciseId(id) && manifests[id].load === "bodyweight";
}
export function parseSet(id: ExerciseId, set: DraftSet): Result | null {
  // Keep the stored numeric field as zero added load for reps-only work.
  const bodyweight = repsOnly(id);
  const weight = Number(set.weight.replace(",", ".")),
    reps = Number(set.reps);
  if (
    (bodyweight ? set.weight !== "" : !/^\d+([.,]\d+)?$/.test(set.weight)) ||
    !Number.isFinite(weight) ||
    !/^\d+$/.test(set.reps) ||
    !Number.isSafeInteger(reps) ||
    reps < 1
  )
    return null;
  return { weight, reps };
}
export function finish(journal: Journal, finishedAt: number) {
  const entries = journal.draft.flatMap(({ id, sets }) => {
    const completed = sets
      .filter((s) => s.done)
      .map((s) => parseSet(id, s))
      .filter((s): s is Result => s !== null);
    return completed.length ? [{ id, sets: completed }] : [];
  });
  if (!entries.length) return false;
  journal.sessions.unshift({ finishedAt, entries });
  journal.draft = [];
  return true;
}
export function validJournal(value: unknown): value is Journal {
  if (!value || typeof value !== "object") return false;
  const data = value as Journal;
  return (
    (data.layout === "tiles" || data.layout === "list") &&
    Array.isArray(data.favorites) &&
    data.favorites.every(isExerciseId) &&
    Array.isArray(data.draft) &&
    data.draft.every(
      (e) =>
        e &&
        isExerciseId(e.id) &&
        Array.isArray(e.sets) &&
        e.sets.length > 0 &&
        e.sets.every(
          (s) =>
            s &&
            typeof s.weight === "string" &&
            (!repsOnly(e.id) || s.weight === "") &&
            typeof s.reps === "string" &&
            typeof s.done === "boolean" &&
            (!s.done || !!parseSet(e.id, s)),
        ),
    ) &&
    Array.isArray(data.sessions) &&
    data.sessions.every(
      (session) =>
        session &&
        Number.isFinite(session.finishedAt) &&
        !isNaN(new Date(session.finishedAt).valueOf()) &&
        Array.isArray(session.entries) &&
        session.entries.every(
          (e) =>
            e &&
            typeof e.id === "string" &&
            e.id.trim().length > 0 &&
            Array.isArray(e.sets) &&
            e.sets.every(
              (s) =>
                s &&
                Number.isFinite(s.weight) &&
                s.weight >= 0 &&
                (!repsOnly(e.id) || s.weight === 0) &&
                Number.isSafeInteger(s.reps) &&
                s.reps > 0,
            ),
        ),
    )
  );
}
