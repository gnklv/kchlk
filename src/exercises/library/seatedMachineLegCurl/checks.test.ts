import { intermediateRing } from "../../illustration/surface";
import { it, expect } from "vitest";
import motion, { seatedCurlPose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
import { flexion } from "../../domain/body";
import { legStation } from "../../equipment/lever";
import { curlLever } from "../../equipment/curlLever";
import { limbs } from "../../illustration/limbs";

it.each([false, true])(
  "curls behind the seated knees without losing support, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    const start = seatedCurlPose(0, shape);
    let previous = 0;
    for (let tick = 0; tick <= 76; tick++) {
      const { progress } = motion.repetition.sample(tick / 76);
      const pose = seatedCurlPose(progress, shape);
      const { roller, pivot } = pose;
      const { knee, hip, ankle } = pose.right;
      const bend = 180 * flexion([knee[0], hip[1], hip[2]], knee, ankle);
      expect(tick <= 33 ? bend - previous : previous - bend).toBeGreaterThan(0);
      if (tick === 0) expect(bend).toBeCloseTo(5, 0);
      if (tick === 33) expect(bend).toBeCloseTo(105, 0);
      if (tick === 76) expect(pose).toEqual(start);
      previous = bend;
      expect(pose.contacts).toHaveLength(8);
      for (const { point, target } of pose.contacts) {
        expect(point).toEqual(target.map((x) => expect.closeTo(x, 8)));
      }
      expect(
        Math.hypot(roller[1] - pivot[1], roller[2] - pivot[2]),
      ).toBeCloseTo(
        Math.hypot(
          legStation.armLength,
          curlLever.shinDepth + legStation.rollerRadius,
        ),
        8,
      );
      for (const sign of [-1, 1] as const) {
        const key = sign === 1 ? "right" : "left";
        for (const part of ["hip", "shoulder", "grip", "knee"] as const)
          expect(pose[key][part]).toEqual(start[key][part]);
        const solids = limbs(pose[key], woman, sign, true, "grip", undefined, {
          shoeAngle: pose.angle,
        });
        for (const { rings, color } of solids) {
          if (color === "var(--sole)") {
            for (const [center, w, d] of rings)
              expect(center[1] - Math.hypot(w[1], d[1])).toBeGreaterThan(
                legStation.floorY,
              );
          }
        }
        const { rings } = solids.find((s) => s.group === "shin" + sign)!;
        const rows = rings.flatMap((r, i) =>
          i === rings.length - 1 ? [r] : [r, intermediateRing(rings, i)],
        );
        const gap = Math.min(
          ...rows.slice(1).map(([b, , db], i) => {
            const [a, , da] = rows[i]!;
            const y = a[1] - da[1] - roller[1],
              z = a[2] - da[2] - roller[2];
            const dy = b[1] - db[1] - roller[1] - y,
              dz = b[2] - db[2] - roller[2] - z;
            const t = Math.max(
              0,
              Math.min(1, -(y * dy + z * dz) / (dy * dy + dz * dz)),
            );
            return Math.hypot(y + t * dy, z + t * dz) - legStation.rollerRadius;
          }),
        );
        expect(Math.abs(gap)).toBeLessThan(1);
      }
    }
  },
);
