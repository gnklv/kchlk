import { it, expect } from "vitest";
import { getBarbellBenchPressPose } from "../domain/barbellBenchPress";
import { getFigureProportions } from "../domain/proportions";
import { getInspectionPose } from "../domain/inspection";
import { createProjection } from "./projection";
import { benchCamera, benchElevation, benchFrame } from "./benchCamera";

it.each([false, true])(
  "aligns both grips with the world skeleton through rotation, woman=%s",
  (woman) => {
    for (const progress of [0, 0.5, 1]) {
      const pose = getBarbellBenchPressPose(
        progress,
        getFigureProportions(woman),
      );
      const skeleton = getInspectionPose("barbellBenchPress", woman, progress);
      expect(skeleton.contacts).toHaveLength(4);
      for (const contact of skeleton.contacts)
        expect(contact.point).toEqual(contact.target);
      for (const azimuthDeg of [0, 25, 45, 70, 90, 125, 135, 160, 180]) {
        const view = { azimuthDeg, elevationDeg: benchElevation(azimuthDeg) };
        const { camera, roll } = benchCamera(view);
        const angle = (roll * Math.PI) / 180;
        const local = createProjection(camera);
        const world = createProjection(view);
        const [x, y, w, h] = benchFrame(view, false).split(" ").map(Number) as [
          number,
          number,
          number,
          number,
        ];
        for (const [index, side] of [pose.left, pose.right].entries()) {
          const p = local(side.grip);
          const expected = world(skeleton.contacts[index * 2 + 1]!.point);
          expect(p.x * Math.cos(angle) - p.y * Math.sin(angle)).toBeCloseTo(
            expected.x,
          );
          expect(p.x * Math.sin(angle) + p.y * Math.cos(angle)).toBeCloseTo(
            expected.y,
          );
          expect(p.depth).toBeCloseTo(expected.depth);
          const [a, b, c] = side.tip;
          const tip = world([a, c, -b]);
          expect(tip.x).toBeGreaterThan(x + 4);
          expect(tip.x).toBeLessThan(x + w - 4);
          expect(tip.y).toBeGreaterThan(y + 4);
          expect(tip.y).toBeLessThan(y + h - 4);
        }
      }
    }
  },
);
