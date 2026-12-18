import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { plankSolids } from "../../illustration/plank";
import movement from "./motion";

it.each([false, true])(
  "holds a straight supported forearm plank, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const { plank } = movement.pose(0, shape);
    for (const t of [0.25, 0.5, 0.75, 1])
      expect(movement.pose(t, shape).plank).toEqual(plank);
    for (const { shoulder, elbow, hip, knee, ankle } of [
      plank.left,
      plank.right,
    ]) {
      expect(elbow[0]).toBe(shoulder[0]);
      expect(elbow[2]).toBe(shoulder[2]);
      for (const p of [shoulder, knee, ankle])
        expect((p[1] - hip[1]) / (p[2] - hip[2])).toBeCloseTo(
          1 / Math.tan(plank.pitch),
          8,
        );
    }
    const [mat, ...body] = plankSolids(plank, woman);
    expect(mat!.rings[0]![0][1] + 2).toBeCloseTo(plank.floorY);
    let supported = 0;
    for (const part of body) {
      const bottom = Math.min(
        ...part.rings.map(([p, w, d]) => p[1] - Math.hypot(w[1], d[1])),
      );
      expect(bottom).toBeGreaterThanOrEqual(plank.floorY - 1e-7);
      if (Math.abs(bottom - plank.floorY) < 1e-7) supported++;
    }
    expect(supported).toBe(6);
  },
);
