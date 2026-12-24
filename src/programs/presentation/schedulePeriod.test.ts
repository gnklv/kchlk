import { expect, it } from "vitest";
import { schedulePeriod } from "./schedulePeriod";
import { formatBlockDates } from "./formatPlanDate";

const block = { start: "2026-12-24", weeks: 6 } as const;

it("keeps the saved period across scheduling days, including both boundaries", () => {
  const period = schedulePeriod(block, "2027-01-20")!;
  expect(period).toMatchObject({ ...block, end: "2027-02-03" });
  expect(period.outside("2026-12-23")).toBe(true);
  expect(period.outside(block.start)).toBe(false);
  expect(period.outside(period.end)).toBe(false);
  expect(period.outside("2027-02-04")).toBe(true);
  expect(schedulePeriod(block, period.end)?.end).toBe(period.end);
});

it("does not present a previous or absent block as the current schedule", () => {
  expect(schedulePeriod(block, "2027-02-04")).toBeUndefined();
  expect(schedulePeriod(undefined, block.start)).toBeUndefined();
});

it("disambiguates block dates across New Year", () => {
  expect(formatBlockDates(block.start, "2027-02-03")).toMatch(/2026.*2027/);
  expect(formatBlockDates("2027-01-01", "2027-01-28")).not.toContain("2027");
});
