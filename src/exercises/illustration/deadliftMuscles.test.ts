import { expect, it } from "vitest";
import { getConventionalBarbellDeadliftPose } from "../domain/conventionalBarbellDeadlift";
import { getFigureProportions } from "../domain/proportions";
import { buildSolids } from "./model";
import { projectDeadliftMuscles } from "./deadliftMuscles";

function scene(woman: boolean, progress: number) {
  const pose = getConventionalBarbellDeadliftPose(
    progress,
    getFigureProportions(woman),
  );
  const parts = buildSolids({
    deadlift: pose,
    woman,
    muscle: true,
    trail: false,
    closeUp: false,
    path: [],
  });
  return (azimuthDeg: number, deep = false, elevationDeg = 0) =>
    projectDeadliftMuscles(parts, { azimuthDeg, elevationDeg }, pose, deep);
}

it.each([false, true])(
  "keeps the medial hamstrings on distinct layers and pairs the lumbar columns, woman=%s",
  (woman) => {
    for (const progress of [0, 0.45, 1]) {
      const draw = scene(woman, progress);
      const front = draw(0);
      expect(front.map((layer) => layer.key).sort()).toEqual([
        "quad-1",
        "quad1",
      ]);
      for (const deep of [false, true]) {
        const back = draw(180, deep);
        const keys = back.map((layer) => layer.key);
        expect(keys).toHaveLength(8);
        for (const sign of [-1, 1]) {
          expect(keys).toContain("glute" + sign);
          expect(keys).toContain("biceps-femoris" + sign);
          expect(keys).toContain(
            (deep ? "semimembranosus" : "semitendinosus") + sign,
          );
          const spine = back.find(
            (layer) => layer.key === "erector-spinae" + sign,
          )!;
          expect(spine.groups).toEqual(woman ? ["torso", "top"] : ["torso"]);
          expect(spine.opacity).toBeLessThan(
            back.find((layer) => layer.key === "glute" + sign)!.opacity,
          );
        }
        for (const layer of [
          ...front,
          ...back,
          ...draw(90, deep),
          ...draw(135, deep, 25),
        ]) {
          expect(layer.torque).toBeGreaterThan(0);
          expect(layer.torque).toBeLessThanOrEqual(1);
          expect(JSON.stringify(layer.muscle)).not.toMatch(/NaN|Infinity|null/);
        }
      }
    }
  },
);

it("varies each region with the lift independently of the camera", () => {
  const at = (p: number) => [...scene(false, p)(0), ...scene(false, p)(180)];
  const bottom = at(0),
    top = at(1);
  for (const layer of bottom) {
    expect(layer.torque).toBeGreaterThan(
      top.find((l) => l.key === layer.key)!.torque!,
    );
  }
  const draw = scene(false, 0.4);
  for (const layer of draw(135)) {
    const reference = [...draw(0), ...draw(180)].find(
      (l) => l.key === layer.key,
    )!;
    expect(layer.torque).toBe(reference.torque);
  }
});
