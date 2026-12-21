import { expect, it } from "vitest";
import { getFigureProportions } from "../../domain/proportions";
import { rigSolids } from "../../illustration/rigScene";
import { apparatus } from "../../illustration/apparatus";
import { motion } from "./motions";
import type { Id } from "./rig";

for (const woman of [false, true]) {
  const shape = getFigureProportions(woman);
  const pose = (id: Id, t: number) => motion(id).pose(t, shape).rig;
  it(
    "keeps the actual soles clear of the floor and anchors the rear toe, woman=" +
      woman,
    () => {
      for (const id of [
        "dumbbellForwardLunge",
        "singleLegDumbbellRomanianDeadlift",
      ] as const) {
        for (let i = 0; i <= 50; i++) {
          const soles = rigSolids(pose(id, i / 50), woman).filter(
            (p) => p.color === "var(--sole)",
          );
          expect(soles).toHaveLength(2);
          for (const sole of soles) {
            const y = Math.min(
              ...sole.rings.map(([c, u, v]) => c[1] - Math.hypot(u[1], v[1])),
            );
            expect(y).toBeGreaterThanOrEqual(-212.3);
            if (id === "dumbbellForwardLunge" && sole.rings[0]![0][0] < 0)
              expect(y).toBeLessThan(-210);
          }
        }
      }
    },
  );
  it(
    "keeps elbows forward in the rack and feet aligned with the shins in a reverse crunch, woman=" +
      woman,
    () => {
      for (let i = 0; i <= 50; i++) {
        const { elbow, shoulder, grip, wrist } = pose(
          "barbellFrontSquat",
          i / 50,
        ).right;
        expect(elbow[2] - grip[2]).toBeGreaterThan(35);
        expect(Math.abs(elbow[1] - shoulder[1])).toBeLessThan(8);
        expect(wrist![1]).toBeLessThan(grip[1]);
        const {
          knee,
          ankle,
          shoeAngle: a,
        } = pose("reverseCrunch", i / 50).left;
        const dot =
          ((ankle[1] - knee[1]) * Math.sin(a) +
            (ankle[2] - knee[2]) * Math.cos(a)) /
          96;
        expect(Math.abs(dot)).toBeLessThan(0.2);
      }
    },
  );
  it(
    "keeps the neutral crossbar above the head and wraps the grip with four fingers and a thumb, woman=" +
      woman,
    () => {
      const r = pose("neutralGripPullUp", 1);
      const crossbar = apparatus(r).find(
        (p) => p.rings[0]![0][0] < 0 && p.rings.at(-1)![0][0] > 0,
      )!;
      expect(crossbar.rings[0]![0][1]).toBeGreaterThan(r.center[1] + 205);
      for (const sign of [1, -1])
        expect(
          rigSolids(r, woman).filter((p) => p.group === "hand" + sign),
        ).toHaveLength(6);
    },
  );
  it(
    "keeps elbows in a consistent plane under the handles, woman=" + woman,
    () => {
      for (const id of [
        "supinatedLatPulldown",
        "neutralGripLatPulldown",
        "chinUp",
        "neutralGripPullUp",
        "weightedPronatedPullUp",
      ] as const) {
        let prev = pose(id, 0).right.elbow;
        for (let i = 0; i <= 100; i++) {
          const { grip, elbow } = pose(id, i / 100).right;
          expect(elbow[1]).toBeLessThan(grip[1]);
          expect(Math.abs(elbow[0] - prev[0])).toBeLessThan(3);
          prev = elbow;
        }
      }
    },
  );
}
