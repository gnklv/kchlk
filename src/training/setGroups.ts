import { singleArmCurl } from "../exercises/library/legacyCurl";
import { manifests, isExerciseId } from "../exercises/library";
import type { DraftSet, Entry } from "./log";

export type SetGroup = { pair?: string; drop?: true };
export type GroupCommand =
  | { kind: "pair"; partner: string }
  | { kind: "split" }
  | { kind: "detach"; setId: string }
  | { kind: "drop"; after: string };
type GroupSet = SetGroup & {
  setId?: string;
  warmup?: boolean;
  weight?: string | number;
  done?: boolean;
};
type GroupEntry = { id: string; sets: GroupSet[] };
export function grouped(set: SetGroup) {
  return !!(set.pair || set.drop);
}
export function peer(draft: readonly Entry[], set: DraftSet) {
  if (!set.pair) return;
  for (const entry of draft) {
    const other = entry.sets.find((s) => s.setId === set.pair);
    if (other && other.pair === set.setId) return { entry, set: other };
  }
}
export function clearMissingPairs(entries: GroupEntry[]) {
  const ids = new Set(entries.flatMap((e) => e.sets.map((s) => s.setId)));
  for (const entry of entries)
    for (const s of entry.sets) if (s.pair && !ids.has(s.pair)) delete s.pair;
}
function load(s: GroupSet) {
  return typeof s.weight === "number"
    ? s.weight
    : Number(s.weight?.replace(",", "."));
}
export function lowerLoad(previous: GroupSet | undefined, set: GroupSet) {
  return (
    !!previous &&
    previous.done !== false &&
    load(set) > 0 &&
    load(set) < load(previous)
  );
}
export function validGroups(entries: GroupEntry[]) {
  const byId = new Map(
    entries.flatMap((entry) =>
      entry.sets.map((s) => [s.setId, { entry, s }] as const),
    ),
  );
  return entries.every((entry) =>
    entry.sets.every((s, i) => {
      if (s.pair === undefined && s.drop === undefined) return true;
      if (s.warmup || !s.setId) return false;
      // Older curls could be grouped. New pairs and drops still go through
      // available() and allowsDrop(), which reject per-side movements.
      if (
        entry.id !== singleArmCurl &&
        isExerciseId(entry.id) &&
        manifests[entry.id].sideBasis
      )
        return false;
      if (s.pair !== undefined) {
        const other = byId.get(s.pair);
        return (
          typeof s.pair === "string" &&
          s.drop === undefined &&
          !!other &&
          other.entry.id !== entry.id &&
          other.s.pair === s.setId
        );
      }
      const prev = entry.sets[i - 1];
      return (
        s.drop === true &&
        !!prev &&
        !prev.warmup &&
        !prev.pair &&
        (entry.id === singleArmCurl ||
          !isExerciseId(entry.id) ||
          allowsDrop(entry.id)) &&
        (s.done === false || lowerLoad(prev, s))
      );
    }),
  );
}
function allowsDrop(id: Entry["id"]) {
  const m = manifests[id];
  return (
    !m.sideBasis &&
    ["totalBarbell", "perDumbbell", "stack", "plates"].includes(m.load)
  );
}
export function dropTargets(entry: Entry) {
  if (!allowsDrop(entry.id) || entry.sets.some((s) => s.pain)) return [];
  return entry.sets.filter(
    (s, i) => !s.done && !s.warmup && !s.pair && !entry.sets[i + 1]?.drop,
  );
}
function available(draft: Entry[], entry: Entry) {
  return (
    !manifests[entry.id].sideBasis &&
    !entry.sets.some(
      (s) =>
        s.pain ||
        (!s.done && (s.warmup || grouped(s))) ||
        (s.pair && !peer(draft, s)?.set.done),
    ) &&
    entry.sets.some((s) => !s.done)
  );
}
export function partners(draft: Entry[], entry: Entry) {
  if (!available(draft, entry)) return [];
  return draft.filter((e) => e.id !== entry.id && available(draft, e));
}
export function changeGroup(
  draft: Entry[],
  entryId: string,
  command: GroupCommand,
  allocate: () => string,
) {
  const entry = draft.find((e) => e.entryId === entryId);
  if (!entry) return false;
  if (command.kind === "detach") {
    const set = entry.sets.find((s) => s.setId === command.setId);
    if (!set?.drop || set.done) return false;
    delete set.drop;
    return true;
  }
  if (command.kind === "drop") {
    const after = dropTargets(entry).find((s) => s.setId === command.after);
    if (!after) return false;
    entry.sets.splice(entry.sets.indexOf(after) + 1, 0, {
      setId: allocate(),
      weight: "",
      reps: "",
      drop: true,
      done: false,
    });
    return true;
  }
  if (command.kind === "split") {
    let changed = false;
    for (const s of entry.sets) {
      const other = peer(draft, s);
      if (other && (!s.done || !other.set.done)) {
        delete other.set.pair;
        delete s.pair;
        changed = true;
      }
    }
    return changed;
  }
  const partner = partners(draft, entry).find(
    (e) => e.entryId === command.partner,
  );
  if (!partner) return false;
  const work = partner.sets.filter((s) => !s.done);
  entry.sets
    .filter((s) => !s.done)
    .forEach((s, i) => {
      const other = work[i];
      if (other) {
        s.pair = other.setId;
        other.pair = s.setId;
      }
    });
  return true;
}
