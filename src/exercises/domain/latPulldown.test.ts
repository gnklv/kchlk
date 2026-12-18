import { createTorso, thoracicBase } from "./body";
import { expect, it } from "vitest";
import {
  getLatPulldownPose,
  latPulldownRepetition as repetition,
  pulldownPulley,
} from "./latPulldown";
import type { Point3 } from "./geometry";
import { getFigureProportions } from "./proportions";

function cable([, y, z]: Point3) {
  return Math.hypot(pulldownPulley[1] - y, pulldownPulley[2] - z);
}

it.each([false, true])(
  "keeps the seat, feet and grip fixed and drives the stack through both phases, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const at = (cycle: number) =>
      getLatPulldownPose(repetition.sample(cycle).progress, shape);
    const start = at(0);
    const end = at(repetition.turnaround);
    expect(end.right.shoulder[1]).toBeLessThan(start.right.shoulder[1]);
    expect(end.right.elbow[1]).toBeLessThan(end.right.shoulder[1]);
    expect(start.right.elbow[1]).toBeGreaterThan(start.right.shoulder[1]);
    expect(start.stackLift).toBe(0);
    let previous = start;
    for (let i = 0; i <= 410; i++) {
      const cycle = i / 410,
        pose = at(cycle);
      const { bar, halfGrip, left, right } = pose;
      const direction = cycle <= repetition.turnaround ? 1 : -1;
      expect((previous.bar[1] - bar[1]) * direction).toBeGreaterThanOrEqual(
        -1e-8,
      );
      expect(cable(bar) - pose.stackLift).toBeCloseTo(cable(start.bar), 8);
      expect(pose.center).toEqual(start.center);
      expect(pose.pitch).toBe(start.pitch);
      expect(halfGrip).toBe(start.halfGrip);
      expect(left.grip).toEqual([-halfGrip, bar[1], bar[2]]);
      expect(right.grip).toEqual([halfGrip, bar[1], bar[2]]);
      for (const key of ["left", "right"] as const) {
        const { ankle, knee, elbow } = pose[key];
        expect(ankle).toEqual(start[key].ankle);
        expect(knee).toEqual(start[key].knee);
        expect(ankle[1] - 17).toBe(pose.floorY);
        const before = previous[key].elbow;
        expect(Math.hypot(...elbow.map((v, j) => v - before[j]!))).toBeLessThan(
          3,
        );
      }
      previous = pose;
    }
    expect(previous).toEqual(start);
  },
);

it.each([false, true])(
  "opens the upper chest progressively above a fixed lower trunk, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const frame = (progress: number) => {
      const { center, pitch, extension } = getLatPulldownPose(progress, shape);
      return createTorso(center, pitch, shape.shoulderOffset, extension);
    };
    const start = frame(0),
      end = frame(1);
    expect(((start.chestPitch - end.chestPitch) * 180) / Math.PI).toBeCloseTo(
      2.5,
    );
    let previous = start;
    for (let i = 1; i <= 100; i++) {
      const current = frame(i / 100);
      for (const h of [0, 30, thoracicBase])
        expect(current.point(0, h, 0)).toEqual(start.point(0, h, 0));
      expect(current.point(0, 109, 35.5)[1]).toBeGreaterThan(
        previous.point(0, 109, 35.5)[1],
      );
      expect(current.point(0, 142, 3)[2]).toBeLessThan(
        previous.point(0, 142, 3)[2],
      );
      previous = current;
    }
  },
);
