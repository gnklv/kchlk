import { expect, it } from "vitest";
import { getDumbbellBicepsCurlArm } from "../../exercises/domain/dumbbellBicepsCurl";
import { getFigureProportions } from "../../exercises/domain/proportions";
import { projectBiceps } from "./biceps";
import { buildSolids } from "./model";
import { createIllustrator } from "./surface";

function curl(woman: boolean, progress: number, muscle: boolean) {
  const { shoulderOffset } = getFigureProportions(woman);
  return buildSolids({
    woman,
    muscle,
    arm: getDumbbellBicepsCurlArm(progress, shoulderOffset),
    trail: false,
    closeUp: true,
    path: [],
  });
}

it.each([false, true])(
  "keeps identical arm geometry when revealing the biceps, woman=%s",
  (woman) => {
    const draw = createIllustrator();
    for (const progress of [0, 0.5, 1]) {
      const parts = curl(woman, progress, true);
      expect(parts).toEqual(curl(woman, progress, false));
      const arms = parts.filter((part) => part.biceps);
      expect(arms).toHaveLength(1);
      const arm = arms[0]!;
      for (const azimuthDeg of [0, 20, 45, 70, 90]) {
        for (const elevationDeg of [0, 25]) {
          const camera = { azimuthDeg, elevationDeg };
          const { masks } = draw(parts, camera);
          expect(masks.has(arm.group!)).toBe(true);
          expect(masks.has("forearm1")).toBe(true);
          const muscle = projectBiceps(arm, camera)!;
          for (const path of [
            ...muscle.fibres,
            ...muscle.layers.map((layer) => layer.d),
          ]) {
            expect(path).not.toMatch(/NaN|Infinity/);
            expect(path.endsWith("Z")).toBe(true);
          }
        }
      }
    }
  },
);
it.each([false, true])(
  "shortens the visible belly with elbow flexion, woman=%s",
  (woman) => {
    function length(progress: number) {
      const arm = curl(woman, progress, true).find((part) => part.biceps)!;
      const { start, end } = projectBiceps(arm, {
        azimuthDeg: 0,
        elevationDeg: 0,
      })!;
      return Math.hypot(start.x - end.x, start.y - end.y);
    }
    expect(length(1)).toBeLessThan(length(0));
  },
);
