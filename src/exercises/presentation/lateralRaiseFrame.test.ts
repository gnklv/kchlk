import { expect, it } from "vitest";
import { getDumbbellLateralRaisePose } from "../domain/dumbbellLateralRaise";
import { getFigureProportions } from "../domain/proportions";
import { createProjection } from "./projection";
import { lateralRaiseFrame, lateralRaiseElevation } from "./framing";

it.each([false, true])(
  "keeps both dumbbells in frame and the near one in detail, woman=%s",
  (woman) => {
    const poses = Array.from({ length: 31 }, (_, i) =>
      getDumbbellLateralRaisePose(i / 30, getFigureProportions(woman)),
    );
    for (const close of [false, true]) {
      let margin = Infinity;
      for (let azimuthDeg = 0; azimuthDeg <= 180; azimuthDeg += 2) {
        const camera = {
          azimuthDeg,
          elevationDeg: lateralRaiseElevation(azimuthDeg),
        };
        const project = createProjection(camera);
        const [x, y, width, height] = lateralRaiseFrame(camera, close)
          .split(" ")
          .map(Number) as [number, number, number, number];
        for (const pose of poses) {
          for (const side of close ? [pose.right] : [pose.left, pose.right]) {
            for (const center of [side.frontPlate, side.rearPlate]) {
              const p = project(center);
              margin = Math.min(
                margin,
                p.x - x,
                x + width - p.x,
                p.y - y,
                y + height - p.y,
                224 - Math.abs(p.x),
              );
            }
          }
        }
      }
      expect(margin).toBeGreaterThan(Math.hypot(15, 4));
    }
  },
);
