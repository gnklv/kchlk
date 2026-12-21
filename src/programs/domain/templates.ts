import type { ExerciseId } from "../../exercises/library";
import type { MuscleId } from "../../exercises/domain/muscleRoles";
import type { PlanningObjective } from "../../exercises/library/manifest";
import type { Request } from "./model";

export type SlotSpec = {
  objective: PlanningObjective;
  sets: number;
  range: readonly [number, number];
  required?: ExerciseId;
  preferred?: ExerciseId;
};
export type WeeklyTarget = {
  muscle: MuscleId;
  directByDay: readonly number[];
};
export type Template = {
  id: string;
  version: number;
  rest: number;
  target?: WeeklyTarget;
  days: readonly (readonly SlotSpec[])[];
};

function slot(
  objective: PlanningObjective,
  sets = 2,
  range: SlotSpec["range"] = [8, 12],
  choice: Pick<SlotSpec, "required" | "preferred"> = {},
): SlotSpec {
  return { objective, sets, range, ...choice };
}

const introduction: Template = {
  id: "twoDayIntroduction",
  version: 1,
  rest: 120,
  days: [
    [
      slot("squat"),
      slot("flatPress"),
      slot("row"),
      slot("romanianHinge"),
      slot("frontPlank", 2, [15, 25]),
    ],
    [
      slot("romanianHinge"),
      slot("verticalPull"),
      slot("overheadPress"),
      slot("squat"),
      slot("flatPress"),
    ],
  ],
};

const glutes: Template = {
  id: "threeDayGluteEmphasis",
  version: 1,
  rest: 120,
  target: { muscle: "gluteusMaximus", directByDay: [5, 0, 5] },
  days: [
    [
      slot("hipThrust", 3),
      slot("squat", 2, [8, 12], { preferred: "dumbbellGobletSquat" }),
      slot("legCurl", 2, [10, 15], { preferred: "seatedMachineLegCurl" }),
      slot("flatPress"),
      slot("row", 2, [8, 12], { preferred: "seatedCableRow" }),
    ],
    [
      slot("overheadPress"),
      slot("verticalPull"),
      slot("flatPress"),
      slot("row", 2, [8, 12], { preferred: "seatedCableRow" }),
      slot("sidePlank", 2, [20, 30]),
    ],
    [
      slot("romanianHinge", 3, [8, 12], {
        preferred: "dumbbellRomanianDeadlift",
      }),
      slot("lunge", 2, [8, 12], { preferred: "dumbbellReverseLunge" }),
      slot("hipAbduction", 2, [10, 15]),
      slot("frontPlank", 2, [20, 30]),
    ],
  ],
};

const bench = slot("flatPress", 3, [4, 6], { required: "barbellBenchPress" });
const squat = slot("squat", 3, [4, 6], { required: "barbellSquat" });
const hinge = slot("romanianHinge", 3, [6, 10], {
  preferred: "romanianBarbellDeadlift",
});
const press = slot("overheadPress", 2, [6, 10]);
const row = (sets: number) =>
  slot("row", sets, [6, 10], { preferred: "seatedCableRow" });
const strength: Template = {
  id: "fourDayBenchStrength",
  version: 1,
  rest: 180,
  target: { muscle: "pectoralisMajor", directByDay: [3, 0, 3, 0] },
  days: [
    [bench, row(3), press, slot("verticalPull", 2, [6, 10])],
    [squat, hinge, slot("frontPlank", 2, [20, 30])],
    [bench, slot("verticalPull", 3, [6, 10]), press, row(2)],
    [squat, hinge, slot("sidePlank", 2, [20, 30])],
  ],
};

export function templateFor({
  days,
  level,
  priority,
  goal,
  minutes,
}: Request["preferences"]): Template | undefined {
  if (!Number.isSafeInteger(minutes) || minutes <= 0) return;
  if (
    days === 2 &&
    level === "beginner" &&
    priority === "balanced" &&
    goal === "muscle"
  )
    return introduction;
  if (
    days === 3 &&
    level === "regular" &&
    priority === "glutes" &&
    goal === "muscle"
  )
    return glutes;
  if (
    days === 4 &&
    level === "regular" &&
    priority === "chest" &&
    goal === "strength"
  )
    return strength;
}
