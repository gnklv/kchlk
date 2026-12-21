import type { PlanningObjective } from "../../exercises/library/manifest";
import type { Candidate, TargetSet } from "./model";

// Only required slots in this first version. Repeated objectives have distinct day-scoped keys.
export const introduction = {
  id: "twoDayIntroduction",
  version: 1,
  days: [
    {
      id: "A",
      objectives: ["squat", "flatPress", "row", "romanianHinge", "frontPlank"],
    },
    {
      id: "B",
      objectives: [
        "romanianHinge",
        "verticalPull",
        "overheadPress",
        "squat",
        "flatPress",
      ],
    },
  ],
} as const satisfies {
  id: string;
  version: number;
  days: readonly { id: string; objectives: readonly PlanningObjective[] }[];
};

export const families: Record<PlanningObjective, string> = {
  squat: "squat",
  flatPress: "horizontalPress",
  row: "horizontalPull",
  romanianHinge: "hinge",
  frontPlank: "antiExtension",
  verticalPull: "verticalPull",
  overheadPress: "verticalPress",
};

export const policy = {
  version: "introduction-v1",
  preparation: 480,
  transition: 120,
  attempt: 60,
  rest: 120,
  sets: 2,
};

export function prescribe(
  objective: PlanningObjective,
  candidate: Candidate,
): TargetSet[] | undefined {
  const { sideBasis, load } = candidate;
  const hold = objective === "frontPlank";
  if (hold !== (load === "duration")) return;
  if (
    sideBasis &&
    (objective !== "row" || sideBasis !== "arm" || load === "assistance")
  )
    return;
  // An unassisted pull-up needs a separate ability check before prescribing a rep range.
  if (
    load === "bodyweight" ||
    (load === "assistance" && objective !== "verticalPull")
  )
    return;
  const sides = sideBasis ? (["left", "right"] as const) : [undefined];
  const attempts = Array.from({ length: policy.sets }, () => sides).flat();
  return attempts.map((side, i) => ({
    role: "work",
    side,
    restAfterSeconds: i === attempts.length - 1 ? 0 : policy.rest,
    target: hold
      ? { unit: "seconds", min: 15, max: 25 }
      : { unit: "reps", min: 8, max: 12 },
  }));
}
