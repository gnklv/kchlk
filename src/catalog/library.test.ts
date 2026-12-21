import { expect, it } from "vitest";
import { catalog, catalogIds, emptyFilters, search } from "./catalog";
import { exercises } from "../exercises/presentation/exercises";
import {
  exerciseFromLab,
  exerciseViews,
} from "../exercises/presentation/exerciseViews";
import { readRoute } from "../navigation";
import { validJournal } from "../training/log";

// Frozen release fixtures. Do not derive these IDs or routes from today's registry.
// When a variant retires, assert its historical resolver and legacy route here.
const shipped = [
  ["standingOverheadRopeExtension", "overhead-rope-extension", "cable"],
  ["lyingEzBarTricepsExtension", "french-press", "bar"],
  ["forearmSidePlank", "side-plank", "bodyweight"],
  ["standingCableHipAbduction", "cable-hip-abduction", "cable"],
  ["dumbbellRomanianDeadlift", "dumbbell-rdl", "dumbbell"],
  ["seatedPlateLoadedCalfRaise", "seated-calf-raise", "machine"],
  ["seatedMachineReverseFly", "reverse-fly", "machine"],
  ["singleArmCableLateralRaise", "cable-lateral-raise", "cable"],
  ["inclineDumbbellBicepsCurl", "incline-curl", "dumbbell"],
  ["flatDumbbellFly", "dumbbell-fly", "dumbbell"],
  ["seatedMachineChestFly", "machine-fly", "machine"],
  ["assistedNeutralPullUp", "assisted-pull-up", "machine"],
  ["straightArmCablePulldown", "straight-arm-pulldown", "cable"],
  ["plateLoadedHackSquat", "hack-squat", "machine"],
  ["barbellGluteBridge", "glute-bridge", "bar"],
  ["standingBarbellBicepsCurl", "barbell-curl", "bar"],
  ["standingDumbbellShoulderPress", "standing-shoulder-press", "dumbbell"],
  ["forearmPlank", "plank", "bodyweight"],
  ["dumbbellBulgarianSplitSquat", "bulgarian-split-squat", "dumbbell"],
  ["seatedMachineLegCurl", "seated-leg-curl", "machine"],
  ["standingDumbbellHammerCurl", "hammer-curl", "dumbbell"],
  ["pronatedPullUp", "pull-up", "pullUpBar"],
  ["dumbbellGobletSquat", "goblet-squat", "dumbbell"],
  ["dumbbellReverseLunge", "reverse-lunge", "dumbbell"],
  ["chestSupportedDumbbellRow", "chest-supported-row", "dumbbell"],
  ["singleArmDumbbellRow", "single-arm-row", "dumbbell"],
  ["bentOverBarbellRow", "barbell-row", "bar"],
  ["dumbbellBenchPress", "dumbbell-bench", "dumbbell"],
  ["inclineBarbellBenchPress", "incline-bench", "bar"],
  ["inclineDumbbellBenchPress", "incline-dumbbell-bench", "dumbbell"],
  ["floorCrunch", "crunch", "bodyweight"],
  ["inclineSledLegPress", "leg-press", "machine"],
  ["lyingMachineLegCurl", "leg-curl", "machine"],
  ["standingMachineCalfRaise", "calf-raise", "machine"],
  ["barbellBenchPress", "bench", "bar"],
  ["barbellSquat", "squat", "bar"],
  ["seatedMachineLegExtension", "leg-extension", "machine"],
  ["straightBarCablePushdown", "triceps-pushdown", "cable"],
  ["seatedDumbbellShoulderPress", "shoulder-press", "dumbbell"],
  ["barbellHipThrust", "hip-thrust", "bar"],
  ["seatedCableRow", "cable-row", "cable"],
  ["latPulldown", "pulldown", "cable"],
  ["dumbbellLateralRaise", "lateral-raise", "dumbbell"],
  ["conventionalBarbellDeadlift", "deadlift", "bar"],
  ["dumbbellBicepsCurl", "biceps", "dumbbell"],
  ["romanianBarbellDeadlift", "romanian-deadlift", "bar"],
] as const;

it.each(shipped)(
  "keeps the published identity and load category for %s",
  (id, slug, gear) => {
    expect(readRoute(new URL("/" + slug, "https://example.org")).exercise).toBe(
      id,
    );
    expect(exerciseFromLab(new URLSearchParams(slug))).toBe(id);
    expect(catalog[id].gear).toBe(gear);
    expect(
      validJournal({
        layout: "tiles",
        favorites: [id],
        draft: [
          {
            entryId: "active",
            id,
            sets: [
              id === "forearmPlank"
                ? { seconds: "30", done: true }
                : id === "forearmSidePlank"
                  ? { seconds: "30", side: "right", done: true }
                  : {
                      weight:
                        gear === "bodyweight" || gear === "pullUpBar"
                          ? ""
                          : "12,5",
                      reps: "8",
                      done: true,
                      ...(id === "singleArmCableLateralRaise" ||
                      id === "standingCableHipAbduction" ||
                      id === "singleArmDumbbellRow" ||
                      id === "dumbbellReverseLunge" ||
                      id === "dumbbellBulgarianSplitSquat"
                        ? { side: "right" }
                        : {}),
                    },
            ].map((set) => ({ ...set, setId: "active-set" })),
          },
        ],
        sessions: [
          {
            finishedAt: 100,
            entries: [
              {
                entryId: "completed",
                id,
                sets: [
                  id === "forearmPlank"
                    ? { seconds: 30 }
                    : id === "forearmSidePlank"
                      ? { seconds: 30, side: "right" }
                      : id === "assistedNeutralPullUp"
                        ? { assistanceKg: 12.5, reps: 8 }
                        : {
                            weight:
                              gear === "bodyweight" || gear === "pullUpBar"
                                ? 0
                                : 12.5,
                            reps: 8,
                          },
                ].map((set) => ({ ...set, setId: "completed-set" })),
              },
            ],
          },
        ],
      }),
    ).toBe(true);
  },
);

it.each(catalogIds)(
  "finds %s by both published names and resolves the lab selector",
  (id) => {
    const labels = exercises[id];
    for (const pair of [labels.name, labels.muscles, ...labels.phases]) {
      for (const label of pair) expect(label.trim()).not.toBe("");
    }
    for (const query of labels.name)
      expect(search({ ...emptyFilters(), query }, [])).toContain(id);
    const { labParam, path } = exerciseViews[id];
    expect([
      "/lab",
      "/design-system",
      "/history",
      "/workout",
      "/exercises",
      "/",
    ]).not.toContain(path);
    expect(exerciseFromLab(new URLSearchParams(labParam))).toBe(id);
  },
);
