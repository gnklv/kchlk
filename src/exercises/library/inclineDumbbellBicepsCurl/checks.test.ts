import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { inclineCurlSolids } from "../../illustration/freeWeights";
import { flexion } from "../../domain/body";
import movement from "./motion";
it.each([false, true])(
  "keeps the upper arms fixed and the grips square throughout the incline curl, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (t: number) => movement.pose(t, shape).inclineCurl;
    const start = at(0);
    const back = inclineCurlSolids(start, woman)[1]!;
    const [a, , d] = back.rings[2]!;
    const [b] = back.rings[3]!;
    const point = start.contacts.find((c) => c.name === "Спинка")!.point;
    for (const i of [1, 2] as const)
      expect(a[i] + d[i] + ((b[i] - a[i]) * 16) / 56).toBeCloseTo(point[i]);
    let last = 0;
    for (let i = 0; i <= 100; i++) {
      const pose = at(i / 100);
      for (const side of ["left", "right"] as const) {
        const { grip, elbow, shoulder, axis, frontPlate, rearPlate } =
          pose[side];
        expect(elbow).toEqual(start[side].elbow);
        expect(flexion(shoulder, elbow, grip)).toBeGreaterThan(last);
        expect(
          axis.reduce((sum, val, j) => sum + val * (grip[j]! - elbow[j]!), 0),
        ).toBeCloseTo(0);
        for (const plate of [frontPlate, rearPlate])
          expect(Math.abs(plate[0]) - 15).toBeGreaterThan(42);
      }
      last = flexion(pose.right.shoulder, pose.right.elbow, pose.right.grip);
    }
    expect(last * 180).toBeGreaterThan(115);
  },
);
