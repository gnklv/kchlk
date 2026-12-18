import { buildSolids } from "../../illustration/model";
import { it, expect } from "vitest";
import { bridgePose } from "./motion";
import { getFigureProportions } from "../../domain/proportions";
it.each([false, true])(
  "holds shoulder and ankle supports and finishes with neutral hips, woman=%s",
  (woman) => {
    const at = (t: number) => bridgePose(t, getFigureProportions(woman));
    const top = at(1);
    let height = -Infinity;
    for (let i = 0; i <= 100; i++) {
      const pose = at(i / 100);
      expect(pose.bar[1]).toBeGreaterThan(height);
      height = pose.bar[1];
      if (i % 10 === 0) {
        const solids = buildSolids({ woman, bridge: pose });
        const pelvis = solids.find((s) => s.group === "waist")!;
        const bottom = Math.min(
          ...pelvis.rings.map(([c, w, d]) => c[1] - Math.hypot(w[1], d[1])),
        );
        expect(bottom).toBeGreaterThanOrEqual(pose.floorY - 1e-8);
        if (i === 0) expect(bottom).toBeCloseTo(pose.floorY);
      }
      expect(height - 39).toBeGreaterThan(pose.floorY);
      for (const key of ["left", "right"] as const) {
        const { shoulder, grip, ankle } = pose[key];
        expect(ankle).toEqual(top[key].ankle);
        expect(shoulder[1]).toBeCloseTo(0, 8);
        expect(shoulder[2]).toBeCloseTo(-108, 8);
        expect(grip.slice(1)).toEqual(pose.bar.slice(1));
      }
    }
    const { hip, knee, ankle, shoulder } = top.right;
    expect(knee[2]).toBeCloseTo(ankle[2]);
    expect((knee[1] - hip[1]) / (knee[2] - hip[2])).toBeCloseTo(
      (hip[1] - shoulder[1]) / (hip[2] - shoulder[2]),
    );
  },
);
