import { manifests, type ExerciseId } from "../../exercises/library";
import { expansion } from "../../exercises/library/expansion";
import type {
  Manifest,
  PlanningObjective,
} from "../../exercises/library/manifest";
import type { Candidate } from "./model";
import { families } from "./prescription";
import { contributions } from "./volume";

export function expanded(id: ExerciseId): id is keyof typeof expansion {
  return Object.hasOwn(expansion, id);
}

// A review target is a question for the reviewer, never permission to prescribe.
export const reviewTargets = {
  bentOverDumbbellRow: "row",
  seatedMachineRow: "row",
  chestSupportedTBarRow: "row",
  seatedMachineChestPress: "flatPress",
  smithBenchPress: "flatPress",
  standingBarbellOverheadPress: "overheadPress",
  seatedMachineShoulderPress: "overheadPress",
  plateLoadedShoulderPress: "overheadPress",
  neutralGripLatPulldown: "verticalPull",
  supinatedLatPulldown: "verticalPull",
  barbellFrontSquat: "squat",
  smithSquat: "squat",
  dumbbellForwardLunge: "lunge",
} as const satisfies Partial<Record<keyof typeof expansion, PlanningObjective>>;

export function currentApproval(m: Manifest) {
  const a = m.planning?.approval;
  return m.review === "reviewed" &&
    a &&
    a.revision === m.planning?.revision &&
    Number.isSafeInteger(a.revision) &&
    a.revision > 0
    ? a
    : undefined;
}

export function planningAllowed(
  id: ExerciseId,
  ...slot: [] | [objective: PlanningObjective, revision: number]
) {
  if (!expanded(id)) return true;
  const m = manifests[id],
    approval = currentApproval(m);
  if (!approval || !Object.hasOwn(reviewTargets, id)) return false;
  const target = reviewTargets[id as keyof typeof reviewTargets];
  return (
    (!slot.length || (target === slot[0] && slot[1] === approval.revision)) &&
    families[target] === m.family &&
    approval.objectives.includes(target) &&
    !!contributions(approval.volume)
  );
}

// An injected preview may narrow the approved pool but cannot remove a station,
// change the logging basis or substitute its own volume coefficients.
export function verifiedCandidate(
  candidate: Candidate,
  objective: PlanningObjective,
): Candidate | undefined {
  const { id, revision } = candidate;
  if (!expanded(id)) return candidate;
  if (
    !planningAllowed(id, objective, revision) ||
    !candidate.approvedFor?.includes(objective)
  )
    return;
  const m = manifests[id];
  return {
    ...candidate,
    family: m.family,
    load: m.load,
    sideBasis: m.sideBasis,
    volume: m.planning?.approval?.volume,
    requirements: [
      ...new Set([...candidate.requirements, m.gear, ...m.supports]),
    ],
  };
}

type PairApproval = {
  from: ExerciseId;
  to: ExerciseId;
  sourceRevision: number;
  targetRevision: number;
};
// Directional. Review of A -> B grants no permission for B -> A.
const reviewedPairs: readonly PairApproval[] = [];

export function replacementDecision(from: ExerciseId, to: ExerciseId) {
  return assessReplacement(from, to, reviewedPairs);
}

export function assessReplacement(
  from: ExerciseId,
  to: ExerciseId,
  pairs: readonly PairApproval[],
) {
  const a = manifests[from],
    b = manifests[to];
  if (from === to) return "same-exercise";
  if (a.family !== b.family) return "movement";
  if (a.sideBasis !== b.sideBasis) return "side";
  if ((a.load === "duration") !== (b.load === "duration")) return "unit";
  if (!a.roles.primary.some((m) => b.roles.primary.some((n) => m === n)))
    return "muscle";
  if (!expanded(from) && !expanded(to)) return "eligible";
  if (
    a.load !== b.load &&
    [a.load, b.load].some(
      (load) =>
        load === "assistance" ||
        load === "addedWeight" ||
        load === "bodyweight",
    )
  )
    return "load-mode";
  if (a.review !== "reviewed" || b.review !== "reviewed")
    return "pending-review";
  return pairs.some(
    (pair) =>
      pair.from === from &&
      pair.to === to &&
      pair.sourceRevision === a.planning?.revision &&
      pair.targetRevision === b.planning?.revision &&
      Number.isSafeInteger(pair.sourceRevision) &&
      Number.isSafeInteger(pair.targetRevision) &&
      pair.sourceRevision > 0 &&
      pair.targetRevision > 0,
  )
    ? "eligible"
    : "pending-pair";
}
