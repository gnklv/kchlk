import { expect, it } from "vitest";
import { weekOverview } from "./weekOverview";
import { validInput } from "./domain/programState";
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

it("shows roles without assigning any automatic credit", () => {
  const week = weekOverview([{ slots: [press, press] }, { slots: [press] }]);
  expect(
    week.muscles.every((row) => row.direct === 0 && row.indirect === 0),
  ).toBe(true);
  const chest = week.muscles.find((row) => row.muscle === "pectoralisMajor")!;
  expect(chest.days).toEqual([0, 1]);
  expect(chest.sources.map((s) => [s.day, s.index])).toEqual([
    [0, 0],
    [0, 1],
    [1, 0],
  ]);
  expect(
    week.muscles.find((r) => r.muscle === "rotatorCuff")?.sources[0]?.role,
  ).toBe("stabilizers");
});
it("keeps user counts independent across muscles and entries", () => {
  const week = weekOverview([
    {
      slots: [
        {
          ...press,
          credits: { pectoralisMajor: "direct", tricepsBrachii: "indirect" },
        },
        { ...press, sets: 1, credits: { tricepsBrachii: "direct" } },
      ],
    },
  ]);
  expect(week.attempts).toBe(4);
  expect(week.muscles.find((m) => m.muscle === "tricepsBrachii")).toMatchObject(
    { direct: 1, indirect: 3 },
  );
  expect(
    week.muscles.find((m) => m.muscle === "pectoralisMajor"),
  ).toMatchObject({ direct: 3, indirect: 0 });
});
it("counts pairs once and preserves indices around blank rows", () => {
  const week = weekOverview([
    { slots: [{ ...press, exerciseId: "" }] },
    {
      slots: [
        { ...press, exerciseId: "" },
        { ...plank, credits: { obliques: "direct" } },
      ],
    },
  ]);
  expect(week.attempts).toBe(4);
  const row = week.muscles.find((m) => m.muscle === "obliques")!;
  expect(row.direct).toBe(2);
  expect(row.sources[0]).toMatchObject({ day: 1, index: 1, perSide: true });
});
it.each([
  null,
  [],
  { rotatorCuff: "direct" },
  { obliques: "direct" },
  { tricepsBrachii: 0.5 },
  { unknown: "direct" },
])("rejects invalid credit data %j", (credits) => {
  const slot = JSON.parse(JSON.stringify({ ...press, credits }));
  expect(validInput({ name: "A", days: [{ slots: [slot] }] })).toBe(false);
});
