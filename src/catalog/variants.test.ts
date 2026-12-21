import { effectScope, ref } from "vue";
import { expect, it } from "vitest";
import {
  exerciseIds,
  loadMovement,
  type ExerciseId,
  type Movement,
} from "../exercises/library";
import { variantGroups, variantsFor, transferCycle } from "./variants";
import { useVariant } from "./useVariant";

it("keeps each exact exercise in at most one complete group", () => {
  const ids = variantGroups.flatMap((group) => group.ids);
  expect(new Set(ids).size).toBe(ids.length);
  for (const { ids, axes } of variantGroups) {
    expect(ids.length).toBeGreaterThan(1);
    if (axes)
      expect(axes.reduce((total, axis) => total * axis.options.length, 1)).toBe(
        ids.length,
      );
    for (const id of ids) {
      expect(exerciseIds).toContain(id);
      for (const control of variantsFor(id)?.controls ?? []) {
        expect(control.options[control.selected]?.id).toBe(id);
        for (const option of control.options) expect(ids).toContain(option.id);
      }
    }
  }
});

it("keeps the other axis fixed when changing a bench press", () => {
  const controls = variantsFor("inclineDumbbellBenchPress")!.controls!;
  expect(controls[0]!.options[0]!.id).toBe("inclineBarbellBenchPress");
  expect(controls[1]!.options[0]!.id).toBe("dumbbellBenchPress");
});

it("keeps both bench settings across all three implements", () => {
  const smith = variantsFor("smithBenchPress")!.controls!;
  expect(smith[0]!.options.map((o) => o.id)).toEqual([
    "barbellBenchPress",
    "dumbbellBenchPress",
    "smithBenchPress",
  ]);
  expect(smith[1]!.options[1]!.id).toBe("inclineSmithBenchPress");
  expect(
    variantsFor("inclineSmithBenchPress")!.controls![0]!.options.map(
      (o) => o.id,
    ),
  ).toEqual([
    "inclineBarbellBenchPress",
    "inclineDumbbellBenchPress",
    "inclineSmithBenchPress",
  ]);
});

it("switches dip loading and wrist orientation explicitly", () => {
  expect(
    variantsFor("weightedParallelBarDip")!.controls![0]!.options.map(
      (o) => o.id,
    ),
  ).toEqual([
    "parallelBarDip",
    "weightedParallelBarDip",
    "assistedParallelBarDip",
  ]);
  expect(
    variantsFor("seatedDumbbellWristCurl")!.controls![0]!.options[1]!.id,
  ).toBe("seatedReverseDumbbellWristCurl");
});
it("lists irregular movements without offering impossible combinations", () => {
  for (const id of [
    "singleLegDumbbellRomanianDeadlift",
    "standingDumbbellShoulderPress",
    "wideGripCableRow",
    "dumbbellFloorPress",
  ] as const) {
    expect(variantsFor(id)?.ids).toContain(id);
    expect(variantsFor(id)?.controls).toBeUndefined();
  }
  expect(variantsFor("dumbbellFloorPress")?.ids).toContain(
    "closeGripBarbellBenchPress",
  );
  expect(variantsFor("barbellBenchPress")?.ids).not.toContain(
    "dumbbellFloorPress",
  );
  expect(variantsFor("dumbbellShrug")).toBeUndefined();
});

it("preserves elapsed phase fraction across different movement timings", () => {
  expect(transferCycle(0.2, 0.4, 0.6)).toBeCloseTo(0.3);
  expect(transferCycle(0.7, 0.4, 0.6)).toBeCloseTo(0.8);
  expect(transferCycle(0, 0, 0)).toBe(0);
});

it("leaves an unavailable selection unchanged and ignores late motion loads", async () => {
  const scope = effectScope();
  const current = ref<ExerciseId>("barbellBenchPress");
  let resolve!: (motion: Movement) => void;
  const delayed = new Promise<Movement>((done) => (resolve = done));
  const selection = scope.run(() =>
    useVariant(
      () => current.value,
      (id) => {
        current.value = id;
      },
      async (id) => {
        if (id === "inclineBarbellBenchPress") throw Error("offline");
        if (id === "dumbbellBenchPress") return delayed;
        return loadMovement(id);
      },
    ),
  )!;
  try {
    await selection.pick("inclineBarbellBenchPress");
    expect(selection.unavailable.value).toBe("inclineBarbellBenchPress");
    expect(current.value).toBe("barbellBenchPress");
    const first = selection.pick("dumbbellBenchPress");
    await selection.pick("inclineDumbbellBenchPress");
    resolve(await loadMovement("dumbbellBenchPress"));
    await first;
    expect(current.value).toBe("inclineDumbbellBenchPress");
    expect(selection.prepared.value).toBe(await loadMovement(current.value));
    expect(selection.pending.value).toBeUndefined();
  } finally {
    scope.stop();
  }
});
