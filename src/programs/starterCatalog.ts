import type { ExerciseId } from "../exercises/library";
import type { Priority } from "../profile/profile";

type Blueprint = {
  id: string;
  title: readonly [string, string];
  focus: Priority;
  days: readonly (readonly ExerciseId[])[];
};

// Fixed, user-selected routines. No substitutions, approval metadata or assigned loads.
export const starters: readonly Blueprint[] = [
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
];
