import { manifests, type ExerciseId } from "../../exercises/library";

import type {
  Manifest,
  PlanningObjective,
} from "../../exercises/library/manifest";
import type { Candidate } from "./model";
import { families } from "./prescription";
import { contributions } from "./volume";

const objectives = Object.keys(families) as PlanningObjective[];
// A template may specify a narrower movement than its family.
export function objectiveFor(id: ExerciseId) {
  const family = manifests[id].family;
  if (
    family === "hinge" &&
    !["romanianBarbellDeadlift", "dumbbellRomanianDeadlift"].includes(id)
  )
    return;
  if (
    family === "horizontalPress" &&
    [
      "inclineBarbellBenchPress",
      "inclineDumbbellBenchPress",
      "inclineSmithBenchPress",
      "plateLoadedInclineChestPress",
      "closeGripBarbellBenchPress",
    ].includes(id)
  )
    return;
  return objectives.find((key) => families[key] === family);
}
// Only the two explicit weekly targets need draft set counts. Unmapped
// movements stay unmeasured. Never infer credits from the muscle drawing.
export function draftRule(id: ExerciseId) {
  const objective = objectiveFor(id),
    m = manifests[id];
  if (
    !objective ||
    families[objective] !== m.family ||
    m.review !== "pending" ||
    (m.planning?.revision ?? 1) !== 1
  )
    return;
  const muscle =
    objective === "flatPress"
      ? "pectoralisMajor"
      : objective === "squat" ||
          objective === "hipThrust" ||
          objective === "romanianHinge" ||
          objective === "lunge"
        ? "gluteusMaximus"
        : undefined;
  const volume: Candidate["volume"] = muscle
    ? { direct: [muscle], indirect: [] }
    : undefined;
  return { objective, revision: 1, volume };
}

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
  objective: PlanningObjective,
  revision: number,
) {
  const m = manifests[id],
    approval = currentApproval(m),
    draft = draftRule(id);
  if (draft)
    return draft.objective === objective && draft.revision === revision;
  return (
    !!approval &&
    approval.revision === revision &&
    approval.objectives.includes(objective) &&
    families[objective] === m.family &&
    !!contributions(approval.volume)
  );
}

// Registry drafts and reviewed entries retain their setup and workload metadata.
// The pure selector also accepts independent candidate fixtures for scenario tests.
export function verifiedCandidate(
  candidate: Candidate,
  objective: PlanningObjective,
): Candidate | undefined {
  const { id, revision } = candidate;
  if (!candidate.draftFor && manifests[id].review === "pending")
    return candidate;
  if (
    !planningAllowed(id, objective, revision) ||
    !(
      candidate.approvedFor?.includes(objective) ||
      candidate.draftFor === objective
    )
  )
    return;
  const m = manifests[id];
  return {
    ...candidate,
    family: m.family,
    load: m.load,
    sideBasis: m.sideBasis,
    volume: currentApproval(m)?.volume ?? draftRule(id)?.volume,
    requirements: [
      ...new Set([...candidate.requirements, m.gear, ...m.supports]),
    ],
  };
}

export function replacementDecision(from: ExerciseId, to: ExerciseId) {
  const a = manifests[from],
    b = manifests[to];
  if (from === to) return "same-exercise";
  if (a.family !== b.family) return "movement";
  if (a.sideBasis !== b.sideBasis) return "side";
  if ((a.load === "duration") !== (b.load === "duration")) return "unit";
  if (!a.roles.primary.some((m) => b.roles.primary.some((n) => m === n)))
    return "muscle";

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
  return "eligible";
}
