import { localDate, shiftDate } from "./calendar";
import type { MuscleId } from "../../exercises/domain/muscleRoles";
import {
  isExerciseId,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import type { Session, SetSide } from "../../training/log";
import { sessionReport } from "../sessionReport";
import type { ProgramState, SlotInput } from "./programState";

// Scheduling heuristics, not measurements of physiological readiness.
export const recoveryPolicy = { volume: 8, hardSets: 3, maxRir: 1 } as const;
export type Work = { sets: number; hard: number; rated: number };
type Sides = Record<SetSide, Work>;
export type DailyLoad = Map<MuscleId, Sides>;
const empty = (): Work => ({ sets: 0, hard: 0, rated: 0 });
export function extraRest(work: Work) {
  return (
    work.sets >= recoveryPolicy.volume || work.hard >= recoveryPolicy.hardSets
  );
}

// Never add opposite sides together, or combine volume from one with effort from the other.
export function limitingSide({ left, right }: Sides): Work {
  if (extraRest(left) !== extraRest(right))
    return extraRest(left) ? left : right;
  if (left.sets !== right.sets) return left.sets > right.sets ? left : right;
  return left.hard >= right.hard ? left : right;
}
function add(
  load: DailyLoad,
  id: ExerciseId,
  credits: SlotInput["credits"],
  count: number,
  rir?: number,
  side?: SetSide,
) {
  const roles = manifests[id].roles;
  const targets = new Set<MuscleId>(roles.primary);
  for (const m of roles.secondary)
    if (credits?.[m] === "direct") targets.add(m);
  for (const muscle of targets) {
    const sides = load.get(muscle) ?? { left: empty(), right: empty() };
    load.set(muscle, sides);
    for (const work of side ? [sides[side]] : [sides.left, sides.right]) {
      work.sets += count;
      if (rir !== undefined) {
        work.rated += count;
        if (rir <= recoveryPolicy.maxRir) work.hard += count;
      }
    }
  }
}
export function plannedLoad(
  slots: readonly SlotInput[],
  load: DailyLoad = new Map(),
) {
  for (const slot of slots)
    add(
      load,
      slot.exerciseId,
      slot.credits,
      slot.sets,
      manifests[slot.exerciseId].load === "duration"
        ? undefined
        : slot.targetRir,
    );
  return load;
}

export function loggedLoad(
  session: Session,
  state?: ProgramState,
  load: DailyLoad = new Map(),
) {
  const original = sessionReport(session, state)?.originalSlots;
  for (const entry of session.entries) {
    if (!isExerciseId(entry.id)) continue;
    for (const set of entry.sets) {
      if (set.warmup) continue;
      add(
        load,
        entry.id,
        original?.get(set.setId)?.credits,
        1,
        set.seconds === undefined ? set.rir : undefined,
        set.side,
      );
    }
  }
  return load;
}

// Aggregate by device-local date before applying thresholds, including free sessions.
export function dailyWork(
  sessions: readonly Session[],
  state: ProgramState | undefined,
  from: string,
  through: string,
) {
  const days = new Map<string, DailyLoad>();
  for (const session of sessions) {
    const date = localDate(new Date(session.finishedAt));
    if (date < from || date > through) continue;
    const load = loggedLoad(session, state, days.get(date));
    if (load.size) days.set(date, load);
  }
  return days;
}
export function recoveryRows(load: DailyLoad, date: string) {
  return [...load]
    .map(([muscle, sides]) => {
      const work = limitingSide(sides);
      return { muscle, work, next: shiftDate(date, extraRest(work) ? 3 : 2) };
    })
    .sort((a, b) => b.next.localeCompare(a.next));
}
