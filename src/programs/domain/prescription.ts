import { plannedTimer } from "./timing";
import type { PlanningObjective } from "../../exercises/library/manifest";
import type { Candidate, TargetSet } from "./model";
import type { SlotSpec } from "./templates";

export const families: Record<PlanningObjective, string> = {
  squat: "squat",
  flatPress: "horizontalPress",
  row: "horizontalPull",
  romanianHinge: "hinge",
  frontPlank: "antiExtension",
  verticalPull: "verticalPull",
  overheadPress: "verticalPress",
  sidePlank: "antiLateralFlexion",
  hipThrust: "supportedHipExtension",
  legCurl: "kneeFlexion",
  lunge: "lunge",
  hipAbduction: "hipAbduction",
};
const requiredSide: Partial<Record<PlanningObjective, Candidate["sideBasis"]>> =
  {
    sidePlank: "supportSide",
    lunge: "frontLeg",
    hipAbduction: "leg",
  };
export const policy = { version: "weekly-v6" };

export function prescribe(
  spec: SlotSpec,
  candidate: Candidate,
  rest: number,
  hasNext: boolean,
): TargetSet[] | undefined {
  const {
    objective,
    sets,
    range: [min, max],
  } = spec;
  if (!supportsPrescription(objective, candidate)) return;
  const { sideBasis, load } = candidate;
  const hold = load === "duration";
  const sides = sideBasis ? (["left", "right"] as const) : [undefined];
  const attempts = Array.from({ length: sets }, () => sides).flat();
  return attempts.map((side, i) => ({
    role: "work",
    side,
    restAfterSeconds: plannedTimer(rest, i, attempts.length, hasNext),
    target: { unit: hold ? "seconds" : "reps", min, max },
  }));
}

export function supportsPrescription(
  objective: PlanningObjective,
  candidate: Pick<Candidate, "load" | "sideBasis">,
) {
  const { sideBasis, load } = candidate;
  const hold = objective === "frontPlank" || objective === "sidePlank";
  if (hold !== (load === "duration")) return false;
  if (
    objective === "row"
      ? sideBasis && sideBasis !== "arm"
      : sideBasis !== requiredSide[objective]
  )
    return false;
  // Selection checks capacity separately from the logging convention.
  if (
    (load === "bodyweight" &&
      objective !== "verticalPull" &&
      objective !== "flatPress") ||
    load === "addedWeight" ||
    (load === "assistance" && objective !== "verticalPull")
  )
    return false;
  return true;
}
