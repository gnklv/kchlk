import { expect, it } from "vitest";
import { blockStatus, validBlock } from "./trainingBlock";
it("uses calendar days, including a leap day, and includes the last day", () => {
  const b = { start: "2024-02-28", weeks: 4 } as const;
  expect(blockStatus(b, "2024-03-05").week).toBe(1);
  expect(blockStatus(b, "2024-03-06").week).toBe(2);
  expect(blockStatus(b, "2024-03-26")).toMatchObject({
    end: "2024-03-26",
    week: 4,
    finished: false,
  });
  expect(blockStatus(b, "2024-03-27").finished).toBe(true);
});
it("rejects invalid imported block dates and unsupported periods", () => {
  expect(validBlock({ start: "2025-02-29", weeks: 8 })).toBe(false);
  expect(validBlock({ start: "2025-03-01", weeks: 5 as 4 })).toBe(false);
});
