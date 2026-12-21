import { expect, it } from "vitest";
import { manifests, type ExerciseId } from "../exercises/library";
import type { PlanningObjective } from "../exercises/library/manifest";
import { emptyProfile, type TrainingPreferences } from "../profile/profile";
import {
  inventoryForProfile,
  planningCatalog,
  projectCandidate,
} from "./adapters/catalog";
import type { Inventory, Request } from "./domain/model";
import { previewProgram } from "./domain/preview";
import { previewTrainingProgram } from "./previewTrainingProgram";

// Synthetic approvals live exclusively in this test module.
function approved(id: ExerciseId, objective: PlanningObjective) {
  return projectCandidate(
    id,
    {
      ...manifests[id],
      review: "reviewed",
      planning: {
        revision: 2,
        approval: { revision: 2, objectives: [objective] },
      },
    },
    true,
  );
}
const catalog = [
  approved("dumbbellGobletSquat", "squat"),
  approved("dumbbellBenchPress", "flatPress"),
  approved("singleArmDumbbellRow", "row"),
  approved("dumbbellRomanianDeadlift", "romanianHinge"),
  approved("forearmPlank", "frontPlank"),
  approved("latPulldown", "verticalPull"),
  approved("standingDumbbellShoulderPress", "overheadPress"),
];
const inventory: Inventory = {
  dumbbell: "available",
  bodyweight: "available",
  cable: "available",
  flatBench: "available",
  pulldownStation: "available",
};
const preferences: TrainingPreferences = {
  ...emptyProfile().training,
  days: 2,
  minutes: 45,
  gear: ["dumbbell", "bodyweight", "cable"],
};
const input: Request = { preferences, catalog, inventory };
const row = approved("seatedCableRow", "row");

function ready(overrides: Partial<Request> = {}) {
  const result = previewProgram({ ...input, ...overrides });
  if (result.kind !== "ready") throw Error(JSON.stringify(result));
  return result.week;
}
function issues(kind: "blocked" | "needs-input", overrides: Partial<Request>) {
  const result = previewProgram({ ...input, ...overrides });
  if (result.kind !== kind) throw Error(JSON.stringify(result));
  return result.issues.map((i) => i.cause);
}

it("reproduces audit A, including side attempts, time and distinct slot IDs", () => {
  const week = ready();
  expect(week.days.map((d) => d.slots.map((s) => s.exerciseId))).toEqual([
    [
      "dumbbellGobletSquat",
      "dumbbellBenchPress",
      "singleArmDumbbellRow",
      "dumbbellRomanianDeadlift",
      "forearmPlank",
    ],
    [
      "dumbbellRomanianDeadlift",
      "latPulldown",
      "standingDumbbellShoulderPress",
      "dumbbellGobletSquat",
      "dumbbellBenchPress",
    ],
  ]);
  expect(week.days.map((d) => d.estimatedSeconds)).toEqual([2520, 2160]);
  expect(week.days.map((d) => d.slots.flatMap((s) => s.sets).length)).toEqual([
    12, 10,
  ]);
  const slots = week.days.flatMap((d) => d.slots);
  expect(new Set(slots.map((s) => s.slotId)).size).toBe(10);
  expect(slots[2]!.sets.map((s) => s.side)).toEqual([
    "left",
    "right",
    "left",
    "right",
  ]);
  expect(slots[2]!.sets.map((s) => s.restAfterSeconds)).toEqual([
    120, 120, 120, 120,
  ]);
  for (const slot of slots) {
    expect(slot.revision).toBe(2);
    for (const set of slot.sets) {
      expect(set.target).toEqual(
        slot.exerciseId === "forearmPlank"
          ? { unit: "seconds", min: 15, max: 25 }
          : { unit: "reps", min: 8, max: 12 },
      );
      expect(set).not.toHaveProperty("weight");
    }
  }
});

it("never treats a catalog preview as approval", () => {
  const result = previewTrainingProgram({ preferences, inventory: {} });
  expect(result.kind).toBe("needs-input");
  expect(planningCatalog().every((c) => c.approvedFor === null)).toBe(true);
});
it("uses only registry candidates at the application boundary", () => {
  const withExtraFields = { preferences, inventory, catalog };
  expect(previewTrainingProgram(withExtraFields)).toEqual(
    previewTrainingProgram({ preferences, inventory }),
  );
  expect(previewTrainingProgram(withExtraFields).kind).toBe("ready");
});
it("requires both review and revision-specific approval", () => {
  const id = "dumbbellBenchPress";
  const planning = {
    revision: 2,
    approval: { revision: 1, objectives: ["flatPress"] as const },
  };
  for (const manifest of [
    { ...manifests[id], review: "reviewed" as const, planning },
    { ...manifests[id], review: "reviewed" as const },
    { ...manifests[id], planning: { ...planning, revision: 1 } },
  ]) {
    expect(projectCandidate(id, manifest, true).approvedFor).toBeNull();
  }
});
it("keeps profile gear separate from confirmed supports and normalizes the pull-up bar", () => {
  expect(inventoryForProfile(preferences, { bar: "available" })).toEqual({
    bar: "absent",
    machine: "absent",
    pullUpBar: "absent",
  });
  const pullUp = planningCatalog(["pronatedPullUp"]).find(
    (c) => c.id === "pronatedPullUp",
  );
  expect(pullUp).toMatchObject({
    requirements: ["pullUpBar"],
    playable: false,
  });
});
it("asks once for a shared unknown bench and never invents it", () => {
  expect(
    issues("needs-input", {
      inventory: { ...inventory, flatBench: "unknown" },
    }),
  ).toEqual([
    {
      code: "confirm-capability",
      capability: "flatBench",
      exerciseId: "dumbbellBenchPress",
    },
  ]);
});
it("requires every part of an alternative setup and respects exclusions", () => {
  const barPress = approved("barbellBenchPress", "flatPress");
  const request: Request = {
    ...input,
    inventory: { ...inventory, bar: "available", rack: "absent" },
    catalog: [barPress, ...catalog],
    excluded: ["dumbbellBenchPress"],
  };
  expect(issues("blocked", request)).toContainEqual({
    code: "missing-setup",
    exerciseId: barPress.id,
    missing: ["rack"],
  });
  const days = ready({
    ...request,
    inventory: { ...request.inventory, rack: "available" },
  }).days;
  expect(
    days.map((d) => d.slots.find((s) => s.objective === "flatPress")?.load),
  ).toEqual(["totalBarbell", "totalBarbell"]);
});
it("reports a known conflict before asking about other equipment", () => {
  expect(
    issues("blocked", {
      inventory: {
        ...inventory,
        flatBench: "unknown",
        pulldownStation: "absent",
      },
    }),
  ).toEqual([
    {
      code: "missing-setup",
      exerciseId: "latPulldown",
      missing: ["pulldownStation"],
    },
  ]);
});
it("uses the full cost of both sides even if a support is unknown", () => {
  expect(
    issues("blocked", {
      preferences: { ...preferences, minutes: 30 },
      inventory: { ...inventory, flatBench: "unknown" },
    }),
  ).toEqual([
    { code: "time-limit", requiredSeconds: 2520, availableSeconds: 1800 },
    { code: "time-limit", requiredSeconds: 2160, availableSeconds: 1800 },
  ]);
});
it("uses a confirmed row instead of asking about a preferred station", () => {
  const week = ready({
    catalog: [row, ...catalog],
    comparableHistory: [row.id],
  });
  expect(week.days[0]!.slots[2]!.exerciseId).toBe("singleArmDumbbellRow");
});
it("reserves time for later slots when the preferred row takes too long", () => {
  const request: Request = {
    ...input,
    catalog: [row, ...catalog],
    inventory: { ...inventory, lowRowStation: "available" },
    comparableHistory: ["singleArmDumbbellRow"],
  };
  expect(ready(request).days[0]!.slots[2]!.reason).toBe("comparable-history");
  const first = ready({
    ...request,
    preferences: { ...preferences, minutes: 36 },
  }).days[0]!;
  expect(first.estimatedSeconds).toBe(2160);
  expect(first.slots[2]!.exerciseId).toBe(row.id);
  expect(
    issues("needs-input", {
      ...request,
      inventory,
      preferences: { ...preferences, minutes: 36 },
    }),
  ).toEqual([
    {
      code: "confirm-capability",
      capability: "lowRowStation",
      exerciseId: row.id,
    },
  ]);
});
it("ranks comparable history first without mutating the input or depending on catalog order", () => {
  const request: Request = {
    ...input,
    catalog: Object.freeze([row, ...catalog]),
    inventory: { ...inventory, lowRowStation: "available" },
    comparableHistory: [row.id],
  };
  expect(ready(request).days[0]!.slots[2]!.exerciseId).toBe(row.id);
  for (const setup of [
    request.inventory,
    {} as Inventory,
    { ...inventory, cable: "absent" as const },
  ]) {
    const snapshot = { ...request, inventory: setup };
    expect(previewProgram(snapshot)).toEqual(
      previewProgram({ ...snapshot, catalog: [...request.catalog].reverse() }),
    );
  }
});
it("does not replace a row with a fly or an exercise approved for a different intent", () => {
  const others = catalog.filter((c) => c.id !== "singleArmDumbbellRow");
  expect(
    issues("blocked", {
      catalog: [
        ...others,
        approved("seatedMachineReverseFly", "row"),
        approved("seatedCableRow", "flatPress"),
      ],
    }),
  ).toEqual([{ code: "no-compatible-variant" }]);
});
it("rejects unavailable demos, incompatible measurements and explicit exclusions", () => {
  const withoutRow = catalog.filter((c) => c.id !== "singleArmDumbbellRow");
  expect(
    issues("blocked", {
      catalog: [...withoutRow, { ...row, playable: false }],
    }),
  ).toEqual([{ code: "unplayable", exerciseId: row.id }]);
  expect(
    issues("blocked", {
      catalog: [...withoutRow, { ...row, load: "duration" }],
    }),
  ).toEqual([{ code: "unsupported-log", exerciseId: row.id }]);
  expect(issues("blocked", { excluded: ["singleArmDumbbellRow"] })).toEqual([
    { code: "excluded", exerciseId: "singleArmDumbbellRow" },
  ]);
});
it.each([
  { days: 3 },
  { goal: "strength" as const },
  { priority: "glutes" as const },
  { level: "returning" as const },
])("declines unsupported preferences %o", (change) => {
  expect(
    issues("blocked", { preferences: { ...preferences, ...change } }),
  ).toEqual([{ code: "unsupported-schedule" }]);
});

it("reports a hard time floor even when the bench is absent", () => {
  const causes = issues("blocked", {
    inventory: { ...inventory, flatBench: "absent" },
    preferences: { ...preferences, minutes: 30 },
  });
  expect(causes.filter((c) => c.code === "time-limit")).toHaveLength(2);
  expect(causes).toContainEqual({
    code: "missing-setup",
    exerciseId: "dumbbellBenchPress",
    missing: ["flatBench"],
  });
});
it("reports pending review at the objective level without naming incompatible variations", () => {
  const result = previewProgram({
    ...input,
    catalog: catalog.map((c) => ({ ...c, approvedFor: null })),
  });
  if (result.kind !== "blocked") throw Error("Expected pending review");
  expect(
    result.issues
      .filter((i) => i.location === "A.flatPress")
      .map((i) => i.cause),
  ).toEqual([{ code: "unreviewed" }]);
});

it("selects familiar new variants with a confirmed setup and rejects missing supports", () => {
  const request = {
    preferences: { ...preferences, gear: emptyProfile().training.gear },
    inventory: {
      ...inventory,
      machine: "available" as const,
      smithMachine: "available" as const,
    },
    comparableHistory: ["smithBenchPress" as const],
  };
  const result = previewTrainingProgram(request);
  if (result.kind !== "ready") throw Error(JSON.stringify(result));
  expect(result.week.days[0]?.slots[1]?.exerciseId).toBe("smithBenchPress");
  const other = previewTrainingProgram({
    ...request,
    inventory: { ...request.inventory, smithMachine: "absent" },
  });
  if (other.kind !== "ready") throw Error(JSON.stringify(other));
  expect(other.week.days[0]?.slots[1]?.exerciseId).toBe("dumbbellFloorPress");
  expect(
    other.week.days
      .flatMap((day) => day.slots)
      .every((slot) => !slot.requirements.includes("smithMachine")),
  ).toBe(true);
});
