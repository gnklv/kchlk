import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import {
  sidePlankSolids,
  projectSidePlankMuscles,
} from "../../illustration/sidePlank";
import movement from "./motion";

it.each([false, true])(
  "holds the trunk above a planted forearm and stacked shoes, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const { sidePlank: pose } = movement.pose(0, shape);
    for (const t of [0.25, 0.5, 0.75, 1])
      expect(movement.pose(t, shape).sidePlank).toEqual(pose);
    const { floorY, left, right } = pose;
    expect(right.elbow[0]).toBeCloseTo(right.shoulder[0], 8);
    expect(right.elbow[2]).toBeCloseTo(right.shoulder[2], 8);
    expect(left.ankle[1]).toBeGreaterThan(right.ankle[1]);
    for (const key of ["shoulder", "knee", "ankle"] as const) {
      const y = left[key][1] + right[key][1];
      const z = left[key][2] + right[key][2];
      expect(y / z).toBeCloseTo(-Math.tan(pose.tilt), 8);
    }
    for (const { point } of pose.contacts)
      expect(point[1]).toBeCloseTo(floorY, 8);
    const solids = sidePlankSolids(pose, woman);
    const [mat, ...body] = solids;
    expect(mat!.rings[0]![0][1] + 2).toBeCloseTo(floorY, 8);
    const supports = [];
    for (const part of body) {
      const bottom = Math.min(
        ...part.rings.map(([p, w, d]) => p[1] - Math.hypot(w[1], d[1])),
      );
      expect(bottom, part.group ?? part.color).toBeGreaterThanOrEqual(
        floorY - 1e-7,
      );
      if (Math.abs(bottom - floorY) < 1e-7)
        supports.push(part.group ?? part.color);
    }
    expect(supports).toEqual(["forearm1", "hand1", "var(--sole)"]);
    expect(
      projectSidePlankMuscles(solids, { azimuthDeg: 75, elevationDeg: 10 }).map(
        (layer) => layer.key,
      ),
    ).toEqual(["oblique-1", "oblique1"]);
  },
);
