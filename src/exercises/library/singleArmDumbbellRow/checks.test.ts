import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { rowBench, supportPalm } from "../../illustration/rowBench";
import { singleRowPose } from "./motion";
it.each([false, true])(
  "keeps the supporting palm, knee and opposite foot planted, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (p: number) => singleRowPose(p, shape);
    const start = at(0);
    const pad = rowBench()[0]!.rings;
    const [origin, width, depth] = pad[2]!;
    const top = origin[1] + depth[1];
    for (const [center, w, d] of supportPalm(start.left.grip)[0]!.rings) {
      expect(center[1] - d[1]).toBeCloseTo(top);
      expect(Math.abs(center[0] - origin[0]) + w[0]).toBeLessThan(width[0]);
      expect(center[2]).toBeLessThan(pad.at(-1)![0][2]);
    }
    expect(start.left.knee[1] - 14).toBeCloseTo(top);
    expect(start.left.ankle[2] + 18).toBeLessThan(pad[0]![0][2]);
    expect(start.right.ankle[1] - 18).toBe(start.floorY);
    let previous = start;
    for (let i = 1; i <= 100; i++) {
      const pose = at(i / 100);
      expect(pose.left).toEqual(start.left);
      expect(pose.right.ankle).toEqual(start.right.ankle);
      expect(pose.right.shoulder[1]).toBeGreaterThan(
        previous.right.shoulder[1],
      );
      expect(pose.right.grip[1]).toBeGreaterThan(previous.right.grip[1]);
      expect(pose.right.grip[0] - 15).toBeGreaterThan(origin[0] + width[0]);
      previous = pose;
    }
  },
);
