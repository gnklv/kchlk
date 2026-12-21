import type {
  ProgramState,
  Occurrence,
  ProgramRevision,
  ProgramDay,
} from "./domain/programState";
import type { Session } from "../training/log";
import { dayReport, sessionReport } from "./sessionReport";
import { estimateDay } from "./firstWeek";
type Day = {
  occurrence: Occurrence;
  day: ProgramDay;
  version: ProgramRevision;
};
type Cycle = { key: string; number: number; name: string; days: Day[] };

// A cycle may span revisions. Only superseded schedule entries are obsolete.
export function programCycles(state: ProgramState) {
  const versions = new Map(
    state.versions.map((version) => [version.revisionId, version]),
  );
  const cycles = new Map<string, Cycle>();
  for (const occurrence of state.occurrences) {
    if (occurrence.status === "superseded") continue;
    const version = versions.get(occurrence.revisionId);
    const day = version?.days.find((d) => d.dayId === occurrence.dayId);
    if (!version || !day) continue;
    const key = JSON.stringify([version.programId, occurrence.cycle]);
    const cycle: Cycle = cycles.get(key) ?? {
      key,
      number: occurrence.cycle,
      name: version.name,
      days: [],
    };
    cycle.name = version.name;
    cycle.days.push({ occurrence, version, day });
    cycles.set(key, cycle);
  }
  for (const cycle of cycles.values()) {
    cycle.days.sort(
      (a, b) => a.version.days.indexOf(a.day) - b.version.days.indexOf(b.day),
    );
  }
  return [...cycles.values()].reverse();
}

export function weekReport(
  cycle: Cycle,
  state: ProgramState,
  sessions: readonly Session[],
) {
  const logged = new Map(sessions.map((s) => [s.id, s]));
  const credits = new Map<
    string,
    ReturnType<typeof dayReport>["credits"][number]
  >();
  let completed = 0,
    planned = 0,
    finished = 0,
    skipped = 0,
    inRange = 0,
    targeted = 0,
    extras = 0,
    replaced = 0,
    minutes = 0,
    seconds = 0,
    missingTimes = 0,
    missingResults = 0;
  const days = cycle.days.map(({ occurrence, version, day }) => {
    const final =
      occurrence.status === "completed" || occurrence.status === "partial";
    const session =
      final && occurrence.sessionId
        ? logged.get(occurrence.sessionId)
        : undefined;
    const saved =
      session && session.program?.occurrenceId === occurrence.id
        ? sessionReport(session, state)
        : undefined;
    const report = saved ?? dayReport(day);
    const duration = saved ? session?.durationSeconds : undefined;
    const estimate = estimateDay(day.slots)?.minutes ?? 0;
    if (final && !saved) missingResults++;
    if (saved) {
      finished++;
      if (duration === undefined) missingTimes++;
      else seconds += duration;
    }
    if (occurrence.status === "skipped") skipped++;
    minutes += estimate;
    completed += report.completed;
    planned += report.planned;
    extras += report.extras.reduce((sum, e) => sum + e.count, 0);
    replaced += report.replaced;
    for (const row of report.rows) {
      if (row.slot.min !== undefined) {
        targeted += row.done;
        inRange += row.inRange;
      }
    }
    for (const c of report.credits) {
      const key = c.muscle + "/" + c.kind;
      const total = credits.get(key);
      if (!total) credits.set(key, { ...c });
      else {
        total.left += c.left;
        total.right += c.right;
        total.planned += c.planned;
      }
    }
    return {
      id: occurrence.id,
      plannedDate: occurrence.plannedDate,
      status: occurrence.status,
      version: version.version,
      number: version.days.indexOf(day) + 1,
      report,
      duration,
      estimate,
      finishedAt: saved ? session?.finishedAt : undefined,
      missing: final && !saved,
    };
  });
  return {
    days,
    planned,
    completed,
    finished,
    skipped,
    inRange,
    targeted,
    extras,
    replaced,
    minutes,
    seconds,
    missingTimes,
    missingResults,
    credits: [...credits.values()],
  };
}
