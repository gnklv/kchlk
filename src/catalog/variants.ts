import type { ExerciseId } from "../exercises/library";

type Label = readonly [string, string];
type Axis = { name: Label; options: readonly Label[] };
type Group = {
  ids: readonly ExerciseId[];
  // Rows use the first axis as the fastest-changing dimension.
  axes?: readonly Axis[];
};

const equipment: Label = ["Снаряд", "Implement"];
const position: Label = ["Положение", "Position"];
const freeWeights: Axis = {
  name: equipment,
  options: [
    ["Штанга", "Barbell"],
    ["Гантели", "Dumbbells"],
  ],
};
// Curated comparisons, independent of animation solvers and programming roles.
// Omit axes for irregular choices. Each row still represents one exact ID.
export const variantGroups: readonly Group[] = [
  {
    ids: [
      "barbellBenchPress",
      "dumbbellBenchPress",
      "smithBenchPress",
      "inclineBarbellBenchPress",
      "inclineDumbbellBenchPress",
      "inclineSmithBenchPress",
    ],
    axes: [
      { name: equipment, options: [...freeWeights.options, ["Смит", "Smith"]] },
      {
        name: ["Скамья", "Bench"],
        options: [
          ["Без наклона", "Flat"],
          ["С наклоном", "Incline"],
        ],
      },
    ],
  },
  {
    ids: [
      "romanianBarbellDeadlift",
      "dumbbellRomanianDeadlift",
      "singleLegDumbbellRomanianDeadlift",
    ],
  },
  {
    ids: [
      "standingDumbbellShoulderPress",
      "seatedDumbbellShoulderPress",
      "standingBarbellOverheadPress",
      "seatedMachineShoulderPress",
      "plateLoadedShoulderPress",
    ],
  },
  {
    ids: [
      "standingMachineCalfRaise",
      "seatedPlateLoadedCalfRaise",
      "standingDumbbellCalfRaise",
      "sledCalfPress",
    ],
  },
  {
    ids: ["lyingMachineLegCurl", "seatedMachineLegCurl"],
    axes: [
      {
        name: position,
        options: [
          ["Лёжа", "Lying"],
          ["Сидя", "Seated"],
        ],
      },
    ],
  },
  {
    ids: ["forearmPlank", "forearmSidePlank"],
    axes: [
      {
        name: position,
        options: [
          ["Прямая", "Front"],
          ["Боковая", "Side"],
        ],
      },
    ],
  },
  {
    ids: ["flatDumbbellFly", "seatedMachineChestFly", "standingCableChestFly"],
  },
  {
    ids: ["singleArmCableLateralRaise", "dumbbellLateralRaise"],
    axes: [
      {
        name: equipment,
        options: [
          ["Блок · 1 рука", "Cable · 1 arm"],
          ["Гантели", "Dumbbells"],
        ],
      },
    ],
  },
  {
    ids: [
      "pronatedPullUp",
      "chinUp",
      "neutralGripPullUp",
      "assistedNeutralPullUp",
      "weightedPronatedPullUp",
    ],
  },
  {
    ids: ["parallelBarDip", "weightedParallelBarDip", "assistedParallelBarDip"],
    axes: [
      {
        name: ["Нагрузка", "Load"],
        options: [
          ["Свой вес", "Bodyweight"],
          ["+ Вес", "Weighted"],
          ["Помощь", "Assisted"],
        ],
      },
    ],
  },
  {
    ids: ["latPulldown", "neutralGripLatPulldown", "supinatedLatPulldown"],
    axes: [
      {
        name: ["Хват", "Grip"],
        options: [
          ["Широкий", "Wide"],
          ["Узкий", "Close"],
          ["Обратный", "Underhand"],
        ],
      },
    ],
  },
  {
    ids: [
      "seatedCableRow",
      "wideGripCableRow",
      "seatedMachineRow",
      "chestSupportedTBarRow",
      "chestSupportedDumbbellRow",
      "singleArmDumbbellRow",
      "bentOverBarbellRow",
      "bentOverDumbbellRow",
    ],
  },
  {
    ids: [
      "dumbbellBicepsCurl",
      "inclineDumbbellBicepsCurl",
      "standingBarbellBicepsCurl",
      "standingDumbbellHammerCurl",
      "standingEzBarBicepsCurl",
      "seatedEzBarPreacherCurl",
      "seatedConcentrationCurl",
      "reverseEzBarCurl",
      "standingCableBicepsCurl",
    ],
  },
  {
    ids: [
      "straightBarCablePushdown",
      "ropeCablePushdown",
      "singleArmCablePushdown",
      "standingOverheadRopeExtension",
      "lyingEzBarTricepsExtension",
    ],
  },
  {
    ids: [
      "barbellSquat",
      "barbellFrontSquat",
      "smithSquat",
      "dumbbellGobletSquat",
      "plateLoadedHackSquat",
    ],
  },
  {
    ids: ["conventionalBarbellDeadlift", "sumoBarbellDeadlift"],
    axes: [
      {
        name: ["Стойка", "Stance"],
        options: [
          ["Классика", "Conventional"],
          ["Сумо", "Sumo"],
        ],
      },
    ],
  },
  {
    ids: ["inclineSledLegPress", "singleLegSledPress"],
    axes: [
      {
        name: ["Опора", "Legs"],
        options: [
          ["Две ноги", "Both legs"],
          ["Одна нога", "Single leg"],
        ],
      },
    ],
  },
  {
    ids: ["dumbbellForwardLunge", "dumbbellReverseLunge"],
    axes: [
      {
        name: ["Шаг", "Step"],
        options: [
          ["Вперёд", "Forward"],
          ["Назад", "Reverse"],
        ],
      },
    ],
  },
  {
    ids: ["seatedMachineReverseFly", "bentOverDumbbellReverseFly"],
    axes: [
      {
        name: equipment,
        options: [
          ["Тренажёр", "Machine"],
          ["Гантели", "Dumbbells"],
        ],
      },
    ],
  },
  {
    ids: ["seatedMachineHipAbduction", "standingCableHipAbduction"],
    axes: [
      {
        name: equipment,
        options: [
          ["Тренажёр", "Machine"],
          ["Блок", "Cable"],
        ],
      },
    ],
  },
  {
    ids: ["seatedDumbbellWristCurl", "seatedReverseDumbbellWristCurl"],
    axes: [
      {
        name: ["Положение ладоней", "Palm orientation"],
        options: [
          ["Ладони вверх", "Palms up"],
          ["Ладони вниз", "Palms down"],
        ],
      },
    ],
  },
  { ids: ["floorCrunch", "reverseCrunch", "kneelingCableCrunch"] },
  {
    ids: [
      "closeGripBarbellBenchPress",
      "dumbbellFloorPress",
      "seatedMachineChestPress",
      "plateLoadedInclineChestPress",
      "halfKneelingSingleArmCablePress",
    ],
  },
];

export function variantsFor(id: ExerciseId) {
  const group = variantGroups.find((g) => g.ids.includes(id));
  if (!group) return;
  const index = group.ids.indexOf(id);
  let stride = 1;
  const controls = group.axes?.map((axis) => {
    const selected = Math.floor(index / stride) % axis.options.length;
    const options = axis.options.map((label, i) => ({
      label,
      id: group.ids[index + (i - selected) * stride]!,
    }));
    stride *= axis.options.length;
    return { name: axis.name, selected, options };
  });
  return { ids: group.ids, controls };
}

export function transferCycle(cycle: number, from: number, to: number) {
  if (!from || !to) return 0;
  return cycle <= from
    ? (cycle / from) * to
    : to + ((cycle - from) / (1 - from)) * (1 - to);
}
export type Playback = {
  angle: number;
  cycle: number;
  turnaround: number;
  playing: boolean;
  tab: number;
  speed: number;
  muscle: boolean;
  trail: boolean;
  closeUp: boolean;
};
