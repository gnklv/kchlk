import type { ExerciseId } from "../exercises/library";
import type { Priority } from "../profile/profile";

type Blueprint = {
  id: string;
  title: readonly [string, string];
  focus: Priority;
  days: readonly (readonly ExerciseId[])[];
};

// Fixed, user-selected routines. No substitutions, approval metadata or assigned loads.
export const starters = [
  {
    id: "foundation",
    title: ["База в зале", "Gym foundations"],
    focus: "balanced",
    days: [
      [
        "dumbbellGobletSquat",
        "dumbbellBenchPress",
        "singleArmDumbbellRow",
        "dumbbellRomanianDeadlift",
        "forearmPlank",
      ],
      [
        "dumbbellRomanianDeadlift",
        "latPulldown",
        "standingDumbbellShoulderPress",
        "dumbbellGobletSquat",
        "dumbbellBenchPress",
      ],
    ],
  },
  {
    id: "full",
    title: ["Всё тело", "Full body"],
    focus: "balanced",
    days: [
      [
        "dumbbellGobletSquat",
        "dumbbellBenchPress",
        "seatedCableRow",
        "forearmPlank",
      ],
      [
        "dumbbellRomanianDeadlift",
        "latPulldown",
        "standingDumbbellShoulderPress",
        "floorCrunch",
      ],
      [
        "dumbbellBenchPress",
        "seatedCableRow",
        "dumbbellGobletSquat",
        "dumbbellRomanianDeadlift",
      ],
    ],
  },
  {
    id: "glutes",
    title: ["Акцент на ягодицы", "Glute focus"],
    focus: "glutes",
    days: [
      [
        "barbellHipThrust",
        "dumbbellGobletSquat",
        "seatedMachineLegCurl",
        "dumbbellBenchPress",
        "seatedCableRow",
      ],
      [
        "standingDumbbellShoulderPress",
        "latPulldown",
        "dumbbellBenchPress",
        "seatedCableRow",
        "forearmSidePlank",
      ],
      [
        "dumbbellRomanianDeadlift",
        "dumbbellReverseLunge",
        "standingCableHipAbduction",
        "forearmPlank",
      ],
    ],
  },
  {
    id: "bench",
    title: ["Верх и низ · жим", "Upper/lower · bench"],
    focus: "chest",
    days: [
      [
        "barbellBenchPress",
        "seatedCableRow",
        "standingDumbbellShoulderPress",
        "latPulldown",
      ],
      ["barbellSquat", "romanianBarbellDeadlift", "forearmPlank"],
      [
        "barbellBenchPress",
        "latPulldown",
        "standingDumbbellShoulderPress",
        "seatedCableRow",
      ],
      ["barbellSquat", "romanianBarbellDeadlift", "forearmSidePlank"],
    ],
  },
  {
    id: "pair",
    title: ["Пара гантелей", "Dumbbell basics"],
    focus: "balanced",
    days: [
      [
        "dumbbellGobletSquat",
        "dumbbellBenchPress",
        "singleArmDumbbellRow",
        "dumbbellRomanianDeadlift",
      ],
      [
        "dumbbellRomanianDeadlift",
        "singleArmDumbbellRow",
        "standingDumbbellShoulderPress",
        "dumbbellGobletSquat",
        "dumbbellBenchPress",
      ],
    ],
  },
  {
    id: "express",
    title: ["Короткие тренировки", "Short sessions"],
    focus: "balanced",
    days: [
      ["dumbbellGobletSquat", "dumbbellBenchPress", "singleArmDumbbellRow"],
      [
        "dumbbellRomanianDeadlift",
        "standingDumbbellShoulderPress",
        "singleArmDumbbellRow",
      ],
      ["dumbbellBenchPress", "dumbbellGobletSquat", "dumbbellRomanianDeadlift"],
    ],
  },
  {
    id: "split",
    title: ["Верх и низ · гантели", "Dumbbell upper/lower"],
    focus: "balanced",
    days: [
      ["dumbbellBenchPress", "singleArmDumbbellRow", "dumbbellBicepsCurl"],
      [
        "dumbbellGobletSquat",
        "dumbbellRomanianDeadlift",
        "dumbbellReverseLunge",
      ],
      [
        "singleArmDumbbellRow",
        "dumbbellBenchPress",
        "standingDumbbellShoulderPress",
      ],
      [
        "dumbbellRomanianDeadlift",
        "dumbbellGobletSquat",
        "dumbbellReverseLunge",
      ],
    ],
  },
  {
    id: "barbell",
    title: ["База со штангой", "Barbell basics"],
    focus: "balanced",
    days: [
      ["barbellSquat", "barbellBenchPress", "bentOverBarbellRow"],
      [
        "romanianBarbellDeadlift",
        "barbellBenchPress",
        "standingBarbellBicepsCurl",
      ],
      ["barbellSquat", "bentOverBarbellRow", "barbellBenchPress"],
    ],
  },
  {
    id: "stations",
    title: ["Тренажёры и блоки", "Machines and cables"],
    focus: "balanced",
    days: [
      [
        "inclineSledLegPress",
        "seatedCableRow",
        "seatedMachineChestFly",
        "seatedMachineLegCurl",
      ],
      [
        "latPulldown",
        "inclineSledLegPress",
        "seatedMachineLegCurl",
        "seatedMachineChestFly",
      ],
    ],
  },
] as const satisfies readonly Blueprint[];

// A second fixed menu, selected explicitly. These lists do not grant planning
// approval or add any exercises to the suggested replacement pool.
export type StarterEdition = "original" | "alternate" | "auto";
type Alternate = Pick<Blueprint, "days"> & { note: Blueprint["title"] };
const alternatives: Record<(typeof starters)[number]["id"], Alternate> = {
  foundation: {
    note: [
      "Жим и тяга с опорой в тренажёрах. Скамья не нужна.",
      "Supported machine presses and rows. No bench needed.",
    ],
    days: [
      [
        "dumbbellGobletSquat",
        "seatedMachineChestPress",
        "seatedMachineRow",
        "dumbbellRomanianDeadlift",
        "forearmPlank",
      ],
      [
        "dumbbellRomanianDeadlift",
        "neutralGripLatPulldown",
        "seatedMachineShoulderPress",
        "dumbbellGobletSquat",
        "seatedMachineChestPress",
      ],
    ],
  },
  full: {
    note: [
      "Тяга с упором грудью, жим с пола и два варианта работы на пресс.",
      "Chest-supported rows, floor presses and two core movements.",
    ],
    days: [
      [
        "dumbbellGobletSquat",
        "dumbbellFloorPress",
        "seatedMachineRow",
        "forearmPlank",
      ],
      [
        "dumbbellRomanianDeadlift",
        "supinatedLatPulldown",
        "standingDumbbellShoulderPress",
        "reverseCrunch",
      ],
      [
        "dumbbellFloorPress",
        "seatedMachineRow",
        "dumbbellGobletSquat",
        "dumbbellRomanianDeadlift",
      ],
    ],
  },
  glutes: {
    note: [
      "Отведение бёдер сидя и выпады вперёд. Сохраняются хип-траст и румынская тяга.",
      "Seated hip abduction and forward lunges alongside hip thrusts and Romanian deadlifts.",
    ],
    days: [
      [
        "barbellHipThrust",
        "dumbbellGobletSquat",
        "seatedMachineLegCurl",
        "dumbbellBenchPress",
        "seatedCableRow",
      ],
      [
        "standingDumbbellShoulderPress",
        "neutralGripLatPulldown",
        "dumbbellBenchPress",
        "seatedCableRow",
        "forearmSidePlank",
      ],
      [
        "dumbbellRomanianDeadlift",
        "dumbbellForwardLunge",
        "seatedMachineHipAbduction",
        "forearmPlank",
      ],
    ],
  },
  bench: {
    note: [
      "Два дня жима штанги лёжа. Для спины и плеч — тренажёры и блок.",
      "Two barbell bench days with machine and cable work for the back and shoulders.",
    ],
    days: [
      [
        "barbellBenchPress",
        "seatedMachineRow",
        "seatedMachineShoulderPress",
        "neutralGripLatPulldown",
      ],
      ["barbellSquat", "romanianBarbellDeadlift", "forearmPlank"],
      [
        "barbellBenchPress",
        "neutralGripLatPulldown",
        "seatedMachineShoulderPress",
        "seatedMachineRow",
      ],
      ["barbellSquat", "romanianBarbellDeadlift", "forearmSidePlank"],
    ],
  },
  pair: {
    note: [
      "Только гантели и пол. Жим с пола и тяга в наклоне без опоры.",
      "Just dumbbells and floor space. Floor presses and unsupported rows.",
    ],
    days: [
      [
        "dumbbellGobletSquat",
        "dumbbellFloorPress",
        "bentOverDumbbellRow",
        "dumbbellRomanianDeadlift",
      ],
      [
        "dumbbellRomanianDeadlift",
        "standingDumbbellShoulderPress",
        "dumbbellGobletSquat",
        "dumbbellFloorPress",
        "bentOverDumbbellRow",
      ],
    ],
  },
  express: {
    note: [
      "По три упражнения без скамьи. Обе руки работают одновременно.",
      "Three exercises per day, both arms together. No bench needed.",
    ],
    days: [
      ["dumbbellGobletSquat", "dumbbellFloorPress", "bentOverDumbbellRow"],
      [
        "dumbbellRomanianDeadlift",
        "standingDumbbellShoulderPress",
        "bentOverDumbbellRow",
      ],
      ["dumbbellFloorPress", "dumbbellGobletSquat", "dumbbellRomanianDeadlift"],
    ],
  },
  split: {
    note: [
      "Жим с пола, подъёмы на носки и выпады вперёд. Для тяги нужна скамья.",
      "Floor presses, calf raises and forward lunges. Rows require a bench.",
    ],
    days: [
      [
        "dumbbellBenchPress",
        "singleArmDumbbellRow",
        "standingDumbbellHammerCurl",
      ],
      [
        "dumbbellGobletSquat",
        "dumbbellRomanianDeadlift",
        "standingDumbbellCalfRaise",
      ],
      [
        "singleArmDumbbellRow",
        "dumbbellFloorPress",
        "standingDumbbellShoulderPress",
      ],
      [
        "dumbbellRomanianDeadlift",
        "dumbbellGobletSquat",
        "dumbbellForwardLunge",
      ],
    ],
  },
  barbell: {
    note: [
      "Два дня жима лёжа и один день армейского жима. Румынская тяга дважды в неделю.",
      "Two bench days and one strict overhead press day. Romanian deadlifts twice a week.",
    ],
    days: [
      ["barbellSquat", "barbellBenchPress", "bentOverBarbellRow"],
      [
        "romanianBarbellDeadlift",
        "standingBarbellOverheadPress",
        "bentOverBarbellRow",
      ],
      [
        "barbellSquat",
        "barbellBenchPress",
        "romanianBarbellDeadlift",
        "standingBarbellBicepsCurl",
      ],
    ],
  },
  stations: {
    note: [
      "Жим от груди и жим вверх в тренажёрах. Блоки и свободные веса не нужны.",
      "Machine chest and shoulder presses. No cables or free weights needed.",
    ],
    days: [
      [
        "inclineSledLegPress",
        "seatedMachineChestPress",
        "seatedMachineRow",
        "seatedMachineLegCurl",
      ],
      [
        "seatedMachineRow",
        "inclineSledLegPress",
        "seatedMachineShoulderPress",
        "seatedMachineLegCurl",
      ],
    ],
  },
};
export function starterMenu(
  edition: StarterEdition,
): (Blueprint & { note?: Blueprint["title"] })[] {
  if (edition === "auto")
    return [...starterMenu("original"), ...starterMenu("alternate")];
  return starters.map((plan) => ({
    ...plan,
    days: edition === "original" ? plan.days : alternatives[plan.id].days,
    note: edition === "alternate" ? alternatives[plan.id].note : undefined,
  }));
}
