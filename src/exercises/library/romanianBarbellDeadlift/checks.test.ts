import { expect, it } from "vitest";
import motion, { romanianPose } from "./motion";
import { flexion } from "../../domain/body";
import { getFigureProportions } from "../../domain/proportions";
import { floorY } from "../../families/barbellHinge";
import { deadliftPlateRadius } from "../../equipment/dimensions";
import { deadliftFrames } from "../../../lab/deadliftFrames";
import { buildSolids } from "../../illustration/model";
import { projectDeadliftMuscles } from "../../illustration/deadliftMuscles";

it.each([false, true])(
  "hinges from standing with soft knees and reverses below them, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (t: number) => romanianPose(t, shape);
    expect(at(0).pitch).toBe(0);
    expect(at(0).bar[1]).toBeGreaterThan(at(0).right.knee[1]);
    for (let i = 1; i <= 200; i++) {
      const t = i / 200;
      const pose = at(t),
        previous = at(t - 1 / 200);
      expect(pose.center[2]).toBeLessThan(previous.center[2]);
      expect(pose.bar[1]).toBeLessThan(previous.bar[1]);
      expect(pose.bar[1] - deadliftPlateRadius).toBeGreaterThan(floorY);
      const { hip, knee, ankle } = pose.right;
      const bend = 180 * flexion(hip, knee, ankle);
      expect(bend).toBeGreaterThan(7);
      expect(bend).toBeLessThan(20);
      if (t >= 0.55) expect(bend).toBeCloseTo(19, 0);
    }
    const bottom = at(1);
    expect(bottom.right.knee[1] - bottom.bar[1]).toBeGreaterThan(0);
    expect(bottom.right.knee[1] - bottom.bar[1]).toBeLessThan(25);
    const marks = deadliftFrames(woman, motion);
    for (const i of [1, 3]) {
      const sample = motion.repetition.sample(marks[i]!.cycle);
      expect(sample.returning).toBe(i === 3);
      const pose = at(sample.progress);
      expect(pose.bar[1]).toBeCloseTo(pose.right.knee[1], 3);
    }
    const parts = buildSolids({
      woman,
      deadlift: bottom,
      muscle: true,
      trail: false,
      closeUp: false,
      path: [],
    });
    const layers = [0, 115, 180]
      .flatMap((azimuthDeg) =>
        projectDeadliftMuscles(parts, { azimuthDeg, elevationDeg: 0 }, bottom),
      )
      .map((layer) => layer.key);
    expect(layers).toContain("biceps-femoris1");
    expect(layers).toContain("glute1");
    expect(layers.some((k) => k.startsWith("quad"))).toBe(false);
  },
);
