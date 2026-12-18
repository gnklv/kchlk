import { expect, it } from "vitest";
import { flexion } from "../../domain/body";
import { getFigureProportions } from "../../domain/proportions";
import { pullUpBar } from "../../illustration/pullUpBar";
import { torso } from "../../illustration/torso";
import { pullUpPose } from "./motion";

it.each([true, false])(
  "raises the chin past the fixed bar without swinging the legs, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = pullUpPose(0, shape);
    const bar = pullUpBar(start)[0]!.rings;
    const [[, barY, barZ], [, radius]] = bar[0]!;
    expect(
      flexion(start.right.shoulder, start.right.elbow, start.right.grip) * 180,
    ).toBeLessThan(8);
    let last = start;
    for (let i = 1; i <= 100; i++) {
      const pose = pullUpPose(i / 100, shape);
      expect(pose.contacts).toEqual(start.contacts);
      expect(pose.right.shoulder[1]).toBeGreaterThan(last.right.shoulder[1]);
      expect(pose.right.ankle[2] - pose.center[2]).toBeCloseTo(
        start.right.ankle[2] - start.center[2],
      );
      expect(pose.right.grip[0]).toBeLessThan(bar[1]![0][0]);
      const face = torso(pose.center, pose.pitch, woman).find(
        (s) => s.group === "face",
      )!;
      for (const [[, y, z], , [, dy, dz]] of face.rings) {
        if (Math.abs(y - barY) <= radius + Math.abs(dy) + 6)
          expect(z + Math.abs(dz)).toBeLessThan(barZ - radius);
      }
      if (i === 100)
        expect(face.rings[0]![0][1]).toBeGreaterThan(barY + radius);
      last = pose;
    }
  },
);
