import { fullPose } from "./skeleton";
import { expect, it } from "vitest";
import { exerciseIds, movements } from "./movements";
import { getFigureProportions } from "./proportions";

for (const id of exerciseIds) {
  it.each([false, true])(
    `${id} keeps the tracked landmark on the same path during playback and seeking, woman=%s`,
    (woman) => {
      const shape = getFigureProportions(woman);
      const { path, frame, repetition } = movements[id];
      const points = path(shape);
      const at = (cycle: number) => frame(repetition.sample(cycle), shape);
      expect(at(1)).toEqual(at(0));
      if (repetition.kind === "hold") {
        expect(points).toEqual([]);
        expect(at(0.5)).toEqual(at(0));
        return;
      }
      expect(at(0).marker).toEqual(points[0]);
      expect(at(repetition.turnaround).marker).toEqual(points.at(-1));
      for (let i = 0; i <= 100; i++) {
        const { progress, pose, marker } = at(i / 100);
        const body = fullPose(pose, shape).right;
        expect(marker).toEqual(
          "heel" in body ? body.heel : "tip" in body ? body.tip : body.grip,
        );
        const cursor = progress * (points.length - 1);
        const index = Math.min(Math.floor(cursor), points.length - 2);
        const a = points[index]!,
          b = points[index + 1]!;
        const error = marker.map(
          (v, j) => v - a[j]! - (b[j]! - a[j]!) * (cursor - index),
        );
        expect(Math.hypot(...error)).toBeLessThan(1);
      }
    },
  );
}
