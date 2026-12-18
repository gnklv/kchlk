import { expect, it } from "vitest";
import { catalog, catalogIds } from "./catalog";
import { prioritize } from "./personalization";
import { emptyProfile } from "../profile/profile";
it("prioritizes machine exercises while keeping them discoverable for older profiles", () => {
  const prefs = emptyProfile().training;
  prefs.gear = ["bar", "dumbbell", "cable"];
  expect(prioritize(catalogIds, prefs)).toContain("seatedMachineLegExtension");
  prefs.gear = ["machine"];
  expect(prioritize(catalogIds, prefs)[0]).toBe("seatedMachineLegExtension");
});
it("keeps default order and all results for guests", () => {
  expect(prioritize(catalogIds, emptyProfile().training)).toEqual(catalogIds);
  expect(prioritize(catalogIds)).toEqual(catalogIds);
});
it("uses glute roles and ranks matching gear without hiding alternatives", () => {
  const prefs = emptyProfile().training;
  prefs.priority = "glutes";
  const ordered = prioritize(catalogIds, prefs);
  expect(ordered.slice(0, 2)).toEqual([
    "barbellSquat",
    "conventionalBarbellDeadlift",
  ]);
  prefs.gear = ["cable"];
  const updated = prioritize(catalogIds, prefs);
  expect(updated[0]).toBe("standingCableHipAbduction");
  const cable = ordered.filter((id) => catalog[id].gear === "cable");
  expect(updated.slice(0, cable.length)).toEqual(cable);
  expect(updated.slice(cable.length, cable.length + 2)).toEqual(
    ordered.slice(0, 2),
  );
  expect(new Set(updated)).toEqual(new Set(catalogIds));
  expect(catalogIds[0]).toBe("barbellBenchPress");
});
