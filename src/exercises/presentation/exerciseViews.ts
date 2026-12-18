import { t } from "../../preferences";
import type { ExerciseId } from "../domain/movements";
import { benchElevation } from "./benchCamera";
import { lateralRaiseElevation } from "./framing";

type Preset = { label: string; azimuthDeg: number };
type LabSetup = {
  angles: readonly [number, number, number, number];
  elevation: number;
  range: readonly [number, number];
  quick: readonly number[];
  closeUp: boolean;
};
type ExerciseViews = {
  path: string;
  preliminary: boolean;
  labParam: string;
  labHref: string;
  presets: readonly [Preset, ...Preset[]];
  elevation: (azimuth: number) => number;
  lab: LabSetup;
};

function preset(azimuthDeg: number, ru: string, en: string): Preset {
  return {
    azimuthDeg,
    get label() {
      return t(ru, en);
    },
  };
}

function presets(
  angle: number,
  back = preset(180, "Сзади", "Rear"),
  front = preset(0, "Спереди", "Front"),
): ExerciseViews["presets"] {
  return [
    preset(angle, "Под углом", "Angled"),
    preset(90, "Сбоку", "Side"),
    front,
    back,
  ];
}

const standardViews = presets(70);
const standardLab: LabSetup = {
  angles: [0, 45, 70, 90],
  elevation: 0,
  range: [0, 25],
  quick: [0, 20, 45, 70, 90, 135, 180],
  closeUp: true,
};
const rearElevation = (angle: number) =>
  9 * Math.abs(Math.cos((angle * Math.PI) / 180));

// When a lab link has multiple exercise flags, the first match wins.
export const exerciseViews: Record<ExerciseId, ExerciseViews> = {
  barbellBenchPress: {
    preliminary: true,
    path: "/bench",
    labParam: "bench",
    labHref: "/lab",
    presets: presets(
      135,
      preset(180, "От головы", "Head end"),
      preset(0, "Сверху", "Overhead"),
    ),
    elevation: benchElevation,
    lab: {
      ...standardLab,
      angles: [0, 45, 135, 90],
      elevation: 12,
      range: [-50, 90],
      quick: [],
    },
  },
  conventionalBarbellDeadlift: {
    preliminary: true,
    path: "/deadlift",
    labParam: "deadlift",
    labHref: "/lab?deadlift",
    presets: presets(140, preset(180, "Со спины", "Rear")),
    elevation: rearElevation,
    lab: {
      ...standardLab,
      angles: [0, 90, 140, 180],
      elevation: 5,
      quick: [0, 35, 55, 90, 115, 140, 180],
      closeUp: false,
    },
  },
  latPulldown: {
    preliminary: true,
    path: "/pulldown",
    labParam: "pulldown",
    labHref: "/lab?pulldown",
    presets: presets(165, preset(180, "Со спины", "Rear")),
    elevation: rearElevation,
    lab: {
      ...standardLab,
      angles: [0, 90, 165, 180],
      elevation: 7,
      quick: [0, 45, 90, 120, 145, 165, 180],
      closeUp: false,
    },
  },
  dumbbellLateralRaise: {
    preliminary: true,
    path: "/lateral-raise",
    labParam: "lateral-raise",
    labHref: "/lab?lateral-raise",
    presets: presets(20),
    elevation: lateralRaiseElevation,
    lab: {
      ...standardLab,
      angles: [0, 90, 20, 180],
      elevation: 11,
      closeUp: false,
    },
  },
  barbellSquat: {
    path: "/squat",
    preliminary: false,
    labParam: "squat",
    labHref: "/lab",
    presets: standardViews,
    elevation: (angle) => 12 * Math.max(0, 1 - angle / 45),
    lab: standardLab,
  },
  dumbbellBicepsCurl: {
    path: "/biceps",
    preliminary: false,
    labParam: "biceps",
    labHref: "/lab",
    presets: standardViews,
    elevation: () => 0,
    lab: standardLab,
  },
};

export const benchLabViews = [0, 135, 90].map((angle) =>
  cameraAt("barbellBenchPress", angle),
);
export const tricepsView = { azimuthDeg: 105, elevationDeg: -50 };
const ids = Object.keys(exerciseViews) as ExerciseId[];
export function exerciseFromPath(path: string) {
  return ids.find((id) => exerciseViews[id].path === path);
}

export function exerciseFromLab(params: URLSearchParams) {
  return (
    ids.find((id) => params.has(exerciseViews[id].labParam)) ??
    (params.has("dynamics") ? "dumbbellBicepsCurl" : undefined)
  );
}

export function cameraAt(id: ExerciseId, azimuthDeg: number) {
  const { presets, elevation } = exerciseViews[id];
  return {
    azimuthDeg,
    elevationDeg: elevation(azimuthDeg),
    get label() {
      return (
        presets.find((p) => p.azimuthDeg === azimuthDeg)?.label ??
        azimuthDeg + "°"
      );
    },
  };
}
