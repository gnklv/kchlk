import { it, expect } from "vitest";
import { expansion } from "../expansion";
import { manifests } from "../index";
import { getFigureProportions } from "../../domain/proportions";
import { cameraAt } from "../../presentation/exerciseViews";
import { rigSolids, rigMuscles } from "../../illustration/rigScene";
import { motion } from "./motions";
import type { Id, P } from "./rig";
import { lever, type LeverId } from "./lever";
const ids = Object.keys(expansion) as Id[];
function distance(a: P, b: P) {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}
it.each(ids)(
  "%s has continuous joints and an active muscle layer in its opening view",
  (id) => {
    const demo = motion(id);
    expect(manifests[id]).toBe(expansion[id]);
    const camera = cameraAt(id, expansion[id].views.presets[0].azimuthDeg);
    for (const woman of [false, true]) {
      const shape = getFigureProportions(woman);
      let last = demo.pose(0, shape).rig;
      let jump = 0;
      for (let frame = 0; frame <= 100; frame++) {
        const r = demo.pose(frame / 100, shape).rig;
        for (const side of ["left", "right"] as const)
          for (const joint of [
            "elbow",
            "knee",
            "grip",
            "ankle",
            "shoulder",
          ] as const)
            jump = Math.max(jump, distance(r[side][joint], last[side][joint]));
        last = r;
      }
      expect(jump).toBeLessThan(10);
      const pose = demo.pose(expansion[id].initialFraction, shape).rig;
      const parts = rigSolids(pose, woman);
      expect(
        parts.every((part) => part.rings.flat(2).every(Number.isFinite)),
      ).toBe(true);
      const layers = rigMuscles(pose, parts, camera, false);
      expect(
        layers.some(
          (l) =>
            l.opacity > 0.1 &&
            parts.some((p) => p.group && l.groups.includes(p.group)),
        ),
      ).toBe(true);
    }
  },
);
const machines: LeverId[] = [
  "seatedMachineChestPress",
  "seatedMachineRow",
  "seatedMachineShoulderPress",
  "plateLoadedInclineChestPress",
  "plateLoadedShoulderPress",
];
it.each(machines)("%s keeps each lever rigid and hands on handles", (id) => {
  for (const s of [-1, 1] as const) {
    const start = lever(id, s, 0);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const { pivot, end, grip } = lever(id, s, t);
      expect(pivot).toEqual(start.pivot);
      expect(distance(end, pivot)).toBeCloseTo(
        distance(start.end, start.pivot),
        8,
      );
      for (const woman of [false, true]) {
        const r = motion(id).pose(t, getFigureProportions(woman)).rig;
        expect(r[s === 1 ? "right" : "left"].grip).toEqual(grip);
      }
    }
  }
});
