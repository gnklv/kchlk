import { expect, it } from "vitest";
import { emptyFilters, search, catalogIds } from "./catalog";
import { exerciseIds } from "../exercises/library";
import { readRoute } from "../navigation";
import { exerciseViews } from "../exercises/presentation/exerciseViews";
it("lists every movement with a unique direct link and a workout preview", () => {
  expect([...catalogIds].sort()).toEqual([...exerciseIds].sort());
  for (const id of catalogIds) {
    const path = exerciseViews[id].path;
    expect(readRoute(new URL("https://example.org" + path + "/"))).toEqual({
      page: "exercises",
      exercise: id,
    });
    expect(
      readRoute(new URL("https://example.org/workout?view=" + path.slice(1))),
    ).toEqual({ page: "workout", exercise: id });
  }
  expect(
    readRoute(new URL("https://example.org/history?view=unknown")).exercise,
  ).toBeUndefined();
});
it("matches Russian and English terms, including muscle roles", () => {
  const results = (query: string) => search({ ...emptyFilters(), query }, []);
  expect(results(" лежА   жим ")).toEqual([
    "barbellBenchPress",
    "dumbbellBenchPress",
    "lyingEzBarTricepsExtension",
    "closeGripBarbellBenchPress",
    "dumbbellFloorPress",
    "smithBenchPress",
  ]);
  for (const query of ["Трицепс штанга", "barbell triceps"])
    expect(results(query)).toEqual([
      "barbellBenchPress",
      "inclineBarbellBenchPress",
      "lyingEzBarTricepsExtension",
      "standingBarbellOverheadPress",
      "closeGripBarbellBenchPress",
    ]);
  expect(results("rotator cuff bench")).toEqual([
    "barbellBenchPress",
    "dumbbellBenchPress",
    "inclineBarbellBenchPress",
    "inclineDumbbellBenchPress",
    "closeGripBarbellBenchPress",
    "smithBenchPress",
    "inclineSmithBenchPress",
  ]);
});
it("combines favorites, group and equipment", () => {
  const filters = {
    ...emptyFilters(),
    starred: true,
    gear: "dumbbell",
    group: "arms",
  } as const;
  expect(search(filters, catalogIds)).toEqual([
    "dumbbellBicepsCurl",
    "standingDumbbellHammerCurl",
    "inclineDumbbellBicepsCurl",
    "seatedConcentrationCurl",
    "seatedDumbbellWristCurl",
    "seatedReverseDumbbellWristCurl",
  ]);
  expect(search(filters, [])).toEqual([]);
});
