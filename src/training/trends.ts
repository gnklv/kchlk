import type { GymRef } from "../profile/gyms";
import type { MuscleId } from "../exercises/domain/muscleRoles";
import type { ExerciseId } from "../exercises/library";
import { localDate, shiftDate } from "../programs/domain/calendar";
import { loggedSets } from "../programs/domain/recovery";
import {
  assisted,
  repsOnly,
  timed,
  type Journal,
  type Session,
  type SetSide,
} from "./log";
import { needsStation } from "./results";

type Sample = {
  date: string;
  at: number;
  id: ExerciseId;
  set: Session["entries"][number]["sets"][number];
};
export type Track = {
  exercise?: ExerciseId;
  muscle?: MuscleId;
  side?: SetSide;
  gym?: GymRef;
  station?: string;
  samples: Sample[];
};
export type Metric =
  "sets" | "reps" | "weight" | "seconds" | "assistance" | "volume" | "estimate";
export function tracks(journal: Pick<Journal, "sessions" | "programs">) {
  const exercises = new Map<string, Track>(),
    muscles = new Map<MuscleId, Sample[]>();
  for (const session of journal.sessions) {
    const date = localDate(new Date(session.finishedAt));
    for (const { id, gym, station, set, targets } of loggedSets(
      session,
      journal.programs,
    )) {
      const key = JSON.stringify([id, set.side, station, gym?.id]);
      const sample = { date, at: session.finishedAt, id, set };
      let track = exercises.get(key);
      if (!track) {
        track = {
          exercise: id,
          gym,
          station,
          side: set.side,
          samples: [],
        };
        exercises.set(key, track);
      }
      track.samples.push(sample);
      for (const m of targets) {
        const list = muscles.get(m) ?? [];
        list.push(sample);
        muscles.set(m, list);
      }
    }
  }
  const regions: Track[] = [];
  for (const [muscle, samples] of muscles) {
    if (!samples.some((s) => s.set.side)) regions.push({ muscle, samples });
    else
      for (const side of ["left", "right"] as const) {
        const matching = samples.filter(
          (s) => !s.set.side || s.set.side === side,
        );
        if (matching.length) regions.push({ muscle, side, samples: matching });
      }
  }
  return { exercise: [...exercises.values()], muscle: regions };
}
export function metrics(track: Track): Metric[] {
  const id = track.exercise;
  if (!id) return ["sets"];
  if (timed(id)) return ["seconds", "sets"];
  if (repsOnly(id)) return ["reps", "sets"];
  if (needsStation(id) && !track.station) return ["sets", "reps"];
  if (assisted(id)) return ["assistance", "sets", "reps"];
  const options: Metric[] = ["weight", "sets", "reps", "volume"];
  if (
    [
      "barbellBenchPress",
      "barbellSquat",
      "conventionalBarbellDeadlift",
    ].includes(id)
  )
    options.push("estimate");
  return options;
}
function measure({ set }: Sample, metric: Metric) {
  switch (metric) {
    case "sets":
      return 1;
    case "reps":
      return set.reps;
    case "seconds":
      return set.seconds;
    case "weight":
      return set.weight;
    case "assistance":
      return set.assistanceKg;
    case "volume":
      return set.weight === undefined ? undefined : set.weight * set.reps;
    case "estimate":
      if (
        set.weight &&
        set.rir === 0 &&
        set.reps >= 2 &&
        set.reps <= 10 &&
        !set.pain
      )
        return set.weight * (1 + set.reps / 30);
  }
}
type Point = Sample & { value: number };
function aggregate(values: readonly number[], metric: Metric) {
  if (!values.length) return undefined;
  return values.reduce((a, b) =>
    metric === "assistance"
      ? Math.min(a, b)
      : metric === "weight" || metric === "estimate" || metric === "seconds"
        ? Math.max(a, b)
        : a + b,
  );
}
function weeklyBuckets<T>(end: string, count: number) {
  const start = shiftDate(end, 1 - count * 7),
    before = shiftDate(start, -count * 7);
  const buckets = Array.from({ length: count * 2 }, (_, i) => ({
    from: shiftDate(before, 7 * i),
    points: [] as T[],
  }));
  const days = new Map(
    buckets.flatMap((bucket) =>
      Array.from(
        { length: 7 },
        (_, i) => [shiftDate(bucket.from, i), bucket] as const,
      ),
    ),
  );
  return { start, before, buckets, days };
}

export function trend(
  track: Track,
  metric: Metric,
  end: string,
  count: number,
) {
  const { start, before, buckets, days } = weeklyBuckets<Point>(end, count);
  if (metrics(track).includes(metric))
    for (const sample of track.samples) {
      const bucket = days.get(sample.date);
      if (!bucket) continue;
      const value = measure(sample, metric);
      if (value !== undefined && Number.isFinite(value))
        bucket.points.push({ ...sample, value });
    }
  const weeks = buckets.map((b) => ({
    ...b,
    value: aggregate(
      b.points.map((p) => p.value),
      metric,
    ),
  }));
  function period(offset: number) {
    const rows = weeks.slice(offset, offset + count);
    return {
      weeks: rows,
      value: aggregate(
        rows.flatMap((r) => r.value ?? []),
        metric,
      ),
    };
  }
  return { start, end, before, current: period(count), previous: period(0) };
}

function average(sessions: readonly Session[], key: "readiness" | "exertion") {
  let sum = 0,
    count = 0;
  for (const session of sessions) {
    const value = session[key];
    if (value === undefined) continue;
    sum += value;
    count++;
  }
  return { count, mean: count ? sum / count : undefined };
}

function ratings(sessions: readonly Session[]) {
  return {
    total: sessions.length,
    readiness: average(sessions, "readiness"),
    exertion: average(sessions, "exertion"),
  };
}

// Each session contributes once per answered question, regardless of set count.
export function ratingTrend(
  sessions: readonly Session[],
  end: string,
  count: number,
) {
  const { start, before, buckets, days } = weeklyBuckets<Session>(end, count);
  let older = false;
  for (const session of sessions) {
    const day = localDate(new Date(session.finishedAt));
    if (day < start) older = true;
    days.get(day)?.points.push(session);
  }
  const weeks = buckets.slice(count).map(({ from, points }) => ({
    from,
    sessions: points.sort((a, b) => b.finishedAt - a.finishedAt),
    ...ratings(points),
  }));
  return {
    start,
    before,
    end,
    older,
    weeks,
    current: ratings(weeks.flatMap((w) => w.sessions)),
    previous: ratings(buckets.slice(0, count).flatMap((w) => w.points)),
  };
}
