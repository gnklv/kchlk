import { manifests, type ExerciseId } from "../../exercises/library";
import type {
  Gear,
  Manifest,
  PlanningObjective,
} from "../../exercises/library/manifest";
import { objectiveFor, replacementDecision } from "./catalogPolicy";
import { supportsPrescription } from "./prescription";

export function matchesObjective(id: ExerciseId, objective: PlanningObjective) {
  return (
    objectiveFor(id) === objective &&
    supportsPrescription(objective, manifests[id])
  );
}
export type SelectionFilter = {
  gear: readonly Gear[];
  unavailable: readonly Manifest["supports"][number][];
  pain: ReadonlyMap<string, unknown>;
};
export function availableCandidate(
  id: ExerciseId,
  filter: SelectionFilter,
  used: readonly string[],
) {
  const m = manifests[id];
  return (
    !used.includes(id) &&
    !filter.pain.has(id) &&
    filter.gear.includes(m.gear) &&
    !m.supports.some((s) => filter.unavailable.includes(s))
  );
}
// Automatic moves must preserve the narrower intent. A manual pick can change it.
export function automaticMatch(source: ExerciseId, target: ExerciseId) {
  if (replacementDecision(source, target) !== "eligible") return false;
  const a = manifests[source],
    b = manifests[target];
  const objective = objectiveFor(source);
  if (objective !== objectiveFor(target)) return false;
  if (objective && !matchesObjective(target, objective)) return false;
  if (!objective && (a.family === "hinge" || a.family === "horizontalPress"))
    return false;
  return (
    a.roles.primary.length === b.roles.primary.length &&
    a.roles.primary.every((m) => b.roles.primary.includes(m))
  );
}
