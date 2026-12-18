import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { reverseFlySolids } from "../../illustration/reverseFly";
import movement from "./motion";
it.each([true, false])(
  "opens the reverse fly with chest support and fixed lever radius, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (p: number) => movement.pose(p, shape).reverseFly;
    const start = at(0);
    const distance = ({ shoulder, grip }: typeof start.right) =>
      Math.hypot(grip[0] - shoulder[0], grip[2] - shoulder[2]);
    const bend = ({ shoulder, elbow, grip }: typeof start.right) =>
      flexion(shoulder, elbow, grip);
    const parts = reverseFlySolids(start, woman);
    const chest = parts.find((p) => p.group === (woman ? "top" : "torso"))!;
    const [p, , d] = parts.find((p) => p.group === "chest-pad")!.rings[1]!;
    expect(Math.max(...chest.rings.map(([p, , d]) => p[2] + d[2]))).toBeCloseTo(
      p[2] - d[2],
      8,
    );
    let previous = start;
    for (let i = 1; i <= 100; i++) {
      const pose = at(i / 100);
      for (const key of ["left", "right"] as const) {
        const side = pose[key];
        expect(Math.abs(side.grip[0])).toBeGreaterThan(
          Math.abs(previous[key].grip[0]),
        );
        expect(side.ankle).toEqual(start[key].ankle);
        expect(distance(side)).toBeCloseTo(distance(start[key]), 8);
        expect(bend(side)).toBeCloseTo(bend(start[key]), 8);
        expect(side.grip[1]).toBeCloseTo(side.elbow[1]);
      }
      previous = pose;
    }
  },
);
