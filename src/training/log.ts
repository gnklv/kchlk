import { singleArmCurl } from "../exercises/library/legacyCurl";
import { clearMissingPairs, validGroups, type SetGroup } from "./setGroups";
import { validRating, validNote } from "./sessionRatings";
import { elapsed, validLive, type LiveWorkout } from "./live";
import { addedWeight, basis, validWeight } from "./results";
import { validNotes, type EntryNotes } from "./progress";
import {
  closeOccurrence,
  validPrograms,
  type ProgramLink,
  type ProgramState,
} from "../programs/domain/programState";
import { manifests, isExerciseId, type ExerciseId } from "../exercises/library";

export const sides = ["left", "right"] as const;
export type SetSide = (typeof sides)[number];
type Measurement<T> =
  | { side?: SetSide; weight: T; reps: T; seconds?: never }
  | { seconds: T; weight?: never; reps?: never; side?: SetSide };
type Effort = SetGroup & { rir?: number; pain?: boolean; warmup?: boolean };
export function validEffort(set: Effort & { seconds?: unknown }) {
  return (
    (set.rir === undefined ||
      (set.seconds === undefined &&
        Number.isInteger(set.rir) &&
        set.rir >= 0 &&
        set.rir <= 10)) &&
    (set.pain === undefined || typeof set.pain === "boolean") &&
    (set.warmup === undefined || typeof set.warmup === "boolean")
  );
}
type DraftInput = Effort & Measurement<string> & { done: boolean };
export type DraftPatch = Partial<DraftInput>;
export type DraftSet = DraftInput & {
  readonly setId: string;
  readonly previousSetId?: string;
};
export type Entry = EntryNotes & {
  readonly entryId: string;
  id: ExerciseId;
  sets: DraftSet[];
};
export type Result = Effort &
  (
    | (Measurement<number> & { assistanceKg?: never })
    | {
        assistanceKg: number;
        reps: number;
        weight?: never;
        side?: never;
        seconds?: never;
      }
  );
export type Session = {
  readiness?: number;
  note?: string;
  exertion?: number;
  durationSeconds?: number;
  program?: ProgramLink;
  id?: string;
  finishedAt: number;
  // Completed work can outlive a catalog variant. Only active IDs open a viewer.
  entries: (EntryNotes & {
    basis?: string;
    readonly entryId: string;
    id: string;
    sets: (Result & { readonly setId: string })[];
  })[];
};
export type Journal = {
  readiness?: number;
  note?: string;
  live?: LiveWorkout;
  programs?: ProgramState;
  favorites: ExerciseId[];
  layout: "tiles" | "list";
  draft: Entry[];
  sessions: Session[];
};
// Missing identities are permitted only at the import and upgrade boundaries.
type LegacyEntry<Id, Set> = EntryNotes & {
  basis?: string;
  entryId?: string;
  id: Id;
  sets: (Set & { setId?: string })[];
};
export type LegacyJournal = Pick<Journal, "favorites" | "layout"> & {
  draft: LegacyEntry<ExerciseId, DraftInput & { previousSetId?: string }>[];
  sessions: (Omit<Session, "entries"> & {
    entries: LegacyEntry<string, Result>[];
  })[];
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
export function newSet(id: ExerciseId, setId: string): DraftSet {
  if (timed(id)) return { setId, seconds: "", done: false };
  return { setId, weight: "", reps: "", done: false };
}
export function newEntry(id: ExerciseId, createId: () => string): Entry {
  return { id, entryId: createId(), sets: [newSet(id, createId())] };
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
export function parseSet(id: ExerciseId, set: DraftInput): Result | null {
  return readSet(id, set, false);
}
// Only previously checked sets may survive without an arm.
export function readCheckedSet(id: ExerciseId, set: DraftInput) {
  return readSet(id, set, id === singleArmCurl && set.done);
}
function readSet(
  id: ExerciseId,
  set: DraftInput,
  allowUnknown: boolean,
): Result | null {
  if (!validEffort(set)) return null;
  const measurement = parseMeasurement(id, set, allowUnknown);
  if (!measurement) return null;
  if (set.rir !== undefined) measurement.rir = set.rir;
  if (set.pain !== undefined) measurement.pain = set.pain;
  if (set.warmup !== undefined) measurement.warmup = set.warmup;
  if (set.pair) measurement.pair = set.pair;
  if (set.drop) measurement.drop = true;
  return measurement;
}
function parseMeasurement(
  id: ExerciseId,
  set: DraftInput,
  allowUnknown: boolean,
): Result | null {
  if (
    !validSide(id, set.side) ||
    (requiresSide(id) && !set.side && !allowUnknown)
  )
    return null;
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
    (bodyweight ? set.weight !== "" : !validWeight(id, set.weight)) ||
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
  for (const { entryId, id, sets, gym, station, decision } of journal.draft) {
    const completed: Session["entries"][number]["sets"] = [];
    for (const set of sets) {
      if (!set.done) continue;
      const result = readCheckedSet(id, set);
      // Never discard a checked set when another exercise can be saved.
      if (!result) return false;
      completed.push({ ...result, setId: set.setId });
    }
    if (completed.length)
      entries.push({
        entryId,
        id,
        sets: completed,
        basis: basis(id),
        ...(gym ? { gym: { ...gym } } : {}),
        ...(station?.trim() ? { station: station.trim() } : {}),
        ...(decision ? { decision } : {}),
      });
  }
  if (!entries.length) return false;
  clearMissingPairs(entries);
  if (!validGroups(entries)) return false;
  const session: Session = { finishedAt, entries };
  if (journal.readiness !== undefined) session.readiness = journal.readiness;
  delete journal.readiness;
  if (journal.note?.trim()) session.note = journal.note.trim();
  delete journal.note;
  if (journal.live) session.durationSeconds = elapsed(journal.live, finishedAt);
  delete journal.live;
  closeOccurrence(journal, session);
  journal.sessions.unshift(session);
  journal.draft = [];
  return true;
}
function validResult(id: string, s: Result) {
  if (!s || !validEffort(s) || !validSide(id, s.side)) return false;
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
    (addedWeight(id) ? s.weight > 0 : s.weight >= 0) &&
    (!repsOnly(id) || s.weight === 0)
  );
}
export function validJournal(value: unknown): value is Journal {
  return (
    validate(value, false) &&
    validNote((value as Journal).note) &&
    ((value as Journal).note === undefined ||
      (value as Journal).draft.length > 0) &&
    validRating((value as Journal).readiness, 5) &&
    ((value as Journal).readiness === undefined ||
      (value as Journal).draft.length > 0) &&
    validLive((value as Journal).live, (value as Journal).draft) &&
    ((value as Journal).programs === undefined ||
      validPrograms((value as Journal).programs))
  );
}
export function validLegacyJournal(value: unknown): value is LegacyJournal {
  return validate(value, true);
}
function validate(value: unknown, allowMissingIds: boolean) {
  if (!value || typeof value !== "object") return false;
  const data = value as LegacyJournal;
  const entries = new Set<string>(),
    sets = new Set<string>(),
    sessions = new Set<string>();
  function unique(ids: Set<string>, id: unknown) {
    if (id === undefined) return allowMissingIds;
    if (typeof id !== "string" || !id.trim() || ids.has(id)) return false;
    ids.add(id);
    return true;
  }
  return (
    (data.layout === "tiles" || data.layout === "list") &&
    Array.isArray(data.favorites) &&
    data.favorites.every(isExerciseId) &&
    Array.isArray(data.draft) &&
    data.draft.every(
      (e) =>
        e &&
        validNotes(e) &&
        unique(entries, e.entryId) &&
        isExerciseId(e.id) &&
        Array.isArray(e.sets) &&
        e.sets.length > 0 &&
        e.sets.every(
          (s) =>
            s &&
            unique(sets, s.setId) &&
            (s.previousSetId === undefined ||
              (typeof s.previousSetId === "string" &&
                !!s.previousSetId.trim())) &&
            validEffort(s) &&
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
            (!s.done || !!readCheckedSet(e.id, s)),
        ),
    ) &&
    validGroups(data.draft) &&
    Array.isArray(data.sessions) &&
    data.sessions.every(
      (session) =>
        session &&
        (session.id === undefined || unique(sessions, session.id)) &&
        validNote(session.note) &&
        validRating(session.readiness, 5) &&
        validRating(session.exertion, 10) &&
        (session.durationSeconds === undefined ||
          (Number.isSafeInteger(session.durationSeconds) &&
            session.durationSeconds >= 0)) &&
        Number.isFinite(session.finishedAt) &&
        !isNaN(new Date(session.finishedAt).valueOf()) &&
        Array.isArray(session.entries) &&
        session.entries.every(
          (e) =>
            e &&
            validNotes(e) &&
            (e.basis === undefined || typeof e.basis === "string") &&
            unique(entries, e.entryId) &&
            typeof e.id === "string" &&
            e.id.trim().length > 0 &&
            Array.isArray(e.sets) &&
            e.sets.every(
              (s) => s && unique(sets, s.setId) && validResult(e.id, s),
            ),
        ) &&
        validGroups(session.entries),
    )
  );
}
