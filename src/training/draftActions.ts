import { unassignedCurl } from "../exercises/library/legacyCurl";
import {
  changeGroup,
  clearMissingPairs,
  validGroups,
  type GroupCommand,
} from "./setGroups";
import { canWarmUp, kg, type WarmupRow } from "./warmup";
import { navigate, reconcile, type LiveCommand } from "./live";
import { needsStation } from "./results";
import { respond, type AdviceCommand } from "./progress";
import { runningDay } from "../programs/domain/program";
import type { ExerciseId } from "../exercises/library";
import {
  newEntry,
  parseSet,
  readCheckedSet,
  validEffort,
  requiresSide,
  type DraftPatch,
  newSet,
  type Entry,
  type Journal,
} from "./log";

type DraftContext = {
  read: () => Journal;
  canEdit: () => boolean;
  createId: () => string;
  publish: (draft: Entry[], live: Journal["live"]) => void;
};

// Synchronous edits publish one fresh snapshot. The caller owns persistence.
export function createDraftActions({
  read,
  canEdit,
  createId,
  publish,
}: DraftContext) {
  function edit(
    change: (draft: Entry[]) => boolean,
    command?: LiveCommand,
    checked?: { entryId: string; setId: string },
  ) {
    if (!canEdit()) return false;
    const current = read();
    const draft = structuredClone(current.draft);
    if (!change(draft) || !validGroups(draft)) return false;
    const now = Date.now();
    const live = command
      ? navigate(current.live, draft, command, now)
      : reconcile(current, draft, now, checked);
    if (command && !live) return false;
    publish(draft, live);

    return true;
  }
  function control(command: LiveCommand) {
    return edit(() => true, command);
  }
  // Catalog navigation reopens an existing card. Only an explicit repeat creates a second occurrence.
  function add(id: ExerciseId) {
    const { draft, live } = read();
    const entry = draft.find((e) => e.id === id);
    if (!entry) return repeat(id);
    if (live && entry.entryId !== live.entryId)
      control({ kind: "focus", entryId: entry.entryId });
    return entry.entryId;
  }
  function repeat(id: ExerciseId) {
    const entry = newEntry(id, createId);
    return edit(
      (draft) => {
        draft.unshift(entry);
        return true;
      },
      read().live ? { kind: "focus", entryId: entry.entryId } : undefined,
    )
      ? entry.entryId
      : undefined;
  }
  function update(entryId: string, setId: string, patch: DraftPatch) {
    const checked =
      patch.done === true &&
      !read()
        .draft.find((e) => e.entryId === entryId)
        ?.sets.find((s) => s.setId === setId)?.done;
    if (checked && read().live?.pausedAt !== undefined) return;
    edit(
      (draft) => {
        const entry = draft.find((e) => e.entryId === entryId);
        const set = entry?.sets.find((s) => s.setId === setId);
        if (!entry || !set) return false;
        // Only editable fields can cross the event boundary.
        if (set.seconds !== undefined) {
          if (patch.seconds !== undefined) set.seconds = patch.seconds;
        } else {
          if (patch.weight !== undefined) set.weight = patch.weight;
          if (patch.reps !== undefined) set.reps = patch.reps;
        }
        if (patch.side !== undefined || patch.warmup) {
          const planned = runningDay(
            read().programs,
          )?.occurrence.attempts?.find((a) => a.setId === setId);
          if (planned && (patch.warmup || !unassignedCurl(planned)))
            return false;
        }
        if (patch.side !== undefined && requiresSide(entry.id))
          set.side = patch.side;
        if ("rir" in patch) set.rir = patch.rir;
        if ("pain" in patch) set.pain = patch.pain;
        if ("warmup" in patch) set.warmup = patch.warmup;
        if (!validEffort(set)) return false;
        const alreadyDone = set.done;
        if (patch.done !== undefined) set.done = patch.done;
        return (
          !set.done ||
          !!(alreadyDone ? readCheckedSet : parseSet)(entry.id, set)
        );
      },
      undefined,
      checked ? { entryId, setId } : undefined,
    );
  }
  function advise(entryId: string, command: AdviceCommand) {
    return edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (!entry) return false;
      if ("station" in command) {
        if (
          !needsStation(entry.id) ||
          command.station.length > 48 ||
          entry.sets.some((s) => s.done) ||
          entry.decision
        )
          return false;
        entry.station = command.station;
        return true;
      }
      return respond(read(), entry, command);
    });
  }
  function warmup(
    entryId: string,
    rows: readonly WarmupRow[],
    firstWeight?: number,
  ) {
    return edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (
        !entry ||
        !canWarmUp(entry) ||
        read().live?.pausedAt !== undefined ||
        !rows.length ||
        rows.length > 3 ||
        rows.some(
          (r, i) =>
            !kg(String(r.weight)) ||
            !Number.isInteger(r.reps) ||
            r.reps < 1 ||
            r.reps > 100 ||
            (i > 0 && r.weight <= rows[i - 1]!.weight),
        )
      )
        return false;
      const work = kg(entry.sets[0]?.weight ?? "");
      if (work && rows.at(-1)!.weight >= work) return false;
      if (firstWeight !== undefined) {
        const first = entry.sets[0]!;
        if (
          first.weight !== "" ||
          !kg(String(firstWeight)) ||
          firstWeight <= rows.at(-1)!.weight
        )
          return false;
        first.weight = String(firstWeight);
      }
      const sides = requiresSide(entry.id)
        ? (["left", "right"] as const)
        : [undefined];
      const sets = rows.flatMap((r) =>
        sides.map((side) => ({
          setId: createId(),
          done: false,
          warmup: true,
          weight: String(r.weight),
          reps: String(r.reps),
          ...(side ? { side } : {}),
        })),
      );
      entry.sets.unshift(...sets);
      return true;
    });
  }
  function group(entryId: string, command: GroupCommand) {
    if (read().live?.pausedAt !== undefined) return false;
    return edit((draft) => changeGroup(draft, entryId, command, createId));
  }
  function append(entryId: string) {
    edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (!entry) return false;
      entry.sets.push(newSet(entry.id, createId()));
      return true;
    });
  }
  function remove(entryId: string, setId: string) {
    edit((draft) => {
      const entry = draft.find((e) => e.entryId === entryId);
      if (!entry) return false;
      const index = entry.sets.findIndex((s) => s.setId === setId);
      if (index < 0) return false;
      entry.sets.splice(index, 1);
      if (entry.sets[index]?.drop) delete entry.sets[index]!.drop;
      clearMissingPairs(draft);
      if (!entry.sets.length) draft.splice(draft.indexOf(entry), 1);
      return true;
    });
  }
  return {
    group,
    add,
    repeat,
    update,
    append,
    warmup,
    advise,
    control,
    remove,
  };
}
