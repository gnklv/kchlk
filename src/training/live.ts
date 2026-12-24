import { peer } from "./setGroups";
import { intervalAfter } from "../programs/domain/timing";
import { isWorkSet } from "./results";
import type { Entry, Journal, Session } from "./log";
import { runningDay } from "../programs/domain/programState";

export type LiveWorkout = {
  startedAt: number;
  entryId: string;
  pausedMs: number;
  pausedAt?: number;
  freeRest: number;
  rest?: { setId: string; endsAt: number };
};
export type LiveCommand =
  | { kind: "focus"; entryId: string }
  | { kind: "pause" | "resume" | "skipRest" }
  | { kind: "adjust"; seconds: -15 | 15 }
  | { kind: "freeRest"; seconds: number };

export function begin(entryId: string, now: number): LiveWorkout {
  return { entryId, startedAt: now, pausedMs: 0, freeRest: 90 };
}
function timestamp(value: number) {
  return (
    Number.isSafeInteger(value) &&
    value >= 0 &&
    Number.isFinite(new Date(value).getTime())
  );
}
function validRest(seconds: number) {
  return Number.isInteger(seconds) && seconds >= 0 && seconds <= 1800;
}
export function validLive(live: LiveWorkout | undefined, draft: Entry[]) {
  if (live === undefined) return true;
  return (
    !!live &&
    timestamp(live.startedAt) &&
    timestamp(live.pausedMs) &&
    (live.pausedAt === undefined || timestamp(live.pausedAt)) &&
    validRest(live.freeRest) &&
    draft.some((e) => e.entryId === live.entryId) &&
    (live.rest === undefined ||
      (!!live.rest &&
        timestamp(live.rest.endsAt) &&
        draft.some((e) =>
          e.sets.some((s) => s.done && s.setId === live.rest?.setId),
        )))
  );
}
export function elapsed(live: LiveWorkout, now: number) {
  return Math.max(
    0,
    Math.floor(
      ((live.pausedAt ?? now) - live.startedAt - live.pausedMs) / 1000,
    ),
  );
}
export function remaining(live: LiveWorkout, now: number) {
  return live.rest
    ? Math.max(0, Math.ceil((live.rest.endsAt - (live.pausedAt ?? now)) / 1000))
    : 0;
}
export function clock(seconds: number) {
  const parts = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) parts.unshift(Math.floor(seconds / 3600));
  return parts.map((x) => String(x).padStart(2, "0")).join(":");
}
export function nextEntry(draft: Entry[], current: string) {
  const index = draft.findIndex((e) => e.entryId === current);
  return [...draft.slice(index + 1), ...draft.slice(0, index)].find((e) =>
    e.sets.some((s) => !s.done),
  );
}
export function navigate(
  live: LiveWorkout | undefined,
  draft: Entry[],
  command: LiveCommand,
  now: number,
) {
  if (
    live?.pausedAt !== undefined &&
    command.kind !== "resume" &&
    command.kind !== "focus"
  )
    return;
  if (command.kind === "focus") {
    if (!draft.some((e) => e.entryId === command.entryId)) return;
    return live
      ? { ...live, entryId: command.entryId }
      : begin(command.entryId, now);
  }
  if (!live) return;
  const next = { ...live };
  switch (command.kind) {
    case "pause":
      next.pausedAt = now;
      break;
    case "resume": {
      if (live.pausedAt === undefined) return;
      const gap = Math.max(0, now - live.pausedAt);
      next.pausedMs += gap;
      if (live.rest)
        next.rest = { ...live.rest, endsAt: live.rest.endsAt + gap };
      delete next.pausedAt;
      break;
    }
    case "skipRest":
      delete next.rest;
      break;
    case "adjust": {
      if (!live.rest) return;
      const endsAt = Math.max(now, live.rest.endsAt) + command.seconds * 1000;
      next.rest = { ...live.rest, endsAt: Math.max(now, endsAt) };
      break;
    }
    case "freeRest":
      if (!validRest(command.seconds)) return;
      next.freeRest = command.seconds;
  }
  return next;
}
export function plannedRest(journal: Journal, setId: string) {
  const run = runningDay(journal.programs);
  const slotId = run?.occurrence.attempts?.find(
    (a) => a.setId === setId,
  )?.slotId;
  return run?.day.slots.find((s) => s.slotId === slotId)?.restSeconds;
}
// Called once per committed edit, never on a clock tick.
export function reconcile(
  journal: Journal,
  draft: Entry[],
  now: number,
  checked?: { entryId: string; setId: string },
) {
  if (!draft.length) return;
  const live = journal.live
    ? { ...journal.live }
    : checked
      ? begin(checked.entryId, now)
      : undefined;
  if (!live) return;
  if (!draft.some((e) => e.entryId === live.entryId))
    live.entryId =
      draft.find((e) => e.sets.some((s) => !s.done))?.entryId ??
      draft[0]!.entryId;
  if (
    live.rest &&
    !draft.some((e) =>
      e.sets.some((s) => s.done && s.setId === live.rest?.setId),
    )
  )
    delete live.rest;
  if (checked) {
    live.entryId = checked.entryId;
    const current = draft.find((e) => e.entryId === checked.entryId)!;
    const index = current.sets.findIndex((s) => s.setId === checked.setId);
    const set = current.sets[index];
    const partner = set && peer(draft, set);
    if (set && !set.pain && partner && !partner.set.done && !partner.set.pain) {
      live.entryId = partner.entry.entryId;
      delete live.rest;
      return live;
    }
    if (set && !set.pain && current.sets[index + 1]?.drop) {
      delete live.rest;
      return live;
    }
    if (partner?.set.done && partner.entry.sets.some((s) => !s.done))
      live.entryId = partner.entry.entryId;
    let base = index;
    while (base > 0 && current.sets[base]?.drop) base--;
    const restId = current.sets[base]?.setId ?? checked.setId;
    const moreSets = draft
      .find((e) => e.entryId === checked.entryId)
      ?.sets.some((s) => !s.done);
    const next = moreSets
      ? "set"
      : nextEntry(draft, checked.entryId)
        ? "exercise"
        : "finish";
    const seconds = intervalAfter(
      plannedRest(journal, restId) ?? live.freeRest,
      next,
    ).timerSeconds;
    if (seconds)
      live.rest = { setId: checked.setId, endsAt: now + seconds * 1000 };
    else delete live.rest;
  } else if (!draft.some((e) => e.sets.some((s) => !s.done))) delete live.rest;
  return live;
}

export function totals(session: Session) {
  const sets = session.entries.flatMap((e) => e.sets);
  const work = sets.filter(isWorkSet);
  return {
    ...(work.some((s) => s.pair)
      ? { rounds: work.filter((s) => s.pair).length / 2 }
      : {}),
    ...(work.some((s) => s.drop)
      ? { drops: work.filter((s) => s.drop).length }
      : {}),
    exercises: new Set(session.entries.map((e) => e.id)).size,
    sets: work.length,
    warmups: sets.length - work.length,
    reps: work.reduce((n, s) => n + (s.reps ?? 0), 0),
    seconds: work.reduce((n, s) => n + (s.seconds ?? 0), 0),
  };
}
