import { expect, it } from "vitest";
import { getInspectionPose } from "./inspection";

for (const exercise of ["barbellSquat", "dumbbellBicepsCurl"] as const) {
  it.each([true, false])(
    `preserves segment lengths and contacts in ${exercise}, woman=%s`,
    (woman) => {
      const start = getInspectionPose(exercise, woman, 0);
      const feet = start.contacts.filter((c) => c.name.startsWith("Опора"));
      expect(feet).toHaveLength(2);
      for (const t of [0, 0.2, 0.5, 0.75, 1]) {
        const pose = getInspectionPose(exercise, woman, t);
        expect(pose.bones).toHaveLength(15);
        expect(pose.lengths).toHaveLength(pose.bones.length);
        expect(pose.angles).toHaveLength(8);
        expect(pose.contacts).toHaveLength(exercise === "barbellSquat" ? 4 : 3);
        expect(pose.contacts.filter((c) => c.name.startsWith("Опора"))).toEqual(
          feet,
        );
        for (const { a, b, expected } of pose.lengths) {
          expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeCloseTo(
            expected,
            8,
          );
        }
        for (const { point, target } of pose.contacts)
          expect(point).toEqual(target);
        for (const { degrees } of pose.angles) {
          expect(degrees).toBeGreaterThanOrEqual(0);
          expect(degrees).toBeLessThanOrEqual(180);
        }
      }
      const end = getInspectionPose(exercise, woman, 1);
      const joint =
        exercise === "barbellSquat" ? "Колено справа" : "Локоть справа";
      const index = start.angles.findIndex((a) => a.name === joint);
      expect(end.angles[index]!.degrees).toBeGreaterThan(
        start.angles[index]!.degrees + 90,
      );
      const left = start.angles.findIndex((a) => a.name === "Локоть слева");
      expect(end.angles[left]!.degrees).toBeCloseTo(
        start.angles[left]!.degrees,
      );
    },
  );
}
