import { manifests, type ExerciseId } from "../../exercises/library";
import { localDate, shiftDate } from "./calendar";
import { mismatch, samples, type Sample } from "../../training/exerciseHistory";
import { reassessDays } from "../../training/progression";
import { symmetricSets } from "../../training/results";
import { painFlags } from "../../training/painFlags";
import type { Entry, Session } from "../../training/log";
import type { ProgramState, SlotInput } from "./programState";

// Experimental preview rules. No inferred answers or automatic prescription changes.
export const feedbackPolicy = {
  highEffort: 8,
  lowReadiness: 2,
  days: reassessDays,
} as const;
const date = (s: Sample) => localDate(new Date(s.time));
function recent(sample: Sample, today: string) {
  const day = date(sample);
  return (
    sample.time <= Date.now() &&
    day <= today &&
    day > shiftDate(today, -feedbackPolicy.days)
  );
}
export function starterHistory(
  sessions: readonly Session[],
  programs: ProgramState | undefined,
  today: string,
  draft: readonly Entry[] = [],
) {
  const ordered = [...sessions].sort((a, b) => b.finishedAt - a.finishedAt);
  const pain = painFlags(ordered, draft);
  const start = shiftDate(today, -feedbackPolicy.days);
  const journal = {
    programs,
    sessions: ordered.filter((s) => localDate(new Date(s.finishedAt)) > start),
  };
  const cache = new Map<ExerciseId, Sample[]>();
  function history(id: ExerciseId) {
    const existing = cache.get(id);
    if (existing) return existing;
    const rows = samples(journal, id);
    cache.set(id, rows);
    return rows;
  }
  function familiar(id: ExerciseId) {
    const days = new Set<string>();
    for (const row of history(id)) {
      if (
        recent(row, today) &&
        !row.problem &&
        !row.pain &&
        row.knownBasis &&
        symmetricSets(id, row.sets)
      )
        days.add(date(row));
      if (days.size >= 2) return true;
    }
    return false;
  }
  // Familiarity alone says nothing about the number of repeatable reps.
  function demonstrated(id: ExerciseId, sets: number, reserve: number) {
    const [latest, prior] = history(id);
    if (
      !latest ||
      !prior ||
      date(latest) === date(prior) ||
      mismatch(latest, prior) ||
      [latest, prior].some(
        (row) =>
          !recent(row, today) ||
          row.pain ||
          !row.knownBasis ||
          (symmetricSets(id, row.sets) ?? 0) < sets,
      )
    )
      return;
    const attempts = [...latest.sets, ...prior.sets];
    if (
      attempts.some(
        (set) =>
          set.pain !== false ||
          (set.seconds === undefined && (set.rir ?? -1) < reserve),
      )
    )
      return;
    return Math.min(...attempts.map((set) => set.seconds ?? set.reps));
  }
  return { pain, history, familiar, demonstrated };
}

export type VolumeEvidence = {
  date: string;
  rir: number;
  exertion?: number;
  readiness?: number;
}[];
export function volumeEvidence(
  slot: SlotInput,
  current: Sample | undefined,
  prior: Sample | undefined,
  today: string,
): VolumeEvidence | undefined {
  const { sets, targetRir, min, max, exerciseId } = slot;
  const def = manifests[exerciseId];
  if (
    !current ||
    !prior ||
    !targetRir ||
    !min ||
    !max ||
    sets < 2 ||
    def.sideBasis ||
    def.load === "duration" ||
    def.load === "bodyweight" ||
    def.load === "assistance" ||
    date(current) <= date(prior) ||
    mismatch(current, prior)
  )
    return;
  const pair = [prior, current];
  const weight = current.sets[0]?.weight;
  if (
    !weight ||
    !pair.every(
      (row) =>
        recent(row, today) &&
        row.knownBasis &&
        (!row.slot ||
          (row.slot.targetRir === targetRir &&
            row.slot.sets === sets &&
            row.slot.min === min &&
            row.slot.max === max &&
            row.slot.restSeconds === slot.restSeconds)) &&
        !row.pain &&
        row.sets.length === sets &&
        row.sets.every(
          (set) =>
            set.pain === false &&
            set.rir !== undefined &&
            set.weight === weight &&
            set.reps !== undefined &&
            set.reps >= min &&
            set.reps <= max,
        ) &&
        row.sets.at(-1)!.rir! < targetRir,
    )
  )
    return;
  const hard = pair.every(
    (row) =>
      row.exertion !== undefined && row.exertion >= feedbackPolicy.highEffort,
  );
  const low = pair.every(
    (row) =>
      row.readiness !== undefined &&
      row.readiness <= feedbackPolicy.lowReadiness,
  );
  if (!hard && !low) return;
  return pair.map((row) => ({
    date: date(row),
    rir: row.sets.at(-1)!.rir!,
    exertion: hard ? row.exertion : undefined,
    readiness: low ? row.readiness : undefined,
  }));
}
