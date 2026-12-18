import { expect, it } from "vitest";
import { shoe } from "./shoe";
import { createIllustrator } from "./surface";

it.each([14, 17, 18])(
  "keeps the outsole flat with ankle height %i",
  (height) => {
    const floor = -210;
    for (const sign of [-1, 1] as const) {
      const parts = shoe([sign * 40, floor + height, 0], sign, true, floor);
      const bottom = parts.find((part) => part.color === "var(--sole)")!
        .rings[0]!;
      expect(bottom.map((v) => v[1])).toEqual([floor, 0, 0]);
      for (const { rings } of parts)
        for (const [center, width, depth] of rings) {
          expect([...center, ...width, ...depth].every(Number.isFinite)).toBe(
            true,
          );
          expect(
            center[1] - Math.hypot(width[1], depth[1]),
          ).toBeGreaterThanOrEqual(floor);
        }
    }
  },
);
it("keeps the diagonal visible on either side of the shoe", () => {
  const render = createIllustrator();
  for (const sign of [-1, 1] as const) {
    const parts = shoe([sign * 40, -194, 0], sign, false);
    for (const azimuthDeg of [55, 90, 125]) {
      const { paths } = render(parts, { azimuthDeg, elevationDeg: 0 });
      expect(paths.map((p) => p.color)).toContain("var(--accent)");
    }
  }
});
