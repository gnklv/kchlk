import { expect, it } from "vitest";
import { createProjection } from "./projection";
import { getDumbbellBicepsCurlArm } from "../domain/dumbbellBicepsCurl";

it.each([
  [0, 0, -2, -3, 5],
  [90, 0, 5, -3, 2],
  [180, 0, 2, -3, -5],
  [180, 90, 2, -5, 3],
])(
  "projects azimuth %i and elevation %i",
  (azimuthDeg, elevationDeg, x, y, depth) => {
    const result = createProjection({ azimuthDeg, elevationDeg })([2, 3, 5]);
    expect(result.x).toBeCloseTo(x);
    expect(result.y).toBeCloseTo(y);
    expect(result.depth).toBeCloseTo(depth);
  },
);
it("preserves arm length across oblique views when depth is included", () => {
  for (const azimuthDeg of [0, 45, 70, 90]) {
    for (const elevationDeg of [0, 10, 25]) {
      const project = createProjection({ azimuthDeg, elevationDeg });
      for (let frame = 0; frame <= 100; frame++) {
        const pose = getDumbbellBicepsCurlArm(frame / 100, 42);
        const a = project(pose.elbow),
          b = project(pose.grip);
        expect(Math.hypot(a.x - b.x, a.y - b.y, a.depth - b.depth)).toBeCloseTo(
          73,
        );
      }
    }
  }
});
