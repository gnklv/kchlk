import { expect, it } from "vitest";
import { catalogIds } from "./catalog";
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
  expect(updated[0]).toBe("latPulldown");
  expect(updated[1]).toBe("seatedCableRow");
  expect(updated[2]).toBe("straightBarCablePushdown");
  expect(updated[3]).toBe("straightArmCablePulldown");
  expect(updated.slice(4, 6)).toEqual(ordered.slice(0, 2));
  expect(new Set(updated)).toEqual(new Set(catalogIds));
  expect(catalogIds[0]).toBe("barbellBenchPress");
});
