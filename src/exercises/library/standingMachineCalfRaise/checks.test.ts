import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { calfRaisePose, step } from "./motion";
import { calfStation } from "../../illustration/calfStation";
it.each([false, true])(
  "keeps forefeet on the fixed round step and lifts the carriage without knee drive, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = calfRaisePose(0, shape);
    const bend = ({ hip, knee, ankle }: typeof start.right) =>
      180 * flexion(hip, knee, ankle);
    expect(bend(start.right)).toBeLessThan(7);
    expect(start.right.heel[1]).toBeLessThan(step.y + step.radius);
    let last = start;
    for (let i = 1; i <= 120; i++) {
      const pose = calfRaisePose(i / 120, shape);
      expect(calfStation(pose)[0]).toEqual(calfStation(start)[0]);
      for (const key of ["left", "right"] as const) {
        const side = pose[key];
        const { forefoot, heel, pad, grip } = side;
        const y = forefoot[1] - step.y,
          z = forefoot[2] - step.z;
        expect(Math.hypot(y, z)).toBeCloseTo(step.radius, 9);
        expect(
          y * (heel[1] - forefoot[1]) + z * (heel[2] - forefoot[2]),
        ).toBeCloseTo(0, 8);
        expect(heel[1]).toBeGreaterThan(last[key].heel[1]);
        expect(pad[1]).toBeGreaterThan(last[key].pad[1]);
        expect(pad[2]).toEqual(start[key].pad[2]);
        expect(grip[1] - pad[1]).toBeCloseTo(-16);
        expect(bend(side)).toBeCloseTo(bend(start[key]), 8);
      }
      last = pose;
    }
    expect(last.right.heel[1]).toBeGreaterThan(step.y + step.radius);
  },
);
