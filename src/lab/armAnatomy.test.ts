import { expect, it } from "vitest";
import { buildForearm, buildUpperArm, getBicepsShape } from "./armAnatomy";
import { getDumbbellBicepsCurlArm } from "../exercises/domain/dumbbellBicepsCurl";
import { createProjection } from "../exercises/presentation/projection";
import { getFigureProportions } from "./proportions";

it.each([true, false])(
  "shortens the belly and rounds the arm in flexion (woman=%s)",
  (woman) => {
    const { armRadius } = getFigureProportions(woman);
    const relaxed = getBicepsShape(0, armRadius, 1);
    const flexed = getBicepsShape(1, armRadius, 1);
    expect(flexed.tip).toBeLessThan(relaxed.tip);
    expect(flexed.width).toBeGreaterThan(relaxed.width);
    expect(flexed.front).toBeGreaterThan(relaxed.front);
  },
);
it("keeps the muscle peak inside the arm through the full cycle", () => {
  for (const azimuthDeg of [0, 45, 70, 90]) {
    const side = Math.sin((azimuthDeg * Math.PI) / 180);
    const project = createProjection({ azimuthDeg, elevationDeg: 25 });
    for (const woman of [true, false]) {
      const { shoulderOffset, armRadius } = getFigureProportions(woman);
      for (let i = 0; i <= 100; i++) {
        const arm = getDumbbellBicepsCurlArm(i / 100, shoulderOffset);
        const shape = getBicepsShape(arm.progress, armRadius, side);
        expect(shape.center + shape.width).toBeLessThan(shape.front);
        const upper = buildUpperArm(
          project(arm.shoulder),
          project(arm.elbow),
          arm.progress,
          armRadius,
          side,
        );
        expect(Object.values(upper).join("")).not.toMatch(/NaN|Infinity/);
      }
    }
  }
});
it("handles a forearm pointing directly at the viewer", () => {
  const point = { x: 0, y: 0 };
  expect(buildForearm(point, point).transform).not.toMatch(/NaN|Infinity/);
});
