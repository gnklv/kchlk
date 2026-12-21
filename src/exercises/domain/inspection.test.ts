import { expansion } from "../library/expansion";
import { expect, it } from "vitest";
import { exerciseIds, type ExerciseId } from "./movements";
import { getInspectionPose } from "./inspection";

const contactCounts: Partial<Record<ExerciseId, number>> = {
  pushUp: 4,
  standingCableHipExtension: 3,
  dumbbellForwardLunge: 1,
  dumbbellStepUp: 1,
  singleLegDumbbellRomanianDeadlift: 1,
  chestSupportedDumbbellRow: 5,
  pronatedPullUp: 2,
  plateLoadedHackSquat: 8,
  barbellGluteBridge: 5,
  inclineDumbbellBicepsCurl: 6,
  forearmSidePlank: 3,
  forearmPlank: 6,
  floorCrunch: 3,
  inclineSledLegPress: 6,
  lyingMachineLegCurl: 7,
  seatedMachineLegCurl: 8,
  seatedMachineLegExtension: 8,
  dumbbellBicepsCurl: 3,
  barbellHipThrust: 5,
  seatedDumbbellShoulderPress: 6,
};
for (const exercise of exerciseIds) {
  it.each([true, false])(
    `preserves segment lengths and contacts in ${exercise}, woman=%s`,
    (woman) => {
      const start = getInspectionPose(exercise, woman, 0);
      const fixedSupports = start.contacts.filter((c) =>
        c.name.startsWith("Опора"),
      );
      const expanded = Object.hasOwn(expansion, exercise);
      expect(fixedSupports).toHaveLength(
        expanded ? (contactCounts[exercise] ?? 2) : 2,
      );
      // Scan between the detailed inspection poses too. Aggregate the
      // largest residual so dense sampling stays inexpensive in CI.
      let worstContact = 0;
      for (let step = 0; step <= 100; step++) {
        const t = step / 100;
        const pose = getInspectionPose(exercise, woman, t);
        for (const { point, target } of pose.contacts) {
          worstContact = Math.max(
            worstContact,
            Math.hypot(
              point[0] - target[0],
              point[1] - target[1],
              point[2] - target[2],
            ),
          );
        }
        if (![0, 20, 50, 75, 100].includes(step)) continue;
        expect(pose.bones).toHaveLength(
          ["latPulldown", "seatedCableRow", "floorCrunch"].includes(exercise)
            ? 16
            : [
                  "barbellFrontSquat",
                  "seatedDumbbellWristCurl",
                  "seatedReverseDumbbellWristCurl",
                ].includes(exercise)
              ? 17
              : 15,
        );
        expect(pose.lengths).toHaveLength(pose.bones.length);
        expect(pose.angles).toHaveLength(8);
        expect(pose.contacts).toHaveLength(
          contactCounts[exercise] ?? (expanded ? 2 : 4),
        );
        // Contact travels over the rounded step as the foot rotates.
        if (exercise !== "standingMachineCalfRaise" && !expanded)
          expect(
            pose.contacts.filter((c) => c.name.startsWith("Опора")),
          ).toEqual(fixedSupports);
        for (const { a, b, expected } of pose.lengths) {
          expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeCloseTo(
            expected,
            8,
          );
        }
        for (const { degrees } of pose.angles) {
          expect(degrees).toBeGreaterThanOrEqual(0);
          expect(degrees).toBeLessThanOrEqual(180);
        }
      }
      expect(worstContact).toBeCloseTo(0, 8);
    },
  );
}

it.each([true, false])(
  "preserves the movement-specific joint conventions, woman=%s",
  (woman) => {
    function change(exercise: ExerciseId, joint: string) {
      const angle = (t: number) =>
        getInspectionPose(exercise, woman, t).angles.find(
          (a) => a.name === joint,
        )!.degrees;
      return angle(1) - angle(0);
    }
    expect(change("barbellSquat", "Колено справа")).toBeGreaterThan(90);
    expect(change("barbellSquat", "Локоть слева")).toBeCloseTo(0);
    expect(change("dumbbellBicepsCurl", "Локоть справа")).toBeGreaterThan(90);
    expect(change("dumbbellBicepsCurl", "Локоть слева")).toBeCloseTo(0);
    expect(change("conventionalBarbellDeadlift", "Колено справа")).toBeLessThan(
      0,
    );
    expect(change("dumbbellLateralRaise", "Плечо слева")).toBeGreaterThan(60);
    expect(change("latPulldown", "Локоть слева")).toBeGreaterThan(60);
    expect(change("barbellBenchPress", "Локоть справа")).toBeGreaterThan(60);
  },
);

it("converts the bench skeleton and contacts to world coordinates", () => {
  const pose = getInspectionPose("barbellBenchPress", false, 0);
  expect(pose.bones[0]![1][2]).toBeLessThan(0);
  expect(
    pose.contacts.find((c) => c.name === "Хват справа")!.point[1],
  ).toBeGreaterThan(0);
  expect(
    pose.contacts.find((c) => c.name === "Опора справа")!.point[1],
  ).toBeLessThan(0);
});
