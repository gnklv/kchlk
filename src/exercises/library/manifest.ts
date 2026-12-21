import type { MuscleId, MuscleRoles } from "../domain/muscleRoles";

export type Group = "chest" | "legs" | "back" | "shoulders" | "arms" | "core";
export type Gear =
  "bar" | "dumbbell" | "cable" | "machine" | "bodyweight" | "pullUpBar";
export type LoadBasis =
  | "totalBarbell"
  | "perDumbbell"
  | "stack"
  | "plates"
  | "bodyweight"
  | "addedWeight"
  | "assistance"
  | "duration";
export type Translation = readonly [ru: string, en: string];
export type ViewPreset = { azimuthDeg: number; label: Translation };
export type CameraProfile =
  | "lunge"
  | "freeRow"
  | "sled"
  | "crunch"
  | "legCurl"
  | "legExtension"
  | "level"
  | "squat"
  | "inclineBench"
  | "bench"
  | "rear"
  | "thrust"
  | "raise";
export type LabSetup = {
  angles: readonly [number, number, number, number];
  elevation: number;
  range: readonly [number, number];
  quick: readonly number[];
  closeUp: boolean;
};
export type PlanningObjective =
  | "squat"
  | "flatPress"
  | "row"
  | "romanianHinge"
  | "hipThrust"
  | "legCurl"
  | "lunge"
  | "hipAbduction"
  | "sidePlank"
  | "frontPlank"
  | "verticalPull"
  | "overheadPress";

// Reviewed set contributions are independent of the illustration's muscle roles.
export type SetContributions = {
  direct: readonly MuscleId[];
  indirect: readonly MuscleId[];
};
export type Manifest = {
  planning?: {
    revision: number;
    approval?: {
      revision: number;
      objectives: readonly PlanningObjective[];
      volume?: SetContributions;
    };
  };
  slug: string;
  catalogOrder: number;
  labOrder: number;
  family: string;
  group: Group;
  gear: Gear;
  supports: readonly (
    | "chestPressStation"
    | "machineRowStation"
    | "shoulderPressStation"
    | "neutralHandle"
    | "preacherBench"
    | "dualPulley"
    | "hipAbductionStation"
    | "hipAdductionStation"
    | "stepBox"
    | "extensionBench"
    | "neutralPullUpBar"
    | "parallelBars"
    | "smithMachine"
    | "tBarStation"
    | "inclineLeverPress"
    | "overheadLeverPress"
    | "assistedDipStation"
    | "dipBelt"
    | "adjustablePulley"
    | "lowPulley"
    | "ankleCuff"
    | "singleHandle"
    | "seatedCalfStation"
    | "reverseFlyStation"
    | "chestFlyStation"
    | "assistedPullUpStation"
    | "hackSquatStation"
    | "pullUpBar"
    | "sledStation"
    | "curlStation"
    | "calfStation"
    | "seatedCurlStation"
    | "legExtensionStation"
    | "highPulley"
    | "straightBar"
    | "uprightBench"
    | "barPad"
    | "inclineBench"
    | "rope"
    | "ezBar"
    | "flatBench"
    | "rack"
    | "pulldownStation"
    | "lowRowStation"
  )[];
  priorities: readonly (Group | "glutes")[];
  sideBasis?: "supportSide" | "arm" | "frontLeg" | "leg";
  load: LoadBasis;
  labels: {
    name: Translation;
    phases: readonly [Translation, Translation];
    muscles: Translation;
  };
  roles: MuscleRoles;
  preview: boolean;
  review: "pending" | "reviewed";
  initialFraction: number;
  views: {
    presets: readonly [ViewPreset, ...ViewPreset[]];
    curve: CameraProfile;
    lab: LabSetup;
    tools?: "bench" | "thrust" | "deadlift" | "pulldown" | "row" | "raise";
  };
};

export function preset(azimuthDeg: number, ru: string, en: string): ViewPreset {
  return { azimuthDeg, label: [ru, en] };
}
export function presets(
  angle: number,
  back = preset(180, "Сзади", "Rear"),
  front = preset(0, "Спереди", "Front"),
): Manifest["views"]["presets"] {
  return [
    preset(angle, "Под углом", "Angled"),
    preset(90, "Сбоку", "Side"),
    front,
    back,
  ];
}
export const standardViews = presets(70);
export const standardLab: LabSetup = {
  angles: [0, 45, 70, 90],
  elevation: 0,
  range: [0, 25],
  quick: [0, 20, 45, 70, 90, 135, 180],
  closeUp: true,
};
