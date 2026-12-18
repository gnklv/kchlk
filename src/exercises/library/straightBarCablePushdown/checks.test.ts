import { it, expect } from "vitest";
import motion, { pushdownPose } from "./motion";
import { flexion } from "../../domain/body";
import { getFigureProportions } from "../../domain/proportions";
import { buildSolids } from "../../illustration/model";
import { muscleLayers } from "../../illustration/scene";

it.each([false, true])(
  "extends the elbows while keeping the handle clear and cable taut, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = pushdownPose(0, shape);
    const length = (p: typeof start) =>
      Math.hypot(p.pulley[1] - p.bar[1], p.pulley[2] - p.bar[2]);
    const bend = ({ shoulder, elbow, grip }: typeof start.right) =>
      180 * flexion(shoulder, elbow, grip);
    expect(bend(start.right)).toBeGreaterThan(90);
    expect(bend(pushdownPose(1, shape).right)).toBeLessThan(7);
    let previous = start;
    for (let i = 1; i <= 335; i++) {
      const { progress } = motion.repetition.sample(i / 335);
      const pose = pushdownPose(progress, shape);
      const direction = i <= 145 ? 1 : -1;
      expect(pose.attachment).toEqual(pose.bar);
      expect(pose.stackLift).toBeCloseTo(length(pose) - length(start), 8);
      expect((pose.stackLift - previous.stackLift) * direction).toBeGreaterThan(
        0,
      );
      expect((previous.bar[1] - pose.bar[1]) * direction).toBeGreaterThan(0);
      for (const side of ["left", "right"] as const) {
        expect(pose[side].elbow).toEqual(start[side].elbow);
        expect(pose[side].shoulder).toEqual(start[side].shoulder);
        expect(pose[side].ankle).toEqual(start[side].ankle);
        expect(pose[side].grip.slice(1)).toEqual(pose.bar.slice(1));
      }
      // The shaft crosses the entire leg width. Bound every projected thigh
      // cross section by its frontmost point, including the handle radius.
      if (i % 5 === 0) {
        const solids = buildSolids({ pushdown: pose, woman });
        for (const part of solids) {
          if (
            !["waist", "shorts1", "thigh1", "torso", "top"].includes(
              part.group ?? "",
            )
          )
            continue;
          for (const [c, w, d] of part.rings) {
            const dy = Math.max(
              0,
              Math.abs(pose.bar[1] - c[1]) - Math.hypot(w[1], d[1]),
            );
            const dz = pose.bar[2] - c[2] - Math.hypot(w[2], d[2]);
            expect(Math.hypot(dy, Math.max(0, dz))).toBeGreaterThan(6);
          }
        }
      }
      previous = pose;
    }
    expect(previous).toEqual(start);
  },
);

it.each([false, true])(
  "separates the superficial and medial triceps heads, woman=%s",
  (woman) => {
    const pushdown = pushdownPose(0.5, getFigureProportions(woman));
    const solids = buildSolids({ woman, pushdown });
    const figure = {
      woman,
      pushdown,
      solids,
      muscle: true,
      trail: false,
      path: [],
      closeUp: true,
      marker: pushdown.right.tip,
      progress: 0.5,
    };
    const keys = (deep: boolean) =>
      muscleLayers(
        figure,
        { azimuthDeg: 180, elevationDeg: 0 },
        deep,
        new Map(),
      )
        .map((l) => l.key)
        .sort();
    expect(keys(false)).toEqual([
      "triceps-lateral-1",
      "triceps-lateral1",
      "triceps-long-1",
      "triceps-long1",
    ]);
    expect(keys(true)).toEqual(["triceps-medial-1", "triceps-medial1"]);
  },
);
