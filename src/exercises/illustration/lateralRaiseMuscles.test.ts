import { expect, it } from "vitest";
import { getDumbbellLateralRaisePose } from "../domain/dumbbellLateralRaise";
import { getFigureProportions } from "../domain/proportions";
import { limbs } from "./limbs";
import { projectLateralRaiseMuscles } from "./lateralRaiseMuscles";

function scene(woman: boolean, progress: number) {
  const pose = getDumbbellLateralRaisePose(
    progress,
    getFigureProportions(woman),
  );
  const parts = [
    ...limbs(pose.left, woman, -1, false, "grip"),
    ...limbs(pose.right, woman, 1, false, "grip"),
  ];
  return (azimuthDeg: number, elevationDeg = 0) =>
    projectLateralRaiseMuscles(parts, { azimuthDeg, elevationDeg }, pose);
}

it.each([false, true])(
  "keeps the middle deltoids mirrored and attached to their own upper arms, woman=%s",
  (woman) => {
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const draw = scene(woman, t);
      for (const camera of [0, 180]) {
        const layers = draw(camera, 12);
        expect(layers.map((layer) => layer.groups)).toEqual([
          ["upper-arm-1"],
          ["upper-arm1"],
        ]);
        const [a, b] = layers;
        expect(a!.muscle.start.x).toBeCloseTo(-b!.muscle.start.x);
        expect(a!.muscle.end.x).toBeCloseTo(-b!.muscle.end.x);
        expect(a!.muscle.end.y).toBeCloseTo(b!.muscle.end.y);
      }
      for (const a of [0, 20, 45, 70, 90, 130, 180]) {
        for (const { muscle } of draw(a)) {
          expect(muscle.fibres).toHaveLength(6);
          expect(JSON.stringify(muscle)).not.toMatch(/NaN|Infinity|null/);
        }
      }
    }
  },
);

it.each([false, true])(
  "rotates the lateral surface upward and increases the highlight, woman=%s",
  (woman) => {
    const rest = scene(woman, 0);
    const top = scene(woman, 1);
    expect(rest(90).map((l) => l.groups)).toEqual([["upper-arm1"]]);
    const a = rest(0)[0]!,
      b = top(0)[0]!;
    expect(b.torque).toBeGreaterThan(a.torque!);
    expect(b.muscle.swell).toBeGreaterThan(a.muscle.swell);
    expect(Math.abs(b.muscle.end.x - b.muscle.start.x)).toBeGreaterThan(
      Math.abs(a.muscle.end.x - a.muscle.start.x),
    );
  },
);
