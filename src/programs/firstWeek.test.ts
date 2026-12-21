import { expect, it } from "vitest";
import { emptyProfile } from "../profile/profile";
import { catalogIds, manifests } from "../exercises/library";
import { estimateDay, weekOptions, toggleExercise } from "./firstWeek";
import type { DraftDay } from "./weekDraft";

const bench = {
  exerciseId: "barbellBenchPress",
  sets: 2,
  restSeconds: 120,
  min: 8,
  max: 12,
} as const;
const plank = {
  ...bench,
  exerciseId: "forearmSidePlank",
  min: 20,
  max: 30,
} as const;
it("limits choices to selected equipment and puts matching priorities first", () => {
  const prefs = emptyProfile().training;
  const options = weekOptions({
    ...prefs,
    gear: ["bodyweight"],
    priority: "core",
  });
  expect(options).toContain("forearmSidePlank");
  expect(options.every((id) => manifests[id].gear === "bodyweight")).toBe(true);
  expect(weekOptions({ ...prefs, priority: "chest" })[0]).toBe(
    bench.exerciseId,
  );
});
it("retains selection order and independent days without assigning a target", () => {
  const a: DraftDay = { slots: [] },
    b: DraftDay = { slots: [] };
  toggleExercise(a, plank.exerciseId);
  toggleExercise(a, bench.exerciseId);
  toggleExercise(b, bench.exerciseId);
  expect(a.slots.map((s) => s.exerciseId)).toEqual([
    plank.exerciseId,
    bench.exerciseId,
  ]);
  toggleExercise(a, bench.exerciseId);
  expect(a.slots).toHaveLength(1);
  expect(b.slots).toEqual([
    { exerciseId: bench.exerciseId, sets: 1, restSeconds: 0 },
  ]);
});
it("allows removing an exercise when the day is full", () => {
  const day: DraftDay = { slots: [] };
  for (const id of catalogIds) toggleExercise(day, id);
  expect(day.slots).toHaveLength(20);
  toggleExercise(day, catalogIds[0]!);
  expect(day.slots).toHaveLength(19);
});
it("counts each side, setup and changes without adding rest after the last set", () => {
  expect(estimateDay([bench, plank])).toEqual({ attempts: 6, minutes: 24 });
  expect(estimateDay([{ ...bench, sets: 5, restSeconds: 300 }])).toEqual({
    attempts: 5,
    minutes: 33,
  });
});
it("allows long holds and excludes empty lines", () => {
  expect(
    estimateDay([
      { ...plank, sets: 1, max: 90 },
      { ...bench, exerciseId: "" },
    ]),
  ).toEqual({ attempts: 2, minutes: 13 });
  expect(estimateDay([])).toBeUndefined();
  expect(estimateDay([{ ...bench, sets: "" }])).toBeUndefined();
});

it.each([
  [0, 12],
  [90, 12],
  [120, 12],
  [180, 13],
  [181, 14],
])(
  "overlaps a %i-second timer with the equipment change",
  (restSeconds, minutes) => {
    expect(
      estimateDay([
        { ...bench, sets: 1, restSeconds },
        { ...bench, exerciseId: "" },
        { ...plank, exerciseId: "forearmPlank", sets: 1, restSeconds: 600 },
      ]),
    ).toEqual({ attempts: 2, minutes });
  },
);
it("uses the outgoing exercise rest at each successive change and ignores trailing blanks", () => {
  expect(
    estimateDay([
      { ...bench, sets: 1, restSeconds: 180 },
      { ...bench, sets: 1, restSeconds: 30 },
      { ...bench, sets: 1, restSeconds: 600 },
      { ...bench, exerciseId: "" },
    ])?.minutes,
  ).toBe(16);
});
