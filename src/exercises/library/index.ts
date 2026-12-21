import { expansion } from "./expansion";
import type { Manifest } from "./manifest";
import type { defineMovement } from "../domain/defineMovement";
import barbellSquat from "./barbellSquat/manifest";
import barbellBenchPress from "./barbellBenchPress/manifest";
import conventionalBarbellDeadlift from "./conventionalBarbellDeadlift/manifest";
import latPulldown from "./latPulldown/manifest";
import dumbbellLateralRaise from "./dumbbellLateralRaise/manifest";
import dumbbellBicepsCurl from "./dumbbellBicepsCurl/manifest";
import romanianBarbellDeadlift from "./romanianBarbellDeadlift/manifest";
import seatedCableRow from "./seatedCableRow/manifest";
import barbellHipThrust from "./barbellHipThrust/manifest";
import seatedDumbbellShoulderPress from "./seatedDumbbellShoulderPress/manifest";
import straightBarCablePushdown from "./straightBarCablePushdown/manifest";
import seatedMachineLegExtension from "./seatedMachineLegExtension/manifest";
import lyingMachineLegCurl from "./lyingMachineLegCurl/manifest";
import standingMachineCalfRaise from "./standingMachineCalfRaise/manifest";

import inclineSledLegPress from "./inclineSledLegPress/manifest";
import floorCrunch from "./floorCrunch/manifest";
import dumbbellBenchPress from "./dumbbellBenchPress/manifest";
import inclineBarbellBenchPress from "./inclineBarbellBenchPress/manifest";
import inclineDumbbellBenchPress from "./inclineDumbbellBenchPress/manifest";

import chestSupportedDumbbellRow from "./chestSupportedDumbbellRow/manifest";
import singleArmDumbbellRow from "./singleArmDumbbellRow/manifest";
import bentOverBarbellRow from "./bentOverBarbellRow/manifest";

import pronatedPullUp from "./pronatedPullUp/manifest";
import dumbbellGobletSquat from "./dumbbellGobletSquat/manifest";
import dumbbellReverseLunge from "./dumbbellReverseLunge/manifest";

import dumbbellBulgarianSplitSquat from "./dumbbellBulgarianSplitSquat/manifest";
import seatedMachineLegCurl from "./seatedMachineLegCurl/manifest";
import standingDumbbellHammerCurl from "./standingDumbbellHammerCurl/manifest";

import standingBarbellBicepsCurl from "./standingBarbellBicepsCurl/manifest";
import standingDumbbellShoulderPress from "./standingDumbbellShoulderPress/manifest";
import forearmPlank from "./forearmPlank/manifest";

import flatDumbbellFly from "./flatDumbbellFly/manifest";
import seatedMachineChestFly from "./seatedMachineChestFly/manifest";
import assistedNeutralPullUp from "./assistedNeutralPullUp/manifest";
import straightArmCablePulldown from "./straightArmCablePulldown/manifest";
import plateLoadedHackSquat from "./plateLoadedHackSquat/manifest";
import barbellGluteBridge from "./barbellGluteBridge/manifest";

import standingCableHipAbduction from "./standingCableHipAbduction/manifest";
import dumbbellRomanianDeadlift from "./dumbbellRomanianDeadlift/manifest";
import seatedPlateLoadedCalfRaise from "./seatedPlateLoadedCalfRaise/manifest";
import seatedMachineReverseFly from "./seatedMachineReverseFly/manifest";
import singleArmCableLateralRaise from "./singleArmCableLateralRaise/manifest";
import inclineDumbbellBicepsCurl from "./inclineDumbbellBicepsCurl/manifest";

import standingOverheadRopeExtension from "./standingOverheadRopeExtension/manifest";
import lyingEzBarTricepsExtension from "./lyingEzBarTricepsExtension/manifest";
import forearmSidePlank from "./forearmSidePlank/manifest";

type Registration = {
  manifest: Manifest;
  load: () => Promise<{ default: ReturnType<typeof defineMovement> }>;
};

// Keys are durable journal IDs. Order here preserves the lab's original menu.
function variant<Id extends keyof typeof expansion>(id: Id) {
  return {
    manifest: expansion[id],
    load: async () => ({
      default: (await import("./expanded/motions")).motion(id),
    }),
  };
}
export const library = {
  barbellSquat: {
    manifest: barbellSquat,
    load: () => import("./barbellSquat/motion"),
  },
  barbellBenchPress: {
    manifest: barbellBenchPress,
    load: () => import("./barbellBenchPress/motion"),
  },
  conventionalBarbellDeadlift: {
    manifest: conventionalBarbellDeadlift,
    load: () => import("./conventionalBarbellDeadlift/motion"),
  },
  latPulldown: {
    manifest: latPulldown,
    load: () => import("./latPulldown/motion"),
  },
  dumbbellLateralRaise: {
    manifest: dumbbellLateralRaise,
    load: () => import("./dumbbellLateralRaise/motion"),
  },
  dumbbellBicepsCurl: {
    manifest: dumbbellBicepsCurl,
    load: () => import("./dumbbellBicepsCurl/motion"),
  },
  romanianBarbellDeadlift: {
    manifest: romanianBarbellDeadlift,
    load: () => import("./romanianBarbellDeadlift/motion"),
  },
  seatedCableRow: {
    manifest: seatedCableRow,
    load: () => import("./seatedCableRow/motion"),
  },
  barbellHipThrust: {
    manifest: barbellHipThrust,
    load: () => import("./barbellHipThrust/motion"),
  },
  seatedDumbbellShoulderPress: {
    manifest: seatedDumbbellShoulderPress,
    load: () => import("./seatedDumbbellShoulderPress/motion"),
  },
  straightBarCablePushdown: {
    manifest: straightBarCablePushdown,
    load: () => import("./straightBarCablePushdown/motion"),
  },
  seatedMachineLegExtension: {
    manifest: seatedMachineLegExtension,
    load: () => import("./seatedMachineLegExtension/motion"),
  },
  lyingMachineLegCurl: {
    manifest: lyingMachineLegCurl,
    load: () => import("./lyingMachineLegCurl/motion"),
  },
  standingMachineCalfRaise: {
    manifest: standingMachineCalfRaise,
    load: () => import("./standingMachineCalfRaise/motion"),
  },
  inclineSledLegPress: {
    manifest: inclineSledLegPress,
    load: () => import("./inclineSledLegPress/motion"),
  },
  floorCrunch: {
    manifest: floorCrunch,
    load: () => import("./floorCrunch/motion"),
  },
  dumbbellBenchPress: {
    manifest: dumbbellBenchPress,
    load: () => import("./dumbbellBenchPress/motion"),
  },
  inclineBarbellBenchPress: {
    manifest: inclineBarbellBenchPress,
    load: () => import("./inclineBarbellBenchPress/motion"),
  },
  inclineDumbbellBenchPress: {
    manifest: inclineDumbbellBenchPress,
    load: () => import("./inclineDumbbellBenchPress/motion"),
  },
  chestSupportedDumbbellRow: {
    manifest: chestSupportedDumbbellRow,
    load: () => import("./chestSupportedDumbbellRow/motion"),
  },
  singleArmDumbbellRow: {
    manifest: singleArmDumbbellRow,
    load: () => import("./singleArmDumbbellRow/motion"),
  },
  bentOverBarbellRow: {
    manifest: bentOverBarbellRow,
    load: () => import("./bentOverBarbellRow/motion"),
  },
  pronatedPullUp: {
    manifest: pronatedPullUp,
    load: () => import("./pronatedPullUp/motion"),
  },
  dumbbellGobletSquat: {
    manifest: dumbbellGobletSquat,
    load: () => import("./dumbbellGobletSquat/motion"),
  },
  dumbbellReverseLunge: {
    manifest: dumbbellReverseLunge,
    load: () => import("./dumbbellReverseLunge/motion"),
  },
  dumbbellBulgarianSplitSquat: {
    manifest: dumbbellBulgarianSplitSquat,
    load: () => import("./dumbbellBulgarianSplitSquat/motion"),
  },
  seatedMachineLegCurl: {
    manifest: seatedMachineLegCurl,
    load: () => import("./seatedMachineLegCurl/motion"),
  },
  standingDumbbellHammerCurl: {
    manifest: standingDumbbellHammerCurl,
    load: () => import("./standingDumbbellHammerCurl/motion"),
  },
  standingBarbellBicepsCurl: {
    manifest: standingBarbellBicepsCurl,
    load: () => import("./standingBarbellBicepsCurl/motion"),
  },
  standingDumbbellShoulderPress: {
    manifest: standingDumbbellShoulderPress,
    load: () => import("./standingDumbbellShoulderPress/motion"),
  },
  forearmPlank: {
    manifest: forearmPlank,
    load: () => import("./forearmPlank/motion"),
  },
  flatDumbbellFly: {
    manifest: flatDumbbellFly,
    load: () => import("./flatDumbbellFly/motion"),
  },
  seatedMachineChestFly: {
    manifest: seatedMachineChestFly,
    load: () => import("./seatedMachineChestFly/motion"),
  },
  assistedNeutralPullUp: {
    manifest: assistedNeutralPullUp,
    load: () => import("./assistedNeutralPullUp/motion"),
  },
  straightArmCablePulldown: {
    manifest: straightArmCablePulldown,
    load: () => import("./straightArmCablePulldown/motion"),
  },
  plateLoadedHackSquat: {
    manifest: plateLoadedHackSquat,
    load: () => import("./plateLoadedHackSquat/motion"),
  },
  barbellGluteBridge: {
    manifest: barbellGluteBridge,
    load: () => import("./barbellGluteBridge/motion"),
  },
  standingCableHipAbduction: {
    manifest: standingCableHipAbduction,
    load: () => import("./standingCableHipAbduction/motion"),
  },
  dumbbellRomanianDeadlift: {
    manifest: dumbbellRomanianDeadlift,
    load: () => import("./dumbbellRomanianDeadlift/motion"),
  },
  seatedPlateLoadedCalfRaise: {
    manifest: seatedPlateLoadedCalfRaise,
    load: () => import("./seatedPlateLoadedCalfRaise/motion"),
  },
  seatedMachineReverseFly: {
    manifest: seatedMachineReverseFly,
    load: () => import("./seatedMachineReverseFly/motion"),
  },
  singleArmCableLateralRaise: {
    manifest: singleArmCableLateralRaise,
    load: () => import("./singleArmCableLateralRaise/motion"),
  },
  inclineDumbbellBicepsCurl: {
    manifest: inclineDumbbellBicepsCurl,
    load: () => import("./inclineDumbbellBicepsCurl/motion"),
  },
  standingOverheadRopeExtension: {
    manifest: standingOverheadRopeExtension,
    load: () => import("./standingOverheadRopeExtension/motion"),
  },
  lyingEzBarTricepsExtension: {
    manifest: lyingEzBarTricepsExtension,
    load: () => import("./lyingEzBarTricepsExtension/motion"),
  },
  forearmSidePlank: {
    manifest: forearmSidePlank,
    load: () => import("./forearmSidePlank/motion"),
  },
  pushUp: variant("pushUp"),
  bentOverDumbbellRow: variant("bentOverDumbbellRow"),
  seatedMachineChestPress: variant("seatedMachineChestPress"),
  seatedMachineRow: variant("seatedMachineRow"),
  seatedMachineShoulderPress: variant("seatedMachineShoulderPress"),
  standingBarbellOverheadPress: variant("standingBarbellOverheadPress"),
  neutralGripLatPulldown: variant("neutralGripLatPulldown"),
  supinatedLatPulldown: variant("supinatedLatPulldown"),
  wideGripCableRow: variant("wideGripCableRow"),
  ropeCablePushdown: variant("ropeCablePushdown"),
  singleArmCablePushdown: variant("singleArmCablePushdown"),
  seatedEzBarPreacherCurl: variant("seatedEzBarPreacherCurl"),
  closeGripBarbellBenchPress: variant("closeGripBarbellBenchPress"),
  dumbbellFloorPress: variant("dumbbellFloorPress"),
  standingCableChestFly: variant("standingCableChestFly"),
  seatedMachineHipAbduction: variant("seatedMachineHipAbduction"),
  seatedMachineHipAdduction: variant("seatedMachineHipAdduction"),
  standingCableHipExtension: variant("standingCableHipExtension"),
  barbellFrontSquat: variant("barbellFrontSquat"),
  dumbbellForwardLunge: variant("dumbbellForwardLunge"),
  dumbbellStepUp: variant("dumbbellStepUp"),
  sumoBarbellDeadlift: variant("sumoBarbellDeadlift"),
  bodyweightHipExtension: variant("bodyweightHipExtension"),
  cablePullThrough: variant("cablePullThrough"),
  chinUp: variant("chinUp"),
  neutralGripPullUp: variant("neutralGripPullUp"),
  parallelBarDip: variant("parallelBarDip"),
  ropeFacePull: variant("ropeFacePull"),
  bentOverDumbbellReverseFly: variant("bentOverDumbbellReverseFly"),
  dumbbellFrontRaise: variant("dumbbellFrontRaise"),
  reverseCrunch: variant("reverseCrunch"),
  kneelingCableCrunch: variant("kneelingCableCrunch"),
  hangingKneeRaise: variant("hangingKneeRaise"),
  standingDumbbellCalfRaise: variant("standingDumbbellCalfRaise"),
  sledCalfPress: variant("sledCalfPress"),
  standingEzBarBicepsCurl: variant("standingEzBarBicepsCurl"),
  smithBenchPress: variant("smithBenchPress"),
  inclineSmithBenchPress: variant("inclineSmithBenchPress"),
  smithSquat: variant("smithSquat"),
  chestSupportedTBarRow: variant("chestSupportedTBarRow"),
  plateLoadedInclineChestPress: variant("plateLoadedInclineChestPress"),
  plateLoadedShoulderPress: variant("plateLoadedShoulderPress"),
  assistedParallelBarDip: variant("assistedParallelBarDip"),
  weightedPronatedPullUp: variant("weightedPronatedPullUp"),
  weightedParallelBarDip: variant("weightedParallelBarDip"),
  seatedConcentrationCurl: variant("seatedConcentrationCurl"),
  reverseEzBarCurl: variant("reverseEzBarCurl"),
  standingCableBicepsCurl: variant("standingCableBicepsCurl"),
  seatedDumbbellWristCurl: variant("seatedDumbbellWristCurl"),
  seatedReverseDumbbellWristCurl: variant("seatedReverseDumbbellWristCurl"),
  dumbbellShrug: variant("dumbbellShrug"),
  singleLegDumbbellRomanianDeadlift: variant(
    "singleLegDumbbellRomanianDeadlift",
  ),
  singleLegSledPress: variant("singleLegSledPress"),
  halfKneelingSingleArmCablePress: variant("halfKneelingSingleArmCablePress"),
} as const satisfies Record<string, Registration>;

export type ExerciseId = keyof typeof library;
export const exerciseIds = Object.keys(library) as ExerciseId[];
export function isExerciseId(id: unknown): id is ExerciseId {
  return typeof id === "string" && Object.hasOwn(library, id);
}

export function projectLibrary<T>(
  select: (manifest: Manifest, id: ExerciseId) => T,
) {
  return Object.fromEntries(
    exerciseIds.map((id) => [id, select(library[id].manifest, id)]),
  ) as Record<ExerciseId, T>;
}
export const manifests = projectLibrary((m) => m);
export const catalogIds = [...exerciseIds].sort(
  (a, b) => manifests[a].catalogOrder - manifests[b].catalogOrder,
);
export const labIds = [...exerciseIds].sort(
  (a, b) => manifests[a].labOrder - manifests[b].labOrder,
);

export type MovementMap = {
  [Id in ExerciseId]: Awaited<
    ReturnType<(typeof library)[Id]["load"]>
  >["default"];
};
export type Movement = MovementMap[ExerciseId];
export async function loadMovement(id: ExerciseId): Promise<Movement> {
  return (await library[id].load()).default;
}
