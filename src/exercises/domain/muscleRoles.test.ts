import { expect, it } from "vitest";
import { muscleRoles, muscleNames } from "./muscleRoles";

it("assigns a single teaching role per muscle in each exercise", () => {
  for (const roles of Object.values(muscleRoles)) {
    const names = [...roles.primary, ...roles.secondary, ...roles.stabilizers];
    expect(roles.primary.length).toBeGreaterThan(0);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names) expect(muscleNames[name]).toBeTruthy();
  }
  expect(muscleRoles.barbellBenchPress.primary).toEqual([
    "pectoralisMajor",
    "tricepsBrachii",
  ]);
  expect(muscleRoles.barbellBenchPress.secondary).toContain("anteriorDeltoid");
});
