import { expect, it } from "vitest";
import { weekOverview } from "./weekOverview";
const press = {
  exerciseId: "barbellBenchPress",
  sets: 3,
  restSeconds: 90,
} as const;
const plank = {
  exerciseId: "forearmSidePlank",
  sets: 2,
  restSeconds: 0,
} as const;
it("counts each attempt once including repeated entries and separate sides", () => {
  const week = weekOverview(
    [{ slots: [press, plank] }, { slots: [press] }],
    15,
  );
  expect(week.attempts).toBe(10);
  expect(week.minutes).toBe(34);
  expect(week.days.map((d) => d.extra)).toEqual([5, 0]);
  expect(week.groups).toEqual([
    ["chest", 6],
    ["core", 4],
  ]);
  expect(week.incomplete).toBe(false);
});
it("counts selected lines but excludes invalid day estimates", () => {
  const empty = { ...press, exerciseId: "" } as const;
  const week = weekOverview([
    { slots: [empty] },
    { slots: [press, empty] },
    { slots: [plank, { ...press, sets: "" }] },
  ]);
  expect(week.incomplete).toBe(true);
  expect(week.minutes).toBe(14);
  expect(week.groups).toEqual([["chest", 3]]);
  expect(week.attempts).toBe(3);
  expect(week.days.map((d) => d.extra)).toEqual([0, 0, 0]);
});
it("uses the same rounded daily estimates for long holds and exact budget limits", () => {
  const week = weekOverview(
    [{ slots: [{ ...plank, max: 76 }] }, { slots: [{ ...plank, max: 76 }] }],
    14,
  );
  expect(week.minutes).toBe(28);
  expect(week.days[0]?.extra).toBe(0);
  expect(week.attempts).toBe(8);
});
