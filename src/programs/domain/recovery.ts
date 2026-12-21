import { countedSets } from "../../training/results";
import { localDate, shiftDate } from "./calendar";
import type { MuscleId } from "../../exercises/domain/muscleRoles";
import { manifests, type ExerciseId } from "../../exercises/library";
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
function targets(id: ExerciseId, credits: SlotInput["credits"]) {
  const roles = manifests[id].roles;
  const targets = new Set<MuscleId>(roles.primary);
  for (const m of roles.secondary)
    if (credits?.[m] === "direct") targets.add(m);
  return targets;
}
function add(
  load: DailyLoad,
  muscles: ReadonlySet<MuscleId>,
  count: number,
  rir?: number,
  side?: SetSide,
) {
  for (const muscle of muscles) {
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
      targets(slot.exerciseId, slot.credits),
      slot.sets,
      manifests[slot.exerciseId].load === "duration"
        ? undefined
        : slot.targetRir,
    );
  return load;
}

export function* loggedSets(session: Session, state?: ProgramState) {
  const original = sessionReport(session, state)?.originalSlots;
  for (const { id, gym, station, set } of countedSets(session)) {
    const credits = original?.get(set.setId)?.credits;
    yield { id, gym, station, set, targets: targets(id, credits) };
  }
}
export function loggedLoad(
  session: Session,
  state?: ProgramState,
  load: DailyLoad = new Map(),
) {
  for (const { set, targets } of loggedSets(session, state)) {
    add(
      load,
      targets,
      1,
      set.seconds === undefined ? set.rir : undefined,
      set.side,
    );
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
export function recoveryDays(work: Work) {
  return extraRest(work) ? 3 : 2;
}
export function nextLoadDate(date: string, work: Work) {
  return shiftDate(date, recoveryDays(work));
}
export function recoveryRows(load: DailyLoad, date: string) {
  return [...load]
    .map(([muscle, sides]) => {
      const work = limitingSide(sides);
      return { muscle, work, next: nextLoadDate(date, work) };
    })
    .sort((a, b) => b.next.localeCompare(a.next));
}

export function pendingRecovery(
  history: Map<string, DailyLoad>,
  slots: readonly SlotInput[],
  intended: string,
) {
  const targets = plannedLoad(slots);
  return [...history]
    .flatMap(([date, load]) => recoveryRows(load, date))
    .filter((row) => targets.has(row.muscle) && row.next > intended);
}
