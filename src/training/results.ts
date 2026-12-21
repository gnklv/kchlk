import { singleArmCurl } from "../exercises/library/legacyCurl";
import { isExerciseId, manifests, type ExerciseId } from "../exercises/library";
import type { Session } from "./log";
type RecordedEntry = Session["entries"][number];
type RecordedSet = RecordedEntry["sets"][number];

export function isWorkSet(set: { warmup?: boolean }) {
  return !set.warmup;
}

export function basis(id: ExerciseId) {
  const m = manifests[id];
  return [m.load, m.sideBasis ?? "both", m.planning?.revision ?? 1].join("/");
}
export function addedWeight(id: string) {
  return isExerciseId(id) && manifests[id].load === "addedWeight";
}
export function validWeight(id: ExerciseId, value: string) {
  const kg = Number(value.replace(",", "."));
  return (
    /^\d+([.,]\d+)?$/.test(value) &&
    Number.isFinite(kg) &&
    (!addedWeight(id) || kg > 0)
  );
}
export function needsStation(id: ExerciseId) {
  return ["machine", "cable"].includes(manifests[id].gear);
}

export function measurementBasis(id: ExerciseId, saved?: string) {
  if (id === singleArmCurl && saved === "perDumbbell/both/1") return "legacy";
  return saved === undefined
    ? "legacy"
    : saved === basis(id)
      ? "current"
      : "changed";
}
export function stationLabel(value?: string) {
  return value?.trim() || undefined;
}

function missingSide(id: ExerciseId, set: RecordedSet) {
  return manifests[id].sideBasis !== undefined && !set.side;
}

// Inspect the complete entry before filtering. Even a warm-up can report pain.
export function readResult(entry: RecordedEntry) {
  const { id } = entry;
  if (!isExerciseId(id)) return;
  const station = stationLabel(entry.station);
  const work = entry.sets.filter(isWorkSet);
  return {
    id,
    entryId: entry.entryId,
    gym: needsStation(id) ? entry.gym : undefined,
    station,
    work,
    basis: measurementBasis(id, entry.basis),
    missingStation: needsStation(id) && !station,
    missingSide: work.some((set) => missingSide(id, set)),
    pain: entry.sets.some((set) => set.pain),
  };
}

// Count attributable work even if the whole entry cannot support progression.
export function* countedSets(session: Session, only?: ExerciseId) {
  for (const entry of session.entries) {
    if (only && entry.id !== only) continue;
    const result = readResult(entry);
    if (!result || result.basis === "changed") continue;
    for (const set of result.work) {
      if (missingSide(result.id, set)) continue;
      yield {
        id: result.id,
        station: result.station,
        gym: result.gym,
        set,
        canRecord: !result.missingStation && !set.pain,
      };
    }
  }
}

// A program prescribes the same number of sets on both sides.
export function symmetricSets(id: ExerciseId, work: readonly RecordedSet[]) {
  if (!manifests[id].sideBasis) return work.length;
  const left = work.filter((s) => s.side === "left").length;
  const right = work.filter((s) => s.side === "right").length;
  return left === right && left + right === work.length ? left : undefined;
}
