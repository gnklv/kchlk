import {
  replacementDecision,
  draftRule,
  planningAllowed,
} from "./catalogPolicy";
import { families } from "./prescription";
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

import { compatibleReplacement } from "./programState";
import { replacementPool } from "./replacements";
import { collectOptions } from "./selection";

it("uses the full catalog for drafts and compatible substitutions", () => {
  expect(planningCatalog().map((c) => c.id)).toEqual(exerciseIds);
  expect(compatibleReplacement("smithBenchPress", "barbellBenchPress")).toBe(
    true,
  );
  expect(compatibleReplacement("barbellBenchPress", "smithBenchPress")).toBe(
    true,
  );
});
it("rejects stale draft revisions even from an injected planner catalog", () => {
  const catalog = planningCatalog()
    .filter((c) => ["barbellBenchPress", "smithBenchPress"].includes(c.id))
    .map((c) => (c.id === "smithBenchPress" ? { ...c, revision: 2 } : c));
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
    "eligible",
  );
  expect(
    replacementDecision("assistedParallelBarDip", "weightedParallelBarDip"),
  ).toBe("load-mode");
});

it("matches draft objectives to movement families and current revisions", () => {
  for (const id of exerciseIds) {
    const draft = draftRule(id);
    if (!draft) continue;
    expect(families[draft.objective]).toBe(manifests[id].family);
    expect(planningAllowed(id, draft.objective, draft.revision)).toBe(true);
    expect(planningAllowed(id, draft.objective, draft.revision + 1)).toBe(
      false,
    );
  }
  expect(draftRule("inclineSmithBenchPress")).toBeUndefined();
  expect(draftRule("sumoBarbellDeadlift")).toBeUndefined();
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
    expect(replacementPool(id).length).toBeGreaterThan(0);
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
    expect(planningAllowed(id, "flatPress", 1)).toBe(false);
    manifests[id] = {
      ...manifests[id],
      planning: { revision: 1, approval: { ...approval, volume: undefined } },
    };
    expect(planningAllowed(id, "flatPress", 1)).toBe(false);
  } finally {
    manifests[id] = original;
  }
});
