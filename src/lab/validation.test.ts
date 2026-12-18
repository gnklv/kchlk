import { expect, it } from "vitest";
import {
  getInspectionPose,
  type InspectionPose,
} from "../exercises/domain/inspection";
import { validateCycle } from "./validation";

function pose(): InspectionPose {
  return {
    bones: [
      [
        [0, 0, 0],
        [0, 0, 5],
      ],
    ],
    lengths: [{ name: "Плечо", a: [0, 0, 0], b: [3, 4, 0], expected: 5 }],
    contacts: [{ name: "Хват", point: [1, 2, 3], target: [1, 2, 3] }],
    angles: [{ name: "Локоть", point: [3, 4, 0], degrees: 90 }],
  };
}

it("includes both endpoints and tolerates floating-point noise", () => {
  const times: number[] = [];
  const results = validateCycle((t) => {
    times.push(t);
    return {
      ...pose(),
      contacts: [
        { name: "Кисть", point: [0, 0, 0], target: [0, 0, t * 1e-10] },
      ],
    };
  }, 4);
  expect(times).toEqual([0, 0.25, 0.5, 0.75, 1]);
  expect(results.map((r) => r.failed)).toEqual([false, false, false, false]);
});

it("locates the worst length, contact and endpoint drift independently", () => {
  const results = validateCycle(
    (t) => ({
      ...pose(),
      lengths: [
        {
          name: "Плечо",
          a: [0, 0, 0],
          b: [3, 4, 0],
          expected: t === 0.25 ? 2 : 5,
        },
      ],
      contacts: [
        { name: "Хват", point: [0, 0, t === 0.75 ? 4 : 1], target: [0, 0, 1] },
      ],
      bones: [
        [
          [0, 0, 0],
          [0, 0, t * 2],
        ],
      ],
    }),
    4,
  );
  expect(results).toMatchObject([
    { failed: true, frame: 1, error: 3, name: "Плечо" },
    { failed: true, frame: 3, error: 3, name: "Хват" },
    { failed: true, frame: 4, error: 2 },
    { failed: false },
  ]);
});

it("marks non-finite coordinates and angles", () => {
  expect(
    validateCycle(
      () => ({
        ...pose(),
        angles: [{ name: "Локоть", point: [0, 0, 0], degrees: NaN }],
      }),
      1,
    )[3],
  ).toMatchObject({ failed: true, name: "Локоть" });
  expect(
    validateCycle(
      () => ({
        ...pose(),
        bones: [
          [
            [0, 0, Infinity],
            [0, 0, 0],
          ],
        ],
      }),
      1,
    )[3],
  ).toMatchObject({ failed: true });
});

it("reports unreachable frames and continues sampling", () => {
  const results = validateCycle((t) => {
    if (t === 0.5) throw new RangeError();
    return {
      ...pose(),
      bones: [
        [
          [0, 0, 0],
          [t, 0, 0],
        ],
      ],
    };
  }, 2);
  expect(results[3]).toMatchObject({ failed: true, frame: 1 });
  expect(results[2]).toMatchObject({ failed: true, error: 1, frame: 2 });
  expect(
    validateCycle(() => {
      throw new RangeError();
    }, 1)[2]?.failed,
  ).toBe(true);
  expect(() =>
    validateCycle(() => {
      throw new TypeError();
    }, 1),
  ).toThrow(TypeError);
  expect(() => validateCycle(pose, 0)).toThrow(RangeError);
});

it.each([
  "barbellSquat",
  "dumbbellBicepsCurl",
  "latPulldown",
  "seatedCableRow",
  "dumbbellBenchPress",
  "inclineBarbellBenchPress",
  "inclineDumbbellBenchPress",
  "chestSupportedDumbbellRow",
  "singleArmDumbbellRow",
  "bentOverBarbellRow",
  "pronatedPullUp",
  "dumbbellGobletSquat",
  "dumbbellReverseLunge",
  "dumbbellBulgarianSplitSquat",
  "seatedMachineLegCurl",
  "standingDumbbellHammerCurl",
  "standingBarbellBicepsCurl",
  "standingDumbbellShoulderPress",
  "forearmPlank",
  "flatDumbbellFly",
  "seatedMachineChestFly",
  "assistedNeutralPullUp",
  "straightArmCablePulldown",
  "plateLoadedHackSquat",
  "barbellGluteBridge",
  "standingCableHipAbduction",
  "dumbbellRomanianDeadlift",
  "seatedPlateLoadedCalfRaise",
  "seatedMachineReverseFly",
  "singleArmCableLateralRaise",
  "inclineDumbbellBicepsCurl",
  "standingOverheadRopeExtension",
  "lyingEzBarTricepsExtension",
  "forearmSidePlank",
  "floorCrunch",
  "inclineSledLegPress",
  "lyingMachineLegCurl",
  "standingMachineCalfRaise",
  "seatedMachineLegExtension",
  "straightBarCablePushdown",
  "seatedDumbbellShoulderPress",
  "barbellHipThrust",
  "dumbbellLateralRaise",
] as const)("validates both body shapes for %s", (exercise) => {
  for (const woman of [false, true]) {
    const checks = validateCycle(
      (cycle) =>
        getInspectionPose(exercise, woman, 1 - Math.abs(2 * cycle - 1)),
      100,
    );
    expect(checks.filter((c) => c.failed)).toEqual([]);
  }
});
