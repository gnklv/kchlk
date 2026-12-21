import { defineMovement } from "../../domain/defineMovement";
import {
  cosineEase,
  smoothStep,
  createRepetition,
} from "../../domain/repetition";
import { rig, type Id, type Routine } from "./rig";
import { presses } from "./presses";
import { pulls } from "./pulls";
import { arms } from "./arms";
import { lower } from "./lower";
const routines: Record<Id, Routine> = {
  pushUp: presses,
  seatedMachineChestPress: presses,
  seatedMachineShoulderPress: presses,
  standingBarbellOverheadPress: presses,
  closeGripBarbellBenchPress: presses,
  dumbbellFloorPress: presses,
  standingCableChestFly: presses,
  parallelBarDip: presses,
  smithBenchPress: presses,
  inclineSmithBenchPress: presses,
  plateLoadedInclineChestPress: presses,
  plateLoadedShoulderPress: presses,
  assistedParallelBarDip: presses,
  weightedParallelBarDip: presses,
  halfKneelingSingleArmCablePress: presses,
  bentOverDumbbellRow: pulls,
  seatedMachineRow: pulls,
  neutralGripLatPulldown: pulls,
  supinatedLatPulldown: pulls,
  wideGripCableRow: pulls,
  chinUp: pulls,
  neutralGripPullUp: pulls,
  ropeFacePull: pulls,
  bentOverDumbbellReverseFly: pulls,
  dumbbellFrontRaise: pulls,
  hangingKneeRaise: pulls,
  chestSupportedTBarRow: pulls,
  weightedPronatedPullUp: pulls,
  dumbbellShrug: pulls,
  ropeCablePushdown: arms,
  singleArmCablePushdown: arms,
  seatedEzBarPreacherCurl: arms,
  standingEzBarBicepsCurl: arms,
  seatedConcentrationCurl: arms,
  reverseEzBarCurl: arms,
  standingCableBicepsCurl: arms,
  seatedDumbbellWristCurl: arms,
  seatedReverseDumbbellWristCurl: arms,
  seatedMachineHipAbduction: lower,
  seatedMachineHipAdduction: lower,
  standingCableHipExtension: lower,
  barbellFrontSquat: lower,
  dumbbellForwardLunge: lower,
  dumbbellStepUp: lower,
  sumoBarbellDeadlift: lower,
  bodyweightHipExtension: lower,
  cablePullThrough: lower,
  reverseCrunch: lower,
  kneelingCableCrunch: lower,
  standingDumbbellCalfRaise: lower,
  sledCalfPress: lower,
  smithSquat: lower,
  singleLegDumbbellRomanianDeadlift: lower,
  singleLegSledPress: lower,
};
const startsLowering = new Set<Id>([
  "pushUp",
  "closeGripBarbellBenchPress",
  "dumbbellFloorPress",
  "barbellFrontSquat",
  "dumbbellForwardLunge",
  "parallelBarDip",
  "smithBenchPress",
  "inclineSmithBenchPress",
  "smithSquat",
  "assistedParallelBarDip",
  "weightedParallelBarDip",
  "singleLegDumbbellRomanianDeadlift",
  "singleLegSledPress",
]);
export function motion(id: Id) {
  const lifting = { durationMs: 1650, ease: smoothStep },
    lowering = { durationMs: 2150, ease: cosineEase };
  return defineMovement({
    repetition: startsLowering.has(id)
      ? createRepetition(lowering, lifting)
      : createRepetition(lifting, lowering),
    pose: (t, shape) => ({
      rig: rig(id, t, shape, routines[id](id, t, shape)),
    }),
    track: ({ rig }) => rig.right.tip,
  });
}
