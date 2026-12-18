import { expect, it } from "vitest";
import { getFigureProportions } from "../domain/proportions";
import { benchFloorZ } from "../equipment/dimensions";
import { createProjection } from "../presentation/projection";
import { benchFrame } from "../presentation/benchCamera";
import { cameraAt } from "../presentation/exerciseViews";
import { movements } from "../domain/movements";

it.each([
  "dumbbellBenchPress",
  "inclineBarbellBenchPress",
  "inclineDumbbellBenchPress",
] as const)("keeps %s symmetric, planted and in frame", (id) => {
  for (const woman of [false, true]) {
    const shape = getFigureProportions(woman);
    const at = (p: number) => movements[id].pose(p, shape).bench;
    const start = at(0);
    expect(start.pitch).toBe(id === "dumbbellBenchPress" ? 0 : Math.PI / 6);
    let last = start;
    for (let i = 1; i <= 100; i++) {
      const pose = at(i / 100);
      const { left, right } = pose;
      expect(right.grip[2]).toBeLessThan(last.right.grip[2]);
      expect(left.grip).toEqual([-right.grip[0], right.grip[1], right.grip[2]]);
      if ("bar" in pose) expect(right.grip[0]).toBe(start.right.grip[0]);
      else {
        expect(right.grip[0]).toBeGreaterThan(last.right.grip[0]);
        // The inner face and rim of each plate stay on its own side of the midline.
        const { rearPlate, axis } = pose.right;
        expect(
          rearPlate[0] - 4 * axis[0] - 15 * Math.abs(axis[1]),
        ).toBeGreaterThan(0);
      }
      for (const side of [left, right]) {
        expect(side.ankle[2] - 18).toBe(benchFloorZ);
        if (i === 100) {
          expect(side.elbow[0]).toBeCloseTo(side.grip[0], 8);
          expect(side.elbow[1]).toBeCloseTo(side.grip[1], 8);
        }
      }
      last = pose;
    }
    for (let angle = 0; angle <= 180; angle += 5) {
      const camera = cameraAt(id, angle);
      const project = createProjection(camera);
      const [x, y, w, h] = benchFrame(camera, false, start.pitch)
        .split(" ")
        .map(Number) as [number, number, number, number];
      for (const pose of [start, at(0.5), last]) {
        for (const side of [pose.left, pose.right]) {
          for (const [a, b, c] of [side.tip, side.ankle, side.elbow]) {
            const p = project([a, c, -b]);
            expect(p.x).toBeGreaterThan(x);
            expect(p.x).toBeLessThan(x + w);
            expect(p.y).toBeGreaterThan(y);
            expect(p.y).toBeLessThan(y + h);
          }
        }
      }
    }
  }
});
