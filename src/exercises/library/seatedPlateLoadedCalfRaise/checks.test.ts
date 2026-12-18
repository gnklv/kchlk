import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { seatedCalfPose } from "./motion";
it.each([true, false])(
  "keeps seated heels moving with the carriage and forefeet planted, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (t: number) => seatedCalfPose(t, shape);
    const start = at(0);
    let previous = start;
    expect(start.right.heel[1]).toBeLessThan(start.step[1]);
    for (let i = 1; i <= 100; i++) {
      const pose = at(i / 100);
      expect(pose.padY).toBeGreaterThan(previous.padY);
      const c = Math.cos(pose.angle),
        s = Math.sin(pose.angle);
      for (const key of ["left", "right"] as const) {
        const { hip, knee, ankle, forefoot, heel } = pose[key];
        expect(heel[1]).toBeGreaterThan(previous[key].heel[1]);
        expect(forefoot).toEqual(start[key].forefoot);
        expect(ankle[1] - 17 * c + 26 * s).toBeCloseTo(forefoot[1], 8);
        expect(ankle[2] + 17 * s + 26 * c).toBeCloseTo(forefoot[2], 8);
        expect(Math.abs(flexion(hip, knee, ankle) * 180 - 90)).toBeLessThan(18);
      }
      previous = pose;
    }
    expect(previous.right.heel[1]).toBeGreaterThan(start.step[1]);
  },
);
