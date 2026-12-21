import { isExerciseId, type ExerciseId } from "../exercises/library";
import { repsOnly, requiresSide, type Session } from "./log";
import { basis, needsStation } from "./progress";

type Metric = "weight" | "reps" | "hold" | "assistance";
export type PersonalRecord = {
  id: ExerciseId;
  station?: string;
  at: number;
  set: Session["entries"][number]["sets"][number];
  metric: Metric;
  value: number;
  previous?: number;
};

function better(a: PersonalRecord, b: PersonalRecord) {
  return a.metric === "assistance" ? a.value < b.value : a.value > b.value;
}

// Resolve repeated entries within a workout before comparing with earlier days.
export function personalRecords(
  sessions: readonly Session[],
  only?: ExerciseId,
) {
  const best = new Map<string, PersonalRecord>();
  const improvements = new Map<string, PersonalRecord[]>();
  const ordered = [...sessions]
    .reverse()
    .sort((a, b) => a.finishedAt - b.finishedAt);
  for (const session of ordered) {
    const local = new Map<string, PersonalRecord>();
    for (const entry of session.entries) {
      const { id } = entry;
      if (!isExerciseId(id) || (only && id !== only)) continue;
      const station = entry.station?.trim();
      if (
        (needsStation(id) && !station) ||
        (entry.basis !== undefined && entry.basis !== basis(id))
      )
        continue;
      for (const set of entry.sets) {
        if (set.warmup || set.pain || (requiresSide(id) && !set.side)) continue;
        const track = (metric: Metric, value: number, load?: number) => {
          const key = JSON.stringify([id, station, set.side, metric, load]);
          const candidate = {
            id,
            station,
            at: session.finishedAt,
            set,
            metric,
            value,
          };
          const current = local.get(key);
          if (
            !current ||
            better(candidate, current) ||
            (value === current.value &&
              (set.reps ?? 0) > (current.set.reps ?? 0))
          )
            local.set(key, candidate);
        };
        if (set.seconds !== undefined) track("hold", set.seconds);
        else if (repsOnly(id)) track("reps", set.reps);
        else if (set.assistanceKg !== undefined) {
          track("assistance", set.assistanceKg);
          track("reps", set.reps, set.assistanceKg);
        } else {
          if (set.weight > 0) track("weight", set.weight);
          track("reps", set.reps, set.weight);
        }
      }
    }
    for (const [key, record] of local) {
      const prior = best.get(key);
      if (prior && !better(record, prior)) continue;
      if (prior) {
        record.previous = prior.value;
        const list = improvements.get(record.set.setId) ?? [];
        list.push(record);
        improvements.set(record.set.setId, list);
      }
      best.set(key, record);
    }
  }
  return {
    best: [...best.values()].sort(
      (a, b) =>
        Number(a.metric === "reps") - Number(b.metric === "reps") ||
        b.at - a.at,
    ),
    improvements,
  };
}
