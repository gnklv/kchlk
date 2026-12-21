import { expect, it } from "vitest";
import { exerciseIds, manifests, type ExerciseId } from "./index";
import type { Gear, Manifest } from "./manifest";

// Paper scenarios in docs/program-audit.md. This is a structural check only.
// The public catalog and specialist review policy stay independent.
type Inventory = {
  gear: Gear[];
  supports: Manifest["supports"];
};
const slots: Record<string, string[]> = {
  knee: ["squat", "lunge", "legPress"],
  hinge: ["hinge"],
  horizontalPress: ["horizontalPress"],
  horizontalPull: ["horizontalPull"],
  verticalPress: ["verticalPress"],
  verticalPull: ["verticalPull"],
  trunk: ["antiExtension", "antiLateralFlexion", "trunkFlexion"],
};

function fits(id: ExerciseId, inventory: Inventory) {
  const { gear, supports } = manifests[id];
  return (
    inventory.gear.includes(gear) &&
    supports.every((item) => inventory.supports.includes(item))
  );
}
function gaps(ids: ExerciseId[]) {
  return Object.keys(slots).filter(
    (slot) => !ids.some((id) => slots[slot]!.includes(manifests[id].family)),
  );
}

const compact: Inventory = {
  gear: ["dumbbell", "bodyweight", "cable"],
  supports: ["flatBench", "pulldownStation"],
};
const strength: Inventory = {
  gear: ["bar", "dumbbell", "cable", "bodyweight"],
  supports: ["flatBench", "rack", "pulldownStation", "lowRowStation"],
};
const glutes: Inventory = {
  ...strength,
  gear: [...strength.gear, "machine"],
  supports: [
    ...strength.supports,
    "barPad",
    "seatedCurlStation",
    "lowPulley",
    "ankleCuff",
  ],
};

const weeks: {
  name: string;
  inventory: Inventory;
  sessions: ExerciseId[][];
}[] = [
  {
    name: "Two-day introduction",
    inventory: compact,
    sessions: [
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
    name: "Three-day glute emphasis",
    inventory: glutes,
    sessions: [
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
    name: "Four-day strength split",
    inventory: strength,
    sessions: [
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
];

it.each(weeks)(
  "$name covers the weekly slots with the stated setup",
  ({ inventory, sessions }) => {
    const ids = sessions.flat();
    for (const id of ids) expect(fits(id, inventory), id).toBe(true);
    expect(gaps(ids)).toEqual([]);
  },
);

it("reports the gaps left by removing the bench and pulldown station", () => {
  const available = exerciseIds.filter((id) =>
    fits(id, { gear: compact.gear, supports: [] }),
  );
  expect(available).toEqual(
    expect.arrayContaining(["pushUp", "bentOverDumbbellRow"]),
  );
  expect(gaps(available)).toEqual(["verticalPull"]);
});
it("does not substitute a fly for a press or a row", () => {
  expect(gaps(["seatedMachineChestFly", "seatedMachineReverseFly"])).toEqual(
    expect.arrayContaining(["horizontalPress", "horizontalPull"]),
  );
});
it("keeps measurement semantics distinct within the vertical pull family", () => {
  const pulls: ExerciseId[] = [
    "latPulldown",
    "pronatedPullUp",
    "assistedNeutralPullUp",
  ];
  expect(pulls.map((id) => manifests[id].load)).toEqual([
    "stack",
    "bodyweight",
    "assistance",
  ]);
});
it("keeps educational muscle roles disjoint across the library", () => {
  for (const id of exerciseIds) {
    const roles = Object.values(manifests[id].roles).flat();
    expect(new Set(roles).size, id).toBe(roles.length);
  }
});
