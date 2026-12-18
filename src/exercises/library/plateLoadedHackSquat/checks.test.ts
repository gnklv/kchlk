import { expect, it } from "vitest";
import { hackSquatPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { hackSquatSolids } from "../../illustration/hackSquat";
it.each([false, true])(
  "keeps both shoes on the platform and both grips on the carriage, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = hackSquatPose(0, shape);
    let previous = 0;
    for (let i = 0; i <= 100; i++) {
      const pose = hackSquatPose(i / 100, shape);
      const { hub, platform, center } = pose;
      expect(hub[1] - start.hub[1]).toBeCloseTo(start.hub[2] - hub[2], 9);
      expect(platform).toEqual(start.platform);
      const parts = hackSquatSolids(pose, woman);
      const soles = parts.filter((part) => part.color === "var(--sole)");
      expect(soles).toHaveLength(2);
      for (const sole of soles) {
        const [p, width, depth] = sole.rings[0]!;
        expect(p[1] - p[2]).toBeCloseTo(platform[1] - platform[2], 9);
        for (const v of [width, depth]) expect(v[1] - v[2]).toBeCloseTo(0, 9);
      }
      for (const side of ["left", "right"] as const) {
        const { ankle, hip, knee, grip } = pose[side];
        expect(ankle).toEqual(start[side].ankle);
        expect(flexion(hip, knee, ankle)).toBeGreaterThan(previous);
        for (const axis of [1, 2] as const)
          expect(grip[axis] - center[axis]).toBeCloseTo(
            start[side].grip[axis],
            9,
          );
      }
      previous = flexion(pose.right.hip, pose.right.knee, pose.right.ankle);
    }
    expect(previous * 180).toBeGreaterThan(100);
    expect(previous * 180).toBeLessThan(110);
  },
);
