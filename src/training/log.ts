import { manifests, isExerciseId, type ExerciseId } from "../exercises/library";

export const sides = ["left", "right"] as const;
export type SetSide = (typeof sides)[number];
type Measurement<T> =
  | { side?: SetSide; weight: T; reps: T; seconds?: never }
  | { seconds: T; weight?: never; reps?: never; side?: SetSide };
export type DraftSet = Measurement<string> & { done: boolean };
export type Entry = { id: ExerciseId; sets: DraftSet[] };
export type Result =
  | (Measurement<number> & { assistanceKg?: never })
  | {
      assistanceKg: number;
      reps: number;
      weight?: never;
      side?: never;
      seconds?: never;
    };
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
export function assisted(id: string) {
  return isExerciseId(id) && manifests[id].load === "assistance";
}
export function timed(id: string) {
  return isExerciseId(id) && manifests[id].load === "duration";
}
export function newSet(id: ExerciseId): DraftSet {
  if (timed(id)) return { seconds: "", done: false };
  return { weight: "", reps: "", done: false };
}
export function addExercise(journal: Journal, id: ExerciseId) {
  if (!journal.draft.some((entry) => entry.id === id))
    journal.draft.unshift({ id, sets: [newSet(id)] });
}
export function repsOnly(id: string) {
  return isExerciseId(id) && manifests[id].load === "bodyweight";
}
export function requiresSide(id: string) {
  return isExerciseId(id) && manifests[id].sideBasis !== undefined;
}
function validSide(id: string, side: SetSide | undefined) {
  return (
    side === undefined ||
    (sides.includes(side) && (!isExerciseId(id) || requiresSide(id)))
  );
}
export function parseSet(id: ExerciseId, set: DraftSet): Result | null {
  if (!validSide(id, set.side) || (requiresSide(id) && !set.side)) return null;
  if (timed(id)) {
    if (
      typeof set.seconds !== "string" ||
      !/^\d+$/.test(set.seconds) ||
      set.weight !== undefined ||
      set.reps !== undefined
    )
      return null;
    const seconds = Number(set.seconds);
    if (!Number.isSafeInteger(seconds) || seconds < 1) return null;
    return set.side ? { seconds, side: set.side } : { seconds };
  }
  if (set.seconds !== undefined) return null;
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
  if (assisted(id)) return { assistanceKg: weight, reps };
  return set.side ? { weight, reps, side: set.side } : { weight, reps };
}
export function finish(journal: Journal, finishedAt: number) {
  const entries: Session["entries"] = [];
  for (const { id, sets } of journal.draft) {
    const completed: Result[] = [];
    for (const set of sets) {
      if (!set.done) continue;
      const result = parseSet(id, set);
      // Never discard a checked set when another exercise can be saved.
      if (!result) return false;
      completed.push(result);
    }
    if (completed.length) entries.push({ id, sets: completed });
  }
  if (!entries.length) return false;
  journal.sessions.unshift({ finishedAt, entries });
  journal.draft = [];
  return true;
}
function validResult(id: string, s: Result) {
  if (!s || !validSide(id, s.side)) return false;
  const archived = !isExerciseId(id);
  if (s.seconds !== undefined)
    return (
      (archived || timed(id)) &&
      Number.isSafeInteger(s.seconds) &&
      s.seconds > 0 &&
      s.weight === undefined &&
      s.reps === undefined &&
      (!requiresSide(id) || s.side !== undefined) &&
      s.assistanceKg === undefined
    );
  if (timed(id) || !Number.isSafeInteger(s.reps) || s.reps < 1) return false;
  if (s.assistanceKg !== undefined)
    return (
      (archived || assisted(id)) &&
      Number.isFinite(s.assistanceKg) &&
      s.assistanceKg >= 0 &&
      s.weight === undefined &&
      s.side === undefined
    );
  return (
    !assisted(id) &&
    Number.isFinite(s.weight) &&
    s.weight >= 0 &&
    (!repsOnly(id) || s.weight === 0)
  );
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
            validSide(e.id, s.side) &&
            (timed(e.id)
              ? typeof s.seconds === "string" &&
                s.weight === undefined &&
                s.reps === undefined
              : s.seconds === undefined &&
                typeof s.weight === "string" &&
                (!repsOnly(e.id) || s.weight === "") &&
                typeof s.reps === "string") &&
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
            e.sets.every((s) => validResult(e.id, s)),
        ),
    )
  );
}
