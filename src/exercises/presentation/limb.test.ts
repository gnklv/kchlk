import { expect, it } from "vitest";
import { innerBend, limbOutline, detailVisibility } from "./limb";
import { getBarbellSquatPose } from "../domain/barbellSquat";
import { createProjection } from "./projection";
import { getFigureProportions } from "../domain/proportions";

it("uses one round joint cap when one end hides the other", () => {
  const center = { x: 1, y: 2 };
  expect(limbOutline(center, center, 20, 20)).not.toMatch(/NaN|Infinity/);
  expect(limbOutline(center, { x: 3, y: 2 }, 20, 10)).toEqual(
    limbOutline(center, center, 20, 10),
  );
  expect(detailVisibility(0, 15)).toBe(0);
  expect(detailVisibility(50, 15)).toBe(1);
});
it.each([true, false])(
  "keeps squat contours finite when a thigh faces the camera, woman=%s",
  (woman) => {
    const pose = getBarbellSquatPose(1, getFigureProportions(woman));
    let shortest = Infinity;
    for (let azimuthDeg = 0; azimuthDeg <= 90; azimuthDeg += 0.5) {
      const p = createProjection({ azimuthDeg, elevationDeg: 0 });
      const a = p(pose.right.hip),
        b = p(pose.right.knee);
      const length = Math.hypot(a.x - b.x, a.y - b.y);
      shortest = Math.min(length, shortest);
      expect(limbOutline(a, b, 24, 15, [4, -3, 7, 3])).not.toMatch(
        /NaN|Infinity/,
      );
      if (length < 15) expect(detailVisibility(length, 15)).toBe(0);
    }
    expect(shortest).toBeLessThan(2);
  },
);

it("rounds inside a bend and omits the join for straight or collapsed projections", () => {
  const a = { x: -50, y: 0 },
    pivot = { x: 0, y: 0 };
  expect(innerBend(a, pivot, { x: 50, y: 0 }, 10)).toBe("");
  expect(innerBend(a, pivot, pivot, 10)).toBe("");
  expect(innerBend(a, pivot, a, 10)).toBe("");
  for (const y of [-50, 50]) {
    const path = innerBend(a, pivot, { x: 0, y }, 10);
    expect(path).toContain("Q");
    expect(path).not.toMatch(/NaN|Infinity/);
  }
});

it.each([true, false])(
  "keeps shoulder, elbow and knee joins finite around 20 degrees, woman=%s",
  (woman) => {
    for (const azimuthDeg of [19, 20, 21]) {
      for (const elevationDeg of [0, 12 * (1 - azimuthDeg / 45), 25]) {
        const p = createProjection({ azimuthDeg, elevationDeg });
        const shape = getFigureProportions(woman);
        for (const t of [0, 0.2, 0.57, 1]) {
          const pose = getBarbellSquatPose(t, shape);
          for (const side of [pose.left, pose.right]) {
            const { clavicle, shoulder, elbow, grip, hip, knee, ankle } = side;
            const joins = [
              innerBend(
                p(clavicle),
                p(shoulder),
                p(elbow),
                shape.armRadius * 0.8,
              ),
              innerBend(p(shoulder), p(elbow), p(grip), 9),
              innerBend(p(hip), p(knee), p(ankle), 14),
            ];
            expect(joins.join("")).not.toMatch(/NaN|Infinity/);
          }
        }
      }
    }
  },
);
