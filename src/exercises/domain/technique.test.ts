import { expect, it } from "vitest";
import { getInspectionPose } from "./inspection";
import { exerciseIds, movements, type ExerciseId } from "./movements";
import { getFigureProportions } from "./proportions";
import { fullPose } from "./skeleton";

// Minimum visible changes for this illustration, in degrees or model units.
// They are regression bounds, never prescribed human ranges of motion.
const checks = {
  barbellBenchPress: { elbow: 80 },
  barbellSquat: { hip: 70, knee: 90 },
  latPulldown: { shoulder: -80, elbow: 85 },
  dumbbellLateralRaise: { shoulder: 60 },
  conventionalBarbellDeadlift: { hip: -90, knee: -60 },
  dumbbellBicepsCurl: { elbow: 90 },
  romanianBarbellDeadlift: { hip: 70 },
  seatedCableRow: { elbow: 70 },
  barbellHipThrust: { hip: -50 },
  seatedDumbbellShoulderPress: { elbow: -80, shoulder: 80 },
  straightBarCablePushdown: { elbow: -75 },
  seatedMachineLegExtension: { knee: -60 },
  lyingMachineLegCurl: { knee: 70 },
  standingMachineCalfRaise: { heel: 12 },
  inclineSledLegPress: { hip: 25, knee: 55 },
  floorCrunch: { shoulderHeight: 15 },
  dumbbellBenchPress: { elbow: 80 },
  inclineBarbellBenchPress: { elbow: 80 },
  inclineDumbbellBenchPress: { elbow: 80 },
  chestSupportedDumbbellRow: { elbow: 45 },
  singleArmDumbbellRow: { elbow: 60 },
  bentOverBarbellRow: { elbow: 80 },
  pronatedPullUp: { elbow: 90, shoulder: -90 },
  dumbbellGobletSquat: { hip: 65, knee: 90 },
  dumbbellReverseLunge: { hip: 60, knee: 65 },
  dumbbellBulgarianSplitSquat: { hip: 50, knee: 50 },
  seatedMachineLegCurl: { knee: 70 },
  standingDumbbellHammerCurl: { elbow: 90 },
  standingBarbellBicepsCurl: { elbow: 90 },
  standingDumbbellShoulderPress: { elbow: -80, shoulder: 80 },
  forearmPlank: { hold: 0 },
  flatDumbbellFly: { width: -100 },
  seatedMachineChestFly: { width: -100 },
  assistedNeutralPullUp: { elbow: 90, shoulder: -90 },
  straightArmCablePulldown: { shoulder: -90 },
  plateLoadedHackSquat: { hip: 35, knee: 65 },
  barbellGluteBridge: { hip: -30 },
  standingCableHipAbduction: { footOut: 55 },
  dumbbellRomanianDeadlift: { hip: 70 },
  seatedPlateLoadedCalfRaise: { heel: 12 },
  seatedMachineReverseFly: { width: 100 },
  singleArmCableLateralRaise: { shoulder: 55 },
  inclineDumbbellBicepsCurl: { elbow: 90 },
  standingOverheadRopeExtension: { elbow: -75 },
  lyingEzBarTricepsExtension: { elbow: 75 },
  forearmSidePlank: { hold: 0 },
  pushUp: { elbow: 90 },
  bentOverDumbbellRow: { elbow: 70 },
  seatedMachineChestPress: { elbow: -65 },
  seatedMachineRow: { elbow: 75 },
  seatedMachineShoulderPress: { shoulder: 75 },
  standingBarbellOverheadPress: { elbow: -80 },
  neutralGripLatPulldown: { elbow: 75 },
  supinatedLatPulldown: { elbow: 75 },
  wideGripCableRow: { elbow: 65 },
  ropeCablePushdown: { elbow: -60 },
  singleArmCablePushdown: { elbow: -70 },
  seatedEzBarPreacherCurl: { elbow: 85 },
  closeGripBarbellBenchPress: { elbow: 55 },
  dumbbellFloorPress: { elbow: 50 },
  standingCableChestFly: { width: -220 },
  seatedMachineHipAbduction: { footOut: 45 },
  seatedMachineHipAdduction: { footOut: -45 },
  standingCableHipExtension: { footDepth: -85 },
  barbellFrontSquat: { knee: 75 },
  dumbbellForwardLunge: { footDepth: 120 },
  dumbbellStepUp: { knee: -60 },
  sumoBarbellDeadlift: { hip: -60 },
  bodyweightHipExtension: { hip: -45 },
  cablePullThrough: { hip: -75 },
  chinUp: { elbow: 90 },
  neutralGripPullUp: { elbow: 85 },
  parallelBarDip: { elbow: 80 },
  ropeFacePull: { elbow: 60 },
  bentOverDumbbellReverseFly: { width: 220 },
  dumbbellFrontRaise: { shoulder: 65 },
  reverseCrunch: { hip: 35 },
  kneelingCableCrunch: { hip: 46 },
  hangingKneeRaise: { hip: 80 },
  standingDumbbellCalfRaise: { shoulderHeight: 9 },
  sledCalfPress: { toeDepth: 12 },
  standingEzBarBicepsCurl: { elbow: 95 },
  smithBenchPress: { elbow: 75 },
  inclineSmithBenchPress: { elbow: 85 },
  smithSquat: { knee: 85 },
  chestSupportedTBarRow: { elbow: 80 },
  plateLoadedInclineChestPress: { elbow: -65 },
  plateLoadedShoulderPress: { elbow: -75 },
  assistedParallelBarDip: { elbow: 80 },
  weightedPronatedPullUp: { elbow: 85 },
  weightedParallelBarDip: { elbow: 80 },
  seatedConcentrationCurl: { elbow: 95 },
  reverseEzBarCurl: { elbow: 95 },
  standingCableBicepsCurl: { elbow: 95 },
  seatedDumbbellWristCurl: { wristRise: 14 },
  seatedReverseDumbbellWristCurl: { wristRise: 14 },
  dumbbellShrug: { shoulderHeight: 15 },
  singleLegDumbbellRomanianDeadlift: { hip: 65 },
  singleLegSledPress: { knee: 55 },
  halfKneelingSingleArmCablePress: { elbow: -85 },
} satisfies Record<
  ExerciseId,
  Partial<Record<keyof ReturnType<typeof measure>, number>>
>;

function measure(id: ExerciseId, woman: boolean, t: number) {
  const inspection = getInspectionPose(id, woman, t);
  const angle = (joint: string) =>
    inspection.angles.find((a) => a.name === joint + " справа")!.degrees;
  const shape = getFigureProportions(woman);
  const { right, left } = fullPose(movements[id].pose(t, shape), shape);
  return {
    elbow: angle("Локоть"),
    shoulder: angle("Плечо"),
    hip: angle("Тазобедренный сустав"),
    knee: angle("Колено"),
    heel: "heel" in right ? right.heel[1] : NaN,
    shoulderHeight: right.shoulder[1],
    width: right.grip[0] - left.grip[0],
    footOut: right.ankle[0] - right.hip[0],
    footDepth: right.ankle[2],
    toeDepth: "tip" in right ? right.tip[2] : NaN,
    wristRise: right.grip[1],
    hold: 0,
  };
}

for (const id of exerciseIds) {
  it.each([false, true])(
    `${id} follows its opening phase, woman=%s`,
    (woman) => {
      const movement = movements[id];
      const check = checks[id];
      const shape = getFigureProportions(woman);
      if ("hold" in check) {
        expect(movement.repetition.kind).toBe("hold");
        expect(movement.pose(1, shape)).toEqual(movement.pose(0, shape));
        return;
      }
      expect(movement.repetition.kind).toBe("repetition");
      const a = measure(id, woman, 0),
        b = measure(id, woman, 1);
      for (const [name, minimum] of Object.entries(check)) {
        const key = name as keyof typeof a;
        expect((b[key] - a[key]) * Math.sign(minimum), name).toBeGreaterThan(
          Math.abs(minimum),
        );
      }
    },
  );
}
