import { expect, it } from "vitest";
import {
  catalogIds,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import { emptyProfile } from "../../profile/profile";
import { emptyJournal, type Session } from "../../training/log";
import { basis } from "../../training/results";
import {
  replacementPool,
  rankReplacements,
  replacementContext,
} from "./replacements";

const bench = "barbellBenchPress",
  dumbbell = "dumbbellBenchPress";
function workout(day: number, pain = false): Session {
  return {
    id: String(day),
    finishedAt: new Date(2025, 2, day, 12).getTime(),
    entries: [
      {
        entryId: "e" + day,
        id: dumbbell,
        basis: basis(dumbbell),
        sets: [{ setId: "s" + day, reps: 10, weight: 15, pain }],
      },
    ],
  };
}
function context(sessions: Session[] = [], favorites: ExerciseId[] = []) {
  return replacementContext(
    { ...emptyJournal(), sessions, favorites },
    emptyProfile().training,
    "2025-03-15",
  );
}
const pool = replacementPool(bench);
it("keeps every catalog suggestion within the same movement, side and timing conventions", () => {
  for (const id of catalogIds) {
    const original = manifests[id];
    for (const row of replacementPool(id)) {
      const variant = manifests[row.id];
      expect(row.id).not.toBe(id);
      expect(variant.family).toBe(original.family);
      expect(variant.sideBasis).toBe(original.sideBasis);
      expect(variant.load === "duration").toBe(original.load === "duration");
      expect(row.primary.length).toBeGreaterThan(0);
      for (const m of row.primary) {
        expect(original.roles.primary).toContain(m);
        expect(variant.roles.primary).toContain(m);
      }
    }
  }
  expect(replacementPool("dumbbellLateralRaise")).toEqual([]);
  expect(replacementPool("forearmPlank")).toEqual([]);
});
it("uses profile gear until the user temporarily changes availability", () => {
  const c = context();
  c.preferences.gear = ["bar"];
  expect(rankReplacements(pool, c, []).map((r) => r.id)).toEqual([
    "inclineBarbellBenchPress",
    "closeGripBarbellBenchPress",
  ]);
  expect(
    rankReplacements(pool, c, [], ["dumbbell"], ["inclineBench"]).map(
      (r) => r.id,
    ),
  ).toEqual([dumbbell, "dumbbellFloorPress"]);
  expect(c.preferences.gear).toEqual(["bar"]);
  expect(rankReplacements(pool, c, [], ["bar"], ["rack"])).toEqual([]);
});
it("never recommends duplicates or a recently painful favorite", () => {
  const c = context([workout(14, true)], [dumbbell]);
  expect(
    rankReplacements(
      pool,
      c,
      ["inclineBarbellBenchPress"],
      ["bar", "dumbbell"],
      ["inclineBench"],
    ).map((row) => row.id),
  ).toEqual(["closeGripBarbellBenchPress", "dumbbellFloorPress"]);
  expect(rankReplacements(pool, c, []).map((r) => r.id)).not.toContain(
    dumbbell,
  );
  expect(
    rankReplacements(pool, context([], [dumbbell]), [dumbbell]).map(
      (r) => r.id,
    ),
  ).not.toContain(dumbbell);
});
it("prefers favorites and familiar exercises over a load convention tie breaker", () => {
  expect(rankReplacements(pool, context(), [])[0]?.id).toBe(
    "inclineBarbellBenchPress",
  );
  expect(rankReplacements(pool, context([], [dumbbell]), [])[0]).toMatchObject({
    id: dumbbell,
    favorite: true,
    sameLoad: false,
  });
  expect(
    rankReplacements(pool, context([workout(7), workout(14)]), [])[0],
  ).toMatchObject({ id: dumbbell, familiar: true });
  expect(
    rankReplacements(pool, context([workout(7), workout(7)]), [])[0]?.id,
  ).not.toBe(dumbbell);
});
it("keeps a closer primary muscle match ahead of a favorite", () => {
  const rows = rankReplacements(
    replacementPool("romanianBarbellDeadlift"),
    context([], ["conventionalBarbellDeadlift"]),
    [],
  );
  expect(rows[0]?.id).toBe("dumbbellRomanianDeadlift");
  expect(
    replacementPool("conventionalBarbellDeadlift").find(
      (r) => r.id === "dumbbellRomanianDeadlift",
    )?.lost,
  ).toContain("quadriceps");
});
it("identifies a profile focus without expanding to another family", () => {
  const c = context();
  c.preferences.priority = "glutes";
  const rows = rankReplacements(replacementPool("barbellSquat"), c, []);
  expect(rows).toHaveLength(4);
  expect(rows.every((r) => r.priority)).toBe(true);
  expect(rows.map((r) => r.id)).not.toContain("barbellHipThrust");
});
