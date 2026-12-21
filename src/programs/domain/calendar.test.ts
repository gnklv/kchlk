import { expect, it } from "vitest";
import {
  completionDate,
  localDate,
  monthGrid,
  shiftMonth,
  validPlannedDate,
} from "./calendar";

it("lays out Monday-first months across leap years and year boundaries", () => {
  expect(monthGrid("2024-02-29")).toEqual({ offset: 3, count: 29 });
  expect(monthGrid("2025-06-01")).toEqual({ offset: 6, count: 30 });
  expect(shiftMonth("2025-12-31", 1)).toBe("2026-01-01");
  expect(shiftMonth("2026-01-01", -1)).toBe("2025-12-01");
  expect(localDate(new Date(2026, 0, 2))).toBe("2026-01-02");
});
it("accepts only real civil dates with a zone", () => {
  const date = "2024-02-29";
  expect(validPlannedDate({ date, zone: "UTC" })).toBe(true);
  expect(validPlannedDate({ date, zone: " " })).toBe(false);
  for (const invalid of [
    "2024-2-29",
    "2025-02-29",
    "2026-04-31",
    "0000-01-01",
    "2026-10-01T00:00:00Z",
  ])
    expect(validPlannedDate({ date: invalid, zone: "UTC" })).toBe(false);
});
it("compares completion in the planned zone and falls back for unavailable zones", () => {
  const at = Date.parse("2026-03-09T04:30:00Z");
  expect(completionDate(at, "America/New_York")).toBe("2026-03-09");
  expect(completionDate(at, "America/Chicago")).toBe("2026-03-08");
  expect(completionDate(at, "Unknown/Zone")).toBe(localDate(new Date(at)));
});
