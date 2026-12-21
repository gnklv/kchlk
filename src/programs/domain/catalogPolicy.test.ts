import {
  assessReplacement,
  replacementDecision,
  reviewTargets,
  planningAllowed,
} from "./catalogPolicy";
import { families, prescribe } from "./prescription";
import type { Inventory } from "./model";
import type { Template } from "./templates";
import { expect, it } from "vitest";
import { exerciseIds, manifests } from "../../exercises/library";
import { expansion } from "../../exercises/library/expansion";
import { emptyProfile } from "../../profile/profile";
import { availableAt, newGym } from "../../profile/gyms";
import { needsStation } from "../../training/results";
import { warmupKind } from "../../training/warmup";
import { planningCatalog, projectCandidate } from "../adapters/catalog";
import { weekOptions } from "../firstWeek";
import { applyProgram } from "./program";
import { emptyJournal } from "../../training/log";
import { starters } from "../starterCatalog";
import { compatibleReplacement } from "./programState";
import { replacementPool } from "./replacements";
import { collectOptions } from "./selection";

it("keeps the original planning and substitution pools isolated from catalog expansion", () => {
  const baseline = exerciseIds.filter((id) => !Object.hasOwn(expansion, id));
  expect(planningCatalog().map((c) => c.id)).toEqual(baseline);
  for (const plan of starters)
    for (const id of plan.days.flat()) expect(baseline).toContain(id);
  for (const id of exerciseIds) {
    const pool = replacementPool(id);
    if (!baseline.includes(id)) expect(pool).toHaveLength(0);
    for (const row of pool) expect(baseline).toContain(row.id);
  }
  expect(compatibleReplacement("smithBenchPress", "barbellBenchPress")).toBe(
    false,
  );
  expect(compatibleReplacement("barbellBenchPress", "smithBenchPress")).toBe(
    false,
  );
  expect(compatibleReplacement("barbellBenchPress", "dumbbellBenchPress")).toBe(
    true,
  );
});

it("does not accept catalog-only variants even from an injected planner catalog", () => {
  const catalog = (["barbellBenchPress", "smithBenchPress"] as const).map(
    (id) => ({
      ...projectCandidate(id, manifests[id], true),
      family: "horizontalPress",
      approvedFor: ["flatPress"] as const,
    }),
  );
  const { groups } = collectOptions(
    {
      id: "test",
      version: 1,
      rest: 90,
      days: [[{ objective: "flatPress", sets: 2, range: [6, 8] }]],
    },
    { catalog, inventory: {}, preferences: emptyProfile().training },
  );
  expect(groups[0]!.options.map((o) => o.slot.exerciseId)).toEqual([
    "barbellBenchPress",
  ]);
});

it("uses station plate settings and the matching bench for Smith lifts", () => {
  const gym = newGym("club", ["machine"]);
  const prefs = { ...emptyProfile().training, gear: gym.gear, gym };
  for (const id of [
    "smithBenchPress",
    "inclineSmithBenchPress",
    "smithSquat",
  ] as const) {
    expect(warmupKind(id)).toBe("plates");
    expect(needsStation(id)).toBe(true);
    expect(availableAt(id, prefs)).toBe(true);
    expect(availableAt(id, { ...prefs, gear: ["bar"] })).toBe(false);
    gym.unavailable = ["smithMachine"];
    expect(availableAt(id, prefs)).toBe(false);
    gym.unavailable = [];
  }
  gym.unavailable = ["inclineBench"];
  expect(availableAt("inclineSmithBenchPress", prefs)).toBe(false);
  expect(availableAt("smithBenchPress", prefs)).toBe(true);
  gym.unavailable = ["flatBench"];
  expect(availableAt("smithBenchPress", prefs)).toBe(false);
  expect(availableAt("smithSquat", prefs)).toBe(true);
});

it("keeps all variants available for manual programming in an equipped gym", () => {
  const available = weekOptions(emptyProfile().training);
  for (const id of Object.keys(expansion)) expect(available).toContain(id);
  const journal = applyProgram(
    emptyJournal(),
    {
      kind: "save",
      input: {
        name: "Manual",
        days: [
          {
            slots: [
              {
                exerciseId: "weightedPronatedPullUp",
                sets: 2,
                restSeconds: 90,
              },
            ],
          },
          {
            slots: [
              { exerciseId: "smithBenchPress", sets: 2, restSeconds: 90 },
            ],
          },
        ],
      },
    },
    () => crypto.randomUUID(),
    1,
  );
  expect(
    journal?.programs?.versions[0]?.days.map((d) => d.slots[0]?.load),
  ).toEqual(["addedWeight", "plates"]);
});

it("keeps every directed decision consistent with both the picker and the write path", () => {
  const mismatches: string[] = [];
  for (const from of exerciseIds) {
    const offered = new Set(replacementPool(from).map((r) => r.id));
    for (const to of exerciseIds) {
      const eligible = replacementDecision(from, to) === "eligible";
      if (
        eligible !== offered.has(to) ||
        eligible !== compatibleReplacement(from, to)
      )
        mismatches.push(from + " -> " + to);
    }
  }
  expect(mismatches).toEqual([]);
  expect(replacementDecision("latPulldown", "weightedPronatedPullUp")).toBe(
    "load-mode",
  );
  expect(
    replacementDecision("straightBarCablePushdown", "singleArmCablePushdown"),
  ).toBe("side");
  expect(replacementDecision("smithBenchPress", "barbellBenchPress")).toBe(
    "pending-review",
  );
  expect(
    replacementDecision("assistedParallelBarDip", "weightedParallelBarDip"),
  ).toBe("load-mode");
});

it("screens proposed slots against the actual family, units and working side", () => {
  for (const [key, objective] of Object.entries(reviewTargets)) {
    const id = key as keyof typeof reviewTargets;
    const m = manifests[id];
    expect(m.family).toBe(families[objective]);
    const candidate = projectCandidate(id, m, true);
    const sets = prescribe(
      { objective, sets: 2, range: [8, 12] },
      candidate,
      90,
      false,
    );
    expect(sets).toHaveLength(m.sideBasis ? 4 : 2);
    expect(planningAllowed(id)).toBe(false);
  }
});

it("checks equipment, current approval, volume and objective independently of replacements", () => {
  const id = "smithBenchPress";
  const original = manifests[id];
  const approval = {
    revision: 1,
    objectives: ["flatPress"] as const,
    volume: {
      direct: ["pectoralisMajor"] as const,
      indirect: ["tricepsBrachii"] as const,
    },
  };
  try {
    manifests[id] = {
      ...original,
      review: "reviewed",
      planning: { revision: 1, approval },
    };
    const candidate = projectCandidate(id, manifests[id], true);
    expect(planningCatalog().some((c) => c.id === id)).toBe(true);
    expect(replacementPool(id)).toEqual([]);
    expect(planningAllowed(id, "row", 1)).toBe(false);
    expect(planningAllowed(id, "flatPress", 2)).toBe(false);
    const template: Template = {
      id: "test",
      version: 1,
      rest: 90,
      days: [
        [{ required: id, objective: "flatPress", sets: 2, range: [8, 12] }],
      ],
    };
    const options = (inventory: Inventory) =>
      collectOptions(template, {
        catalog: [{ ...candidate, requirements: [], volume: undefined }],
        preferences: emptyProfile().training,
        inventory,
      });
    expect(options({ smithMachine: "absent" }).blocked[0]?.cause.code).toBe(
      "missing-setup",
    );
    const option = options({}).groups[0]!.options[0]!;
    expect(option.unknown).toEqual(
      expect.arrayContaining(["machine", "smithMachine", "flatBench"]),
    );
    expect(option.mapping).toEqual(approval.volume);
    manifests[id] = { ...manifests[id], planning: { revision: 2, approval } };
    expect(planningAllowed(id)).toBe(false);
    manifests[id] = {
      ...manifests[id],
      planning: { revision: 1, approval: { ...approval, volume: undefined } },
    };
    expect(planningAllowed(id)).toBe(false);
  } finally {
    manifests[id] = original;
  }
});

it("requires the reviewed direction and both current revisions even for two variants with the same load", () => {
  const from = "neutralGripLatPulldown",
    to = "supinatedLatPulldown";
  const a = manifests[from],
    b = manifests[to];
  const pairs = [{ from, to, sourceRevision: 1, targetRevision: 1 }] as const;
  try {
    expect(assessReplacement(from, to, pairs)).toBe("pending-review");
    manifests[from] = { ...a, review: "reviewed" };
    manifests[to] = { ...b, review: "reviewed" };
    expect(assessReplacement(from, to, pairs)).toBe("eligible");
    expect(assessReplacement(to, from, pairs)).toBe("pending-pair");
    expect(planningAllowed(to)).toBe(false);
    manifests[to] = { ...b, review: "reviewed", planning: { revision: 2 } };
    expect(assessReplacement(from, to, pairs)).toBe("pending-pair");
  } finally {
    manifests[from] = a;
    manifests[to] = b;
  }
});
