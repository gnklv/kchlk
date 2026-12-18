import { romanianPose } from "../library/romanianBarbellDeadlift/motion";
import { expect, it } from "vitest";
import { getConventionalBarbellDeadliftPose } from "../domain/conventionalBarbellDeadlift";
import { getFigureProportions } from "../domain/proportions";
import { buildSolids } from "./model";
import { intermediateRing } from "./surface";

// Bound the front edge of each mesh section, including the intermediate
// sections used by the depth buffer. The shaft runs along X.
for (const [variant, solve] of Object.entries({
  conventional: getConventionalBarbellDeadliftPose,
  romanian: romanianPose,
}))
  it.each([false, true])(
    `keeps the ${variant} shaft outside the animated leg surfaces, woman=%s`,
    (woman) => {
      let clearance = Infinity;
      for (let i = 0; i <= 100; i++) {
        const deadlift = solve(i / 100, getFigureProportions(woman));
        const figure = {
          woman,
          deadlift,
          trail: false,
          muscle: true,
          closeUp: false,
          path: [],
        };
        const parts = buildSolids(figure);
        const [, y, z] = deadlift.bar;
        for (const { rings, group } of parts) {
          if (
            !group ||
            !["shin1", "thigh1", "shorts1", "waist"].includes(group)
          )
            continue;
          const rows = rings.flatMap((r, j) =>
            j === rings.length - 1 ? [r] : [r, intermediateRing(rings, j)],
          );
          // Check the segments joining corresponding samples around successive rings.
          for (let j = 0; j < 32; j++) {
            const a = (j * Math.PI) / 16;
            let lastY = 0,
              lastZ = 0;
            for (const [c, w, d] of rows) {
              const dy = c[1] + Math.cos(a) * w[1] + Math.sin(a) * d[1] - y;
              const dz = c[2] + Math.cos(a) * w[2] + Math.sin(a) * d[2] - z;
              if (lastY !== 0 || lastZ !== 0) {
                const vy = lastY - dy,
                  vz = lastZ - dz;
                const t = Math.max(
                  0,
                  Math.min(1, -(dy * vy + dz * vz) / (vy * vy + vz * vz || 1)),
                );
                clearance = Math.min(
                  clearance,
                  Math.hypot(dy + t * vy, dz + t * vz) - 3.5,
                );
              }
              lastY = dy;
              lastZ = dz;
            }
          }
        }
      }
      expect(clearance).toBeGreaterThan(0);
    },
  );
