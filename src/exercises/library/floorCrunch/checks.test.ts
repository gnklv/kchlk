import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { createTorso, thoracicBase } from "../../domain/body";
import { crunchPose } from "./motion";

it.each([false, true])(
  "lifts the shoulder blades without moving the pelvis or feet, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = crunchPose(0, shape);
    let last = start;
    for (let i = 1; i <= 100; i++) {
      const p = crunchPose(i / 100, shape);
      const trunk = createTorso(
        p.center,
        p.pitch,
        shape.shoulderOffset,
        p.extension,
      );
      expect(trunk.point(0, thoracicBase, 0)[1]).toBeCloseTo(0, 9);
      expect(p.contacts).toEqual(start.contacts);
      for (const key of ["left", "right"] as const) {
        expect(p[key].ankle).toEqual(start[key].ankle);
        expect(p[key].knee).toEqual(start[key].knee);
        expect(p[key].hip).toEqual(start[key].hip);
        expect(p[key].shoulder[1]).toBeGreaterThan(last[key].shoulder[1]);
        expect(p[key].grip[1]).toBeGreaterThan(last[key].grip[1]);
      }
      last = p;
    }
    expect(last.right.shoulder[1]).toBeGreaterThan(25);
    expect(last.right.shoulder[2]).toBeLessThan(-90);
  },
);
