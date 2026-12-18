import { it, expect } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { proneBench } from "../../illustration/proneBench";
import { supportedRowPose } from "./motion";

it.each([false, true])(
  "keeps the chest and feet fixed while both dumbbells clear the incline, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = supportedRowPose(0, shape);
    const pad = proneBench()[0]!;
    const [[, y, z], , [, dy, dz]] = pad.rings[2]!;
    const [, cy, cz] = start.contacts[0]!.point;
    expect(cy - y + dy - (cz - z + dz)).toBeCloseTo(0, 8);
    const padHalfWidth = Math.max(...pad.rings.map(([, width]) => width[0]));
    let previous = start;
    for (let i = 1; i <= 100; i++) {
      const pose = supportedRowPose(i / 100, shape);
      expect(pose.center).toEqual(start.center);
      expect(pose.right.grip[1]).toBeGreaterThan(previous.right.grip[1]);
      expect(pose.right.grip[2]).toBeLessThan(previous.right.grip[2]);
      expect(pose.left.grip.slice(1)).toEqual(pose.right.grip.slice(1));
      for (const key of ["left", "right"] as const) {
        const side = pose[key];
        expect(side.ankle).toEqual(start[key].ankle);
        for (const plate of [side.frontPlate, side.rearPlate]) {
          expect(Math.abs(plate[0]) - 15).toBeGreaterThan(padHalfWidth);
          expect(plate[1] - 15).toBeGreaterThan(pose.floorY);
        }
      }
      previous = pose;
    }
  },
);
