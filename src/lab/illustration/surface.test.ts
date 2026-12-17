import { it, expect } from "vitest";
import { createIllustrator, type Solid } from "./surface";
import { buildSolids } from "./model";
import { getBarbellSquatPose } from "../../exercises/domain/barbellSquat";
import { getDumbbellBicepsCurlArm } from "../../exercises/domain/dumbbellBicepsCurl";
import { getFigureProportions } from "../../exercises/domain/proportions";

it("resolves depth independently of layer order and clears the previous frame", () => {
  const draw = createIllustrator();
  function shape(color: string, z: number): Solid {
    return {
      color,
      rings: [-20, 20].map((y) => [
        [0, y, z],
        [10, 0, 0],
        [0, 0, 10],
      ]),
    };
  }
  const a = shape("near", 20),
    b = shape("far", -20);
  const camera = { azimuthDeg: 0, elevationDeg: 0 };
  const original = draw([a, b], camera);
  expect(original.paths.map((r) => r.color)).toEqual(["near"]);
  expect(draw([b, a], camera)).toEqual(original);
  expect(draw([a, b], { ...camera, azimuthDeg: 90 }).paths).toHaveLength(2);
  const skin = [
    { ...a, group: "arm" },
    { ...b, color: a.color, group: "torso" },
  ];
  expect([...draw(skin, camera).masks.keys()]).toEqual(["arm"]);
  const side = draw(skin, { ...camera, azimuthDeg: 90 });
  expect([...side.masks.keys()].sort()).toEqual(["arm", "torso"]);
  expect(draw([], camera).paths).toEqual([]);
});

it.each([true, false])(
  "projects finite closed shapes at critical angles, woman=%s",
  (woman) => {
    const draw = createIllustrator();
    const shape = getFigureProportions(woman);
    const common = {
      woman,
      muscle: true,
      trail: false,
      path: [],
      closeUp: false,
    };
    for (const progress of [0, 0.2, 1]) {
      for (const figure of [
        { ...common, pose: getBarbellSquatPose(progress, shape) },
        {
          ...common,
          arm: getDumbbellBicepsCurlArm(progress, shape.shoulderOffset),
        },
      ]) {
        const solids = buildSolids(figure);
        for (const azimuthDeg of [0, 20, 45, 70, 90]) {
          const { paths: regions } = draw(solids, {
            azimuthDeg,
            elevationDeg: progress === 0.2 ? 25 : 0,
          });
          expect(regions.length).toBeGreaterThan(4);
          for (const region of regions) {
            expect(region.path).not.toMatch(/NaN|Infinity/);
            expect(region.path.endsWith("Z")).toBe(true);
          }
        }
      }
    }
  },
);
