import { replacementDecision } from "./catalogPolicy";
import { unassignedCurl } from "../../exercises/library/legacyCurl";
import {
  blockLengths,
  validBlock,
  type TrainingBlock,
  type BlockLength,
} from "./trainingBlock";
import type { ScheduleOptions, SuggestedDate } from "./autoSchedule";
import {
  isExerciseId,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import type { Journal, Session } from "../../training/log";
import type { Week } from "./model";
import type { Manifest, LoadBasis } from "../../exercises/library/manifest";
import type { SetSide } from "../../training/log";

import { validPlannedDate, type PlannedDate } from "./calendar";
import type { MuscleId } from "../../exercises/domain/muscleRoles";
export type SetCredit = "direct" | "indirect";
export type ManualCredits = Partial<Record<MuscleId, SetCredit>>;
export type SlotInput = {
  pinned?: true;
  credits?: ManualCredits;
  slotId?: string;
  exerciseId: ExerciseId;
  sets: number;
  min?: number;
  max?: number;
  restSeconds: number;
  targetRir?: number;
};
export type DayInput = { dayId?: string; slots: SlotInput[] };
export type ProgramInput = {
  blockWeeks?: BlockLength;
  name: string;
  days: DayInput[];
};
export type ProgramSlot = SlotInput & {
  slotId: string;
  load: LoadBasis;
  sideBasis?: Manifest["sideBasis"];
};
export type ProgramDay = { dayId: string; slots: ProgramSlot[] };
export type ProgramRevision = {
  block?: TrainingBlock;
  deload?: true;
  programId: string;
  revisionId: string;
  parentId?: string;
  preview?: Week;
  version: number;
  createdAt: number;
  name: string;
  days: ProgramDay[];
};
export type Attempt = {
  exerciseId: ExerciseId;
  slotId: string;
  entryId: string;
  setId: string;
  side?: SetSide;
  outcome?: "completed" | "skipped" | "incomplete" | "unrecorded";
};
export type Occurrence = {
  plannedDate?: PlannedDate;
  id: string;
  revisionId: string;
  dayId: string;
  cycle: number;
  status:
    | "scheduled"
    | "running"
    | "completed"
    | "partial"
    | "skipped"
    | "superseded";
  sessionId?: string;
  attempts?: Attempt[];
};
export type ProgramState = {
  // Local creation date of the current cycle, independent of workout dates.
  // Older journals may not have it.
  currentCycleCreatedOn?: string;
  versions: ProgramRevision[];
  occurrences: Occurrence[];
};
export type ProgramLink = {
  occurrenceId: string;
  revisionId: string;
  dayId: string;
  name: string;
  version: number;
  dayNumber: number;
  partial: boolean;
};
export type ProgramCommand =
  | {
      kind: "autoSchedule";
      options: ScheduleOptions;
      preview: SuggestedDate[];
      zone: string;
    }
  | {
      kind: "reschedule";
      occurrenceId: string;
      plannedDate: PlannedDate | null;
    }
  | {
      kind: "advance";
      deload?: true;
      baseId: string;
      cycle: number;
      input: ProgramInput;
    }
  | { kind: "save"; input: ProgramInput; baseId?: string }
  | { kind: "accept"; name: string; week: Week }
  | { kind: "start" | "skip" | "cancel"; occurrenceId: string }
  | {
      kind: "replace";
      occurrenceId: string;
      entryId: string;
      exerciseId: ExerciseId;
    }
  | { kind: "repeat"; revisionId: string };

function text(id: unknown): id is string {
  return typeof id === "string" && !!id.trim();
}
function within(n: number, min: number, max: number) {
  return Number.isSafeInteger(n) && n >= min && n <= max;
}
function distinct(ids: string[]) {
  return ids.every(text) && new Set(ids).size === ids.length;
}
function validCredits(id: ExerciseId, credits: unknown) {
  if (credits === undefined) return true;
  if (!credits || typeof credits !== "object" || Array.isArray(credits))
    return false;
  const roles = manifests[id].roles;
  const allowed = new Set<string>([...roles.primary, ...roles.secondary]);
  return Object.entries(credits).every(
    ([key, value]) =>
      allowed.has(key) && (value === "direct" || value === "indirect"),
  );
}
export function validInput(input: ProgramInput) {
  return (
    !!input &&
    (input.blockWeeks === undefined ||
      blockLengths.includes(input.blockWeeks)) &&
    text(input.name) &&
    input.name.trim().length <= 60 &&
    Array.isArray(input.days) &&
    within(input.days.length, 1, 7) &&
    input.days.every(
      (day) =>
        day &&
        Array.isArray(day.slots) &&
        within(day.slots.length, 1, 20) &&
        day.slots.every(
          (slot) =>
            slot &&
            isExerciseId(slot.exerciseId) &&
            (slot.pinned === undefined || slot.pinned === true) &&
            validCredits(slot.exerciseId, slot.credits) &&
            within(slot.sets, 1, 20) &&
            (slot.targetRir === undefined ||
              (manifests[slot.exerciseId].load !== "duration" &&
                within(slot.targetRir, 0, 10))) &&
            within(slot.restSeconds, 0, 1800) &&
            ((slot.min === undefined && slot.max === undefined) ||
              (slot.min !== undefined &&
                slot.max !== undefined &&
                within(slot.min, 1, 3600) &&
                within(slot.max, slot.min, 3600))),
        ),
    )
  );
}
export function validPrograms(value: unknown): value is ProgramState {
  const state = value as ProgramState;
  if (
    !state ||
    (state.currentCycleCreatedOn !== undefined &&
      !validPlannedDate({ date: state.currentCycleCreatedOn, zone: "UTC" })) ||
    !Array.isArray(state.versions) ||
    !state.versions.length ||
    !Array.isArray(state.occurrences)
  )
    return false;
  const versions = new Map<string, ProgramRevision>();
  for (const v of state.versions) {
    if (
      !validInput(v) ||
      (v.block !== undefined && !validBlock(v.block)) ||
      (v.deload !== undefined && (v.deload !== true || !v.parentId)) ||
      !text(v.programId) ||
      !text(v.revisionId) ||
      versions.has(v.revisionId) ||
      !Number.isFinite(v.createdAt) ||
      !Number.isFinite(new Date(v.createdAt).valueOf())
    )
      return false;
    const prior =
      v.parentId === undefined ? undefined : versions.get(v.parentId);
    if (v.parentId !== undefined && (!prior || prior.programId !== v.programId))
      return false;
    if (
      v.version !== (prior?.version ?? 0) + 1 ||
      !distinct(v.days.map((day) => day.dayId))
    )
      return false;
    const slots = v.days.flatMap((d) => d.slots);
    if (
      !distinct(slots.map((s) => s.slotId)) ||
      slots.some((s) => !text(s.load))
    )
      return false;
    versions.set(v.revisionId, v);
  }
  const ids = new Set<string>(),
    sessionIds = new Set<string>();
  let active = false;
  for (const o of state.occurrences) {
    if (
      !o ||
      !text(o.id) ||
      ids.has(o.id) ||
      (o.plannedDate !== undefined && !validPlannedDate(o.plannedDate)) ||
      !Number.isSafeInteger(o.cycle) ||
      o.cycle < 1
    )
      return false;
    ids.add(o.id);
    const day = versions
      .get(o.revisionId)
      ?.days.find((d) => d.dayId === o.dayId);
    if (
      !day ||
      ![
        "scheduled",
        "running",
        "skipped",
        "completed",
        "partial",
        "superseded",
      ].includes(o.status)
    )
      return false;
    if (
      o.status === "scheduled" &&
      o.revisionId !== state.versions.at(-1)?.revisionId
    )
      return false;
    if (o.sessionId !== undefined) {
      if (!text(o.sessionId) || sessionIds.has(o.sessionId)) return false;
      sessionIds.add(o.sessionId);
    }
    if (o.status === "running") {
      if (active) return false;
      active = true;
    }
    if (["running", "completed", "partial"].includes(o.status)) {
      if (
        !text(o.sessionId) ||
        !Array.isArray(o.attempts) ||
        !o.attempts.length ||
        !o.attempts.every(
          (a) =>
            a &&
            text(a.entryId) &&
            isExerciseId(a.exerciseId) &&
            day.slots.some((s) => s.slotId === a.slotId),
        ) ||
        !distinct(o.attempts.map((a) => a.setId)) ||
        (o.status === "running"
          ? o.attempts.some((a) => a.outcome !== undefined)
          : o.attempts.some(
              (a) =>
                !a.outcome ||
                !["completed", "skipped", "incomplete", "unrecorded"].includes(
                  a.outcome,
                ),
            ) ||
            (o.status === "partial") !==
              o.attempts.some((a) => a.outcome !== "completed"))
      )
        return false;
    }
  }
  return true;
}

export function runningDay(state?: ProgramState) {
  const occurrence = state?.occurrences.find((o) => o.status === "running");
  const version = state?.versions.find(
    (v) => v.revisionId === occurrence?.revisionId,
  );
  const day = version?.days.find((d) => d.dayId === occurrence?.dayId);
  return occurrence && version && day
    ? { occurrence, version, day }
    : undefined;
}

export function previewOccurrence(journal: Journal) {
  const state = journal.programs;
  const run = runningDay(state);
  if (!run || !state) return;
  const { occurrence, version, day } = run;
  const attempts = occurrence.attempts!.map((attempt): Attempt => {
    const set = journal.draft
      .find((e) => e.entryId === attempt.entryId)
      ?.sets.find((s) => s.setId === attempt.setId);
    const outcome = !set
      ? "skipped"
      : set.done
        ? "completed"
        : set.seconds || set.weight || set.reps
          ? "incomplete"
          : "unrecorded";
    // A pre-arm plan reserves a total number of attempts. Bind only the
    // side explicitly recorded in this workout, never an inferred side.
    if (unassignedCurl(attempt) && set?.side && set.done)
      return { ...attempt, side: set.side, outcome };
    return { ...attempt, outcome };
  });
  const partial = attempts.some((a) => a.outcome !== "completed");
  return {
    occurrence,
    version,
    day,
    attempts,
    partial,
    dayNumber: version.days.indexOf(day) + 1,
  };
}

export function closeOccurrence(journal: Journal, session: Session) {
  const state = journal.programs;
  const preview = previewOccurrence(journal);
  if (!preview || !state) return;
  const { occurrence, version, day, attempts, partial, dayNumber } = preview;
  session.id = occurrence.sessionId;
  session.program = {
    occurrenceId: occurrence.id,
    revisionId: version.revisionId,
    dayId: day.dayId,
    name: version.name,
    version: version.version,
    dayNumber,
    partial,
  };
  journal.programs = {
    ...state,
    occurrences: state.occurrences.map((o) =>
      o === occurrence
        ? { ...o, status: partial ? "partial" : "completed", attempts }
        : o,
    ),
  };
}

export function compatibleReplacement(from: ExerciseId, to: ExerciseId) {
  return replacementDecision(from, to) === "eligible";
}
