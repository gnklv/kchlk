import { it, expect } from "vitest";
import movement, { hipThrustPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { thrustSupport } from "../../equipment/dimensions";
import { buildSolids } from "../../illustration/model";
import { thrustBench } from "../../illustration/bench";
import { createTorso } from "../../domain/body";

it.each([false, true])(
  "maintains the upper-back pivot, planted feet and padded bar through a full cycle, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (t: number) => hipThrustPose(t, shape);
    const top = at(1);
    expect(top.right.knee[1]).toBeCloseTo(top.center[1]);
    expect(top.right.knee[2]).toBeCloseTo(top.right.ankle[2]);
    expect(top.right.shoulder[1]).toBeCloseTo(top.center[1]);
    const { edge, floorY } = thrustSupport;
    const pad = thrustBench()[0]!.rings.at(-1)!;
    expect(pad[0][1] + pad[2][1]).toBe(edge[1]);
    expect(pad[0][2]).toBe(edge[2]);
    let previous = at(0);
    for (let i = 1; i <= 380; i++) {
      const sample = movement.repetition.sample(i / 380);
      const pose = at(sample.progress);
      expect(
        (pose.bar[1] - previous.bar[1]) * (i <= 165 ? 1 : -1),
      ).toBeGreaterThan(0);
      expect(pose.bar[1] - 39).toBeGreaterThan(floorY);
      const torso = createTorso(pose.center, pose.pitch, shape.shoulderOffset);
      expect(pose.bar).toEqual(torso.point(0, 5, 36));
      for (const side of ["left", "right"] as const) {
        expect(pose[side].ankle).toEqual(top[side].ankle);
        expect(pose[side].grip.slice(1)).toEqual(pose.bar.slice(1));
      }
      if (i % 10 === 0) {
        // Sample the actual rear surface of the chest or sports top at the pivot.
        const solids = buildSolids({ woman, thrust: pose });
        const chest = solids.find(
          (s) => s.group === (woman ? "top" : "torso"),
        )!;
        const distance = Math.min(
          ...chest.rings.map(([c, , d]) =>
            Math.hypot(c[1] - d[1] - edge[1], c[2] - d[2] - edge[2]),
          ),
        );
        expect(distance).toBeLessThan(2);
        const soles = solids.filter((s) => s.color === "var(--sole)");
        expect(soles).toHaveLength(2);
        for (const sole of soles) expect(sole.rings[0]![0][1]).toBe(floorY);
      }
      previous = pose;
    }
    expect(previous).toEqual(at(0));
  },
);
