import { expect, it } from "vitest";
import { getFigureProportions } from "./proportions";

it("preserves the intended shoulder and hip silhouettes in front view", () => {
  const woman = getFigureProportions(true);
  const man = getFigureProportions(false);
  expect(woman.shoulderOffset + woman.armRadius).toBeLessThan(
    woman.hipOffset + woman.thighRadius,
  );
  expect(man.shoulderOffset + man.armRadius).toBeGreaterThan(
    man.hipOffset + man.thighRadius,
  );
});
