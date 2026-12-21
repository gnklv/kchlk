import { fromWeek } from "./domain/fromWeek";
import { estimateDay } from "./firstWeek";
import { applyProgram } from "./domain/program";
import { emptyJournal } from "../training/log";
import { collectOptions } from "./domain/selection";
import { search } from "./domain/search";
import type { Template } from "./domain/templates";
import { expect, it } from "vitest";
import type { MuscleId } from "../exercises/domain/muscleRoles";
import { manifests, type ExerciseId } from "../exercises/library";
import type { PlanningObjective } from "../exercises/library/manifest";
import { planningCatalog, projectCandidate } from "./adapters/catalog";
import type { Inventory, Request } from "./domain/model";
import { previewProgram } from "./domain/preview";

// Deliberately grant only the contributions used by these paper scenarios.
function approved(
  id: ExerciseId,
  objective: PlanningObjective,
  direct: MuscleId[] = [],
  indirect: MuscleId[] = [],
) {
  return projectCandidate(
    id,
    {
      ...manifests[id],
      review: "reviewed",
      planning: {
        revision: 1,
        approval: {
          revision: 1,
          objectives: [objective],
          volume: { direct, indirect },
        },
      },
    },
    true,
  );
}

const shared = [
  approved("seatedCableRow", "row", ["latissimusDorsi"], ["bicepsBrachii"]),
  approved(
    "latPulldown",
    "verticalPull",
    ["latissimusDorsi"],
    ["bicepsBrachii"],
  ),
  approved("standingDumbbellShoulderPress", "overheadPress"),
  approved("forearmPlank", "frontPlank"),
  approved("forearmSidePlank", "sidePlank", ["obliques"]),
];
const inventory: Inventory = {
  dumbbell: "available",
  bar: "available",
  cable: "available",
  bodyweight: "available",
  flatBench: "available",
  pulldownStation: "available",
  lowRowStation: "available",
};
const glutes: Request = {
  preferences: {
    level: "regular",
    days: 3,
    goal: "muscle",
    priority: "glutes",
    minutes: 60,
  },
  inventory: {
    ...inventory,
    machine: "available",
    barPad: "available",
    seatedCurlStation: "available",
    lowPulley: "available",
    ankleCuff: "available",
  },
  catalog: [
    ...shared,
    approved("barbellHipThrust", "hipThrust", ["gluteusMaximus"]),
    approved("dumbbellGobletSquat", "squat", ["gluteusMaximus"]),
    approved("seatedMachineLegCurl", "legCurl", ["hamstrings"]),
    approved("dumbbellBenchPress", "flatPress", ["pectoralisMajor"]),
    approved("dumbbellRomanianDeadlift", "romanianHinge", ["gluteusMaximus"]),
    approved("dumbbellReverseLunge", "lunge", ["gluteusMaximus"]),
    approved("standingCableHipAbduction", "hipAbduction", ["gluteusMedius"]),
  ],
};
const strength: Request = {
  preferences: {
    level: "regular",
    days: 4,
    goal: "strength",
    priority: "chest",
    minutes: 60,
  },
  inventory: { ...inventory, rack: "available" },
  catalog: [
    ...shared,
    approved(
      "barbellBenchPress",
      "flatPress",
      ["pectoralisMajor"],
      ["tricepsBrachii"],
    ),
    approved("barbellSquat", "squat", ["quadriceps", "gluteusMaximus"]),
    approved("romanianBarbellDeadlift", "romanianHinge", [
      "hamstrings",
      "gluteusMaximus",
    ]),
  ],
};
function ready(request: Request) {
  const result = previewProgram(request);
  if (result.kind !== "ready") throw Error(JSON.stringify(result));
  return result.week;
}
it("reproduces audit B with two lower-body days and paired unilateral attempts", () => {
  const week = ready(glutes);
  expect(week.days.map((d) => d.slots.map((s) => s.exerciseId))).toEqual([
    [
      "barbellHipThrust",
      "dumbbellGobletSquat",
      "seatedMachineLegCurl",
      "dumbbellBenchPress",
      "seatedCableRow",
    ],
    [
      "standingDumbbellShoulderPress",
      "latPulldown",
      "dumbbellBenchPress",
      "seatedCableRow",
      "forearmSidePlank",
    ],
    [
      "dumbbellRomanianDeadlift",
      "dumbbellReverseLunge",
      "standingCableHipAbduction",
      "forearmPlank",
    ],
  ]);
  expect(week.days.map((d) => d.estimatedSeconds / 60)).toEqual([39, 42, 45]);
  expect(week.days.map((d) => d.slots.flatMap((s) => s.sets).length)).toEqual([
    11, 12, 13,
  ]);
  const slots = week.days.flatMap((d) => d.slots);
  const unilateral = slots.filter((s) => s.sideBasis);
  expect(unilateral.map((s) => s.sideBasis)).toEqual([
    "supportSide",
    "frontLeg",
    "leg",
  ]);
  for (const slot of unilateral)
    expect(slot.sets.map((s) => s.side)).toEqual([
      "left",
      "right",
      "left",
      "right",
    ]);
  for (const slot of slots) {
    const target =
      slot.load === "duration"
        ? { unit: "seconds", min: 20, max: 30 }
        : ["legCurl", "hipAbduction"].includes(slot.objective)
          ? { unit: "reps", min: 10, max: 15 }
          : { unit: "reps", min: 8, max: 12 };
    for (const set of slot.sets) expect(set.target).toEqual(target);
  }
});
it("reproduces audit C with repeated main lifts and alternating pulling volume", () => {
  const week = ready(strength);
  expect(week.days.map((d) => d.slots.map((s) => s.exerciseId))).toEqual([
    [
      "barbellBenchPress",
      "seatedCableRow",
      "standingDumbbellShoulderPress",
      "latPulldown",
    ],
    ["barbellSquat", "romanianBarbellDeadlift", "forearmPlank"],
    [
      "barbellBenchPress",
      "latPulldown",
      "standingDumbbellShoulderPress",
      "seatedCableRow",
    ],
    ["barbellSquat", "romanianBarbellDeadlift", "forearmSidePlank"],
  ]);
  expect(week.days.map((d) => d.estimatedSeconds / 60)).toEqual([
    45, 37, 45, 45,
  ]);
  expect(week.days.map((d) => d.slots.map((s) => s.sets.length))).toEqual([
    [3, 3, 2, 2],
    [3, 3, 2],
    [3, 3, 2, 2],
    [3, 3, 4],
  ]);
  for (const slot of week.days.flatMap((d) => d.slots)) {
    const target =
      slot.load === "duration"
        ? { unit: "seconds", min: 20, max: 30 }
        : ["flatPress", "squat"].includes(slot.objective)
          ? { unit: "reps", min: 4, max: 6 }
          : { unit: "reps", min: 6, max: 10 };
    for (const set of slot.sets) expect(set.target).toEqual(target);
    expect(slot.sets[0]!.restAfterSeconds).toBe(180);
    expect(slot.sets.at(-1)!.restAfterSeconds).toBe(
      week.days.some((d) => d.slots.at(-1) === slot) ? 0 : 180,
    );
  }
});
it.each([
  {
    primary: "barbellBenchPress",
    alternate: approved("dumbbellBenchPress", "flatPress", ["pectoralisMajor"]),
  },
  {
    primary: "barbellSquat",
    alternate: approved("dumbbellGobletSquat", "squat", [
      "quadriceps",
      "gluteusMaximus",
    ]),
  },
] as const)(
  "pins $primary despite comparable dumbbell history",
  ({ primary, alternate }) => {
    const request: Request = {
      ...strength,
      catalog: [alternate, ...strength.catalog],
      comparableHistory: [alternate.id],
    };
    expect(
      ready(request)
        .days.flatMap((d) => d.slots)
        .filter((s) => s.exerciseId === primary),
    ).toHaveLength(2);
    expect(previewProgram({ ...request, excluded: [primary] }).kind).toBe(
      "blocked",
    );
  },
);
it.each([glutes, strength])(
  "keeps the result deterministic and blocks pending variants for $preferences.days days",
  (request) => {
    expect(
      previewProgram({ ...request, catalog: [...request.catalog].reverse() }),
    ).toEqual(previewProgram(request));
    expect(
      previewProgram({ ...request, catalog: planningCatalog() }).kind,
    ).toBe("blocked");
  },
);
it.each([
  { request: glutes, minutes: 45 },
  { request: strength, minutes: 45 },
])(
  "includes paired attempts in the $minutes-minute limit",
  ({ request, minutes }) => {
    const atLimit = (minutes: number) =>
      previewProgram({
        ...request,
        preferences: { ...request.preferences, minutes },
      });
    expect(atLimit(minutes).kind).toBe("ready");
    const result = atLimit(minutes - 1);
    if (result.kind !== "blocked") throw Error(JSON.stringify(result));
    expect(result.issues.map((i) => i.cause)).toContainEqual({
      code: "time-limit",
      requiredSeconds: minutes * 60,
      availableSeconds: (minutes - 1) * 60,
    });
  },
);

it("keeps direct and indirect sets separate and avoids doubling unilateral volume", () => {
  const week = ready(glutes);
  expect(week.volume.gluteusMaximus?.direct).toBe(10);
  expect(week.days.map((d) => d.volume.gluteusMaximus?.direct ?? 0)).toEqual([
    5, 0, 5,
  ]);
  expect(week.volume.gluteusMedius?.direct).toBe(2);
  expect(week.volume.obliques?.direct).toBe(2);
  const split = ready(strength);
  expect(split.volume.pectoralisMajor?.direct).toBe(6);
  expect(split.volume.tricepsBrachii?.indirect).toBe(6);
  expect(split.volume.tricepsBrachii?.direct).toBe(0);
});
it("backtracks when a preferred squat would miss the weekly direct-set target", () => {
  const alternate = approved(
    "barbellSquat",
    "squat",
    ["quadriceps"],
    ["gluteusMaximus"],
  );
  const request: Request = {
    ...glutes,
    inventory: { ...glutes.inventory, rack: "available" },
    catalog: [alternate, ...glutes.catalog],
    comparableHistory: [alternate.id],
  };
  expect(ready(request).days[0]!.slots[1]!.exerciseId).toBe(
    "dumbbellGobletSquat",
  );
  const result = previewProgram({
    ...request,
    excluded: ["dumbbellGobletSquat"],
  });
  if (result.kind !== "blocked") throw Error(JSON.stringify(result));
  expect(result.issues.some((i) => i.cause.code === "weekly-volume")).toBe(
    true,
  );
});

it("distinguishes a limited search from a weekly conflict", () => {
  const result = previewProgram(glutes, 1);
  expect(result).toMatchObject({
    kind: "blocked",
    issues: [{ location: "week", cause: { code: "search-limit", nodes: 1 } }],
  });
  expect(previewProgram(glutes, 14).kind).toBe("ready");
});
it("keeps unmeasured contributions explicit and rejects ambiguous direct credit", () => {
  const week = ready(glutes);
  expect(week.unmeasuredSlots).toContain("B.overheadPress");
  for (const volume of [
    undefined,
    { direct: ["gluteusMaximus"], indirect: ["gluteusMaximus"] } as const,
  ]) {
    const catalog = glutes.catalog.map((c) =>
      c.id === "dumbbellReverseLunge" ? { ...c, volume } : c,
    );
    expect(previewProgram({ ...glutes, catalog })).toMatchObject({
      kind: "blocked",
      issues: [{ cause: { code: "weekly-volume", directByDay: [5, 0, 5] } }],
    });
  }
});
it("asks for a bench accessory only when it unlocks a feasible weekly target", () => {
  const inventory = { ...glutes.inventory, barPad: "unknown" as const };
  expect(previewProgram({ ...glutes, inventory })).toMatchObject({
    kind: "needs-input",
    issues: [{ cause: { capability: "barPad" } }],
  });
  const catalog = glutes.catalog.map((c) =>
    c.id === "dumbbellReverseLunge" ? { ...c, volume: undefined } : c,
  );
  expect(previewProgram({ ...glutes, inventory, catalog })).toMatchObject({
    kind: "blocked",
    issues: [{ cause: { code: "weekly-volume" } }],
  });
});
it("rejects a mismatched support side and keeps strict squats", () => {
  const catalog = glutes.catalog.map((c) =>
    c.id === "forearmSidePlank" ? { ...c, sideBasis: "frontLeg" as const } : c,
  );
  expect(previewProgram({ ...glutes, catalog })).toMatchObject({
    kind: "blocked",
    issues: [{ cause: { code: "unsupported-log" } }],
  });
  const alternate = approved("dumbbellGobletSquat", "squat", ["quadriceps"]);
  expect(
    previewProgram({
      ...strength,
      catalog: [alternate, ...strength.catalog],
      excluded: ["barbellSquat"],
    }).kind,
  ).toBe("blocked");
});

it("undoes an earlier assignment when discrete set counts cannot fill the remaining volume", () => {
  // In this search fixture 2 + 3 overshoots, while 2 + 0 falls short.
  const template: Template = {
    id: "test",
    version: 1,
    rest: 120,
    target: { muscle: "gluteusMaximus", directByDay: [3] },
    days: [
      [
        { objective: "squat", sets: 2, range: [8, 12] },
        { objective: "romanianHinge", sets: 3, range: [8, 12] },
      ],
    ],
  };
  const request: Request = {
    ...glutes,
    inventory: { ...glutes.inventory, rack: "available" },
    comparableHistory: ["dumbbellGobletSquat"],
    catalog: [
      ...glutes.catalog,
      approved("barbellSquat", "squat", ["quadriceps"]),
      approved("romanianBarbellDeadlift", "romanianHinge", ["hamstrings"]),
    ],
  };
  const { groups } = collectOptions(template, request);
  const selected = search(template, groups, 3600, { remaining: 10 });
  if (!selected || selected === "limit")
    throw Error("Expected a feasible combination");
  expect(selected[0]!.map((o) => o.slot.exerciseId)).toEqual([
    "barbellSquat",
    "dumbbellRomanianDeadlift",
  ]);
});

it("pins the original week and expands each side once on start", () => {
  const week = ready(glutes);
  let sequence = 0;
  const id = () => String(++sequence);
  const saved = applyProgram(
    emptyJournal(),
    { kind: "accept", name: "B", week },
    id,
    1,
  )!;
  const revision = saved.programs!.versions[0]!;
  expect(revision.preview).toEqual(week);
  expect(revision.preview).not.toBe(week);
  const running = applyProgram(
    saved,
    { kind: "start", occurrenceId: saved.programs!.occurrences[2]!.id },
    id,
    2,
  )!;
  expect(running.draft.flatMap((e) => e.sets.map((s) => s.side))).toEqual(
    week.days[2]!.slots.flatMap((s) => s.sets.map((t) => t.side)),
  );
  expect(running.draft.flatMap((e) => e.sets)).toHaveLength(13);
});

it("round-trips transition timers into the editor and still accepts v2 previews", () => {
  const week = ready(strength);
  expect(week.ruleVersion).toBe("weekly-v3");
  const minutes = (w: typeof week) =>
    fromWeek("Test", w)?.days.map((day) => estimateDay(day.slots)?.minutes);
  expect(minutes(week)).toEqual(week.days.map((d) => d.estimatedSeconds / 60));
  for (const day of week.days)
    for (const slot of day.slots) slot.sets.at(-1)!.restAfterSeconds = 0;
  expect(minutes(week)).toBeUndefined();
  week.ruleVersion = "weekly-v2";
  expect(minutes(week)).toEqual([45, 37, 45, 45]);
});

it("rejects a pending variant smuggled into a ready week without touching the journal", () => {
  const week = ready(glutes);
  const slot = week.days
    .flatMap((d) => d.slots)
    .find((s) => s.exerciseId === "latPulldown")!;
  slot.exerciseId = "neutralGripLatPulldown";
  slot.requirements = [...manifests.neutralGripLatPulldown.supports, "cable"];
  const journal = emptyJournal();
  expect(
    applyProgram(
      journal,
      { kind: "accept", name: "pending", week },
      () => {
        throw Error("unexpected allocation");
      },
      1,
    ),
  ).toBeUndefined();
  expect(journal).toEqual(emptyJournal());
});
