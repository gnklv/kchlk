import { expect, it } from "vitest";
import { exerciseIds, isExerciseId, manifests, loadMovement } from "./index";
import { getFigureProportions } from "../domain/proportions";

it("keeps route names and ordering unambiguous", () => {
  const entries = Object.values(manifests);
  for (const key of ["slug", "catalogOrder", "labOrder"] as const)
    expect(new Set(entries.map((m) => m[key])).size).toBe(entries.length);
  for (const key of ["__proto__", "constructor", "toString", null, 42])
    expect(isExerciseId(key)).toBe(false);
});

it.each(exerciseIds)(
  "publishes a usable manifest and poster for %s",
  async (id) => {
    const { slug, labels, views, priorities, roles, initialFraction } =
      manifests[id];
    expect(isExerciseId(id)).toBe(true);
    expect(slug).toMatch(/^[a-z]+(?:-[a-z0-9]+)*$/);
    expect([
      "history",
      "workout",
      "lab",
      "design-system",
      "dynamics",
      "proportions",
      "triceps",
      "woman",
    ]).not.toContain(slug);
    expect(roles.primary.length).toBeGreaterThan(0);
    expect(new Set(priorities).size).toBe(priorities.length);
    for (const pair of [
      labels.name,
      labels.muscles,
      ...labels.phases,
      ...views.presets.map((p) => p.label),
    ])
      for (const text of pair) expect(text.trim()).not.toBe("");
    expect(initialFraction).toBeGreaterThanOrEqual(0);
    expect(initialFraction).toBeLessThanOrEqual(1);
    const movement = await loadMovement(id);
    const sample = movement.repetition.sample(
      movement.repetition.turnaround * initialFraction,
    );
    for (const woman of [false, true])
      expect(
        movement
          .frame(sample, getFigureProportions(woman))
          .marker.every(Number.isFinite),
      ).toBe(true);
  },
);
