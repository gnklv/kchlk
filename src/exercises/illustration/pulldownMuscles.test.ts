import { expect, it } from "vitest";
import { getLatPulldownPose } from "../domain/latPulldown";
import { getFigureProportions } from "../domain/proportions";
import { projectPulldownMuscles } from "./pulldownMuscles";

function scene(woman: boolean, progress: number) {
  const pose = getLatPulldownPose(progress, getFigureProportions(woman));
  return (azimuthDeg: number, elevationDeg = 0) =>
    projectPulldownMuscles(pose, woman, { azimuthDeg, elevationDeg });
}

it.each([false, true])(
  "wraps both latissimus fans across the back without showing through the chest, woman=%s",
  (woman) => {
    for (const progress of [0, 0.5, 1]) {
      const draw = scene(woman, progress);
      expect(draw(0)).toHaveLength(0);
      const back = draw(180);
      expect(back).toHaveLength(2);
      const [left, right] = back;
      expect(left!.muscle.end.x).toBeCloseTo(-right!.muscle.end.x);
      expect(left!.muscle.start.x).toBeCloseTo(-right!.muscle.start.x);
      expect(right!.muscle.end.x).toBeGreaterThan(right!.muscle.start.x);
      expect(draw(90).map((layer) => layer.key)).toEqual(["latissimus-dorsi1"]);
      for (const layer of [...back, ...draw(90), ...draw(140, 12)]) {
        expect(layer.groups).toEqual(woman ? ["torso", "top"] : ["torso"]);
        expect(layer.muscle.fibres).toHaveLength(5);
        expect(layer.muscle.divisions).toHaveLength(0);
        expect(JSON.stringify(layer.muscle)).not.toMatch(/NaN|Infinity|null/);
        expect(layer.torque).toBe(back[0]!.torque);
      }
    }
  },
);

it.each([false, true])(
  "shortens the fan as the elbows descend, woman=%s",
  (woman) => {
    const overhead = scene(woman, 0)(180)[0]!;
    const pulled = scene(woman, 1)(180)[0]!;
    expect(pulled.muscle.swell).toBeGreaterThan(overhead.muscle.swell);
    expect(pulled.muscle.end.y).toBeGreaterThan(overhead.muscle.end.y);
    expect(pulled.torque).toBeGreaterThan(overhead.torque!);
  },
);
