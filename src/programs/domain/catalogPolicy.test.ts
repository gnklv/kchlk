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
