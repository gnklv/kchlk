import { legacyCurlSlot } from "../../exercises/library/legacyCurl";
import { clearMissingPairs } from "../../training/setGroups";
import { reducedSlots } from "./trainingBlock";
import { suggestDates } from "./autoSchedule";
import { localDate } from "./calendar";
export * from "./programState";
import { fromWeek } from "./fromWeek";
import type {
  ProgramCommand,
  ProgramRevision,
  ProgramState,
  Occurrence,
  Attempt,
} from "./programState";
import {
  validInput,
  validPrograms,
  compatibleReplacement,
} from "./programState";
import { manifests, isExerciseId } from "../../exercises/library";
import { newSet, type Journal, type Entry } from "../../training/log";

function schedule(
  state: ProgramState,
  version: ProgramRevision,
  cycle: number,
  allocate: () => string,
) {
  const revisions = new Set(
    state.versions
      .filter((v) => v.programId === version.programId)
      .map((v) => v.revisionId),
  );
  const started = new Set<string>();
  const dates = new Map<string, NonNullable<Occurrence["plannedDate"]>>();
  for (const o of state.occurrences) {
    if (o.status === "scheduled") {
      if (o.plannedDate && o.cycle === cycle && revisions.has(o.revisionId))
        dates.set(o.dayId, o.plannedDate);
      o.status = "superseded";
    } else if (
      o.status !== "superseded" &&
      o.cycle === cycle &&
      revisions.has(o.revisionId)
    )
      started.add(o.dayId);
  }
  for (const day of version.days) {
    if (!started.has(day.dayId))
      state.occurrences.push({
        id: allocate(),
        dayId: day.dayId,
        revisionId: version.revisionId,
        cycle,
        status: "scheduled",
        ...(dates.has(day.dayId) ? { plannedDate: dates.get(day.dayId) } : {}),
      });
  }
}

function materialize(
  version: ProgramRevision,
  o: Occurrence,
  allocate: () => string,
) {
  const day = version.days.find((d) => d.dayId === o.dayId);
  if (!day) return;
  const draft: Entry[] = [];
  const attempts: Attempt[] = [];
  for (const slot of day.slots) {
    const id = slot.exerciseId;
    if (
      !isExerciseId(id) ||
      manifests[id].load !== slot.load ||
      (manifests[id].sideBasis !== slot.sideBasis && !legacyCurlSlot(slot))
    )
      return;
    const entry: Entry = { id, entryId: allocate(), sets: [] };
    const sides = slot.sideBasis ? (["left", "right"] as const) : [undefined];
    for (let i = 0; i < slot.sets; i++)
      for (const side of sides) {
        const set = newSet(id, allocate());
        if (side) set.side = side;
        entry.sets.push(set);
        attempts.push({
          exerciseId: id,
          entryId: entry.entryId,
          slotId: slot.slotId,
          setId: set.setId,
          side,
        });
      }
    draft.push(entry);
  }
  o.status = "running";
  o.sessionId = allocate();
  o.attempts = attempts;
  return draft;
}

// The confirmation and the transaction must describe the same pending work.
export function replacementPlan(entry: Entry, occurrence: Occurrence) {
  const attempts = new Map(
    occurrence.attempts
      ?.filter((a) => a.entryId === entry.entryId)
      .map((a) => [a.setId, a]),
  );
  const remaining: Attempt[] = [];
  let warmups = 0,
    drops = 0,
    paired = false;
  let plannedBase = false;
  const keep = entry.sets.filter((set) => {
    const attempt = attempts.get(set.setId);
    if (!set.drop) plannedBase = !!attempt;
    if (set.done) return true;
    if (attempt) {
      remaining.push(attempt);
      if (set.pair) paired = true;
      return false;
    }
    if (set.warmup) {
      warmups++;
      return false;
    }
    if (set.drop && plannedBase) {
      drops++;
      return false;
    }
    // Independently added work still belongs to the original exercise.
    return true;
  });
  return { keep, remaining, warmups, drops, paired };
}

function replaceToday(
  draft: Entry[],
  o: Occurrence,
  command: Extract<ProgramCommand, { kind: "replace" }>,
  allocate: () => string,
) {
  const entry = draft.find((e) => e.entryId === command.entryId);
  const id = command.exerciseId;
  if (!entry || !isExerciseId(id) || !compatibleReplacement(entry.id, id))
    return false;
  const { keep, remaining } = replacementPlan(entry, o);
  if (!remaining.length) return false;
  const replacement: Entry = { entryId: allocate(), id, sets: [] };
  for (const target of remaining) {
    const next = newSet(id, allocate());
    if (target.side) next.side = target.side;
    replacement.sets.push(next);
    Object.assign(target, {
      exerciseId: id,
      entryId: replacement.entryId,
      setId: next.setId,
    });
  }
  const index = draft.indexOf(entry);
  entry.sets = keep;
  if (keep.length) draft.splice(index + 1, 0, replacement);
  else draft[index] = replacement;
  clearMissingPairs(draft);
  return true;
}

export function applyProgram(
  journal: Journal,
  command: ProgramCommand,
  allocate: () => string,
  now: number,
): Journal | undefined {
  const state: ProgramState = structuredClone(
    journal.programs ?? { versions: [], occurrences: [] },
  );
  let draft = structuredClone(journal.draft);
  const current = state.versions.at(-1);
  const cycle = state.occurrences.at(-1)?.cycle ?? 1;
  if (command.kind === "accept") {
    const input = fromWeek(command.name, command.week);
    if (!input) return;
    const accepted = applyProgram(
      journal,
      { kind: "save", input },
      allocate,
      now,
    );
    if (accepted?.programs)
      accepted.programs.versions.at(-1)!.preview = structuredClone(
        command.week,
      );
    return accepted;
  }
  // Create the new revision and its next cycle together, with no intermediate dates.
  if (
    command.kind === "advance" &&
    (!current ||
      current.revisionId !== command.baseId ||
      cycle !== command.cycle ||
      draft.length ||
      journal.live ||
      state.occurrences.some(
        (o) => o.status === "scheduled" || o.status === "running",
      ))
  )
    return;
  if (command.kind === "save" || command.kind === "advance") {
    const { input, baseId } = command;
    if (
      !validInput(input) ||
      (baseId !== undefined && current?.revisionId !== baseId)
    )
      return;
    const base = baseId ? current : undefined;
    if (
      command.kind === "advance" &&
      command.deload &&
      (!base || !reducedSlots(base, input))
    )
      return;
    const block =
      input.blockWeeks !== undefined
        ? { weeks: input.blockWeeks, start: localDate(new Date(now)) }
        : base?.block;
    const version: ProgramRevision = {
      ...(block ? { block: { ...block } } : {}),
      ...(command.kind === "advance" && command.deload ? { deload: true } : {}),
      revisionId: allocate(),
      programId: base?.programId ?? allocate(),
      version: (base?.version ?? 0) + 1,
      parentId: base?.revisionId,
      name: input.name.trim(),
      createdAt: now,
      days: input.days.map((day) => ({
        dayId: base && day.dayId ? day.dayId : allocate(),
        slots: day.slots.map((source) => {
          const {
            exerciseId,
            slotId,
            sets,
            min,
            max,
            restSeconds,
            targetRir,
            credits,
          } = source;
          const { load } = manifests[exerciseId];
          // Restores and cycle previews carry a saved measurement basis.
          // A new or explicitly edited slot uses the current manifest.
          const sideBasis = legacyCurlSlot(source)
            ? undefined
            : manifests[exerciseId].sideBasis;
          return {
            ...(source.pinned ? { pinned: true as const } : {}),
            ...(credits && Object.keys(credits).length
              ? { credits: { ...credits } }
              : {}),
            slotId: base && slotId ? slotId : allocate(),
            exerciseId,
            sets,
            min,
            max,
            targetRir,
            restSeconds,
            load,
            sideBasis,
          };
        }),
      })),
    };
    // Editing the active revision does not start another cycle.
    if (!base || command.kind === "advance")
      state.currentCycleCreatedOn = localDate(new Date(now));
    state.versions.push(version);
    schedule(
      state,
      version,
      command.kind === "advance" ? cycle + 1 : base ? cycle : 1,
      allocate,
    );
  } else if (command.kind === "autoSchedule") {
    const dates = suggestDates(
      state,
      journal.sessions,
      localDate(new Date(now)),
      command.options,
    );
    if (
      !dates.length ||
      dates.length !== command.preview.length ||
      dates.some((item, i) => {
        const old = command.preview[i];
        return (
          item.id !== old?.id ||
          item.date !== old.date ||
          item.previous !== old.previous
        );
      })
    )
      return;
    for (const { id, date, previous } of dates) {
      const item = state.occurrences.find((o) => o.id === id)!;
      item.plannedDate = {
        date,
        zone: previous === date ? item.plannedDate!.zone : command.zone,
        weekdays: [...command.options.weekdays].sort((a, b) => a - b),
      };
    }
  } else if (command.kind === "repeat") {
    if (
      !current ||
      current.revisionId !== command.revisionId ||
      state.occurrences.some(
        (o) => o.status === "running" || o.status === "scheduled",
      )
    )
      return;
    state.currentCycleCreatedOn = localDate(new Date(now));
    schedule(state, current, cycle + 1, allocate);
  } else {
    const o = state.occurrences.find((o) => o.id === command.occurrenceId);
    if (!o) return;
    if (command.kind === "replace") {
      if (o.status !== "running" || !replaceToday(draft, o, command, allocate))
        return;
    } else if (command.kind === "cancel") {
      if (o.status !== "running") return;
      o.status = "skipped";
      draft = [];
    } else {
      if (
        o.status !== "scheduled" ||
        !current ||
        o.revisionId !== current.revisionId
      )
        return;
      if (command.kind === "reschedule") {
        if (command.plannedDate === null) delete o.plannedDate;
        else o.plannedDate = { ...command.plannedDate };
      } else if (command.kind === "skip") o.status = "skipped";
      else {
        if (
          draft.length ||
          state.occurrences.some((item) => item.status === "running")
        )
          return;
        const entries = materialize(current, o, allocate);
        if (!entries) return;
        draft = entries;
      }
    }
  }
  if (!validPrograms(state)) return;
  const next = { ...journal, programs: state, draft };
  if (!draft.length) {
    delete next.readiness;
    delete next.note;
  }
  return next;
}
