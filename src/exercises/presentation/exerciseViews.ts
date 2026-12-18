import { t } from "../../preferences";
import { labIds, projectLibrary, type ExerciseId } from "../library";
import {
  standardViews,
  type CameraProfile,
  type Manifest,
} from "../library/manifest";
import { benchElevation } from "./benchCamera";
import { lateralRaiseElevation } from "./framing";

const elevations: Record<CameraProfile, (angle: number) => number> = {
  lunge: (angle) => 5 + 10 * Math.abs(Math.cos((angle * Math.PI) / 180)),
  freeRow: (angle) => 8 + 18 * Math.abs(Math.cos((angle * Math.PI) / 180)),
  sled: (angle) => 8 + 13 * Math.cos((angle * Math.PI) / 180) ** 2,
  crunch: (angle) => 15 + 30 * Math.min(1, Math.abs(angle - 90) / 20),
  legCurl: (angle) =>
    12 + 23 * Math.abs(Math.cos((angle * Math.PI) / 180)) ** 0.65,
  legExtension: (angle) => 5 + 18 * Math.abs(Math.cos((angle * Math.PI) / 180)),
  level: () => 0,
  squat: (angle) => 12 * Math.max(0, 1 - angle / 45),
  bench: benchElevation,
  inclineBench: (angle) =>
    angle < 90 ? 90 * (1 - angle / 90) ** 3 : benchElevation(angle),
  thrust: (angle) => 24 * Math.cos((angle * Math.PI) / 180) ** 2,
  rear: (angle) => 9 * Math.abs(Math.cos((angle * Math.PI) / 180)),
  raise: lateralRaiseElevation,
};
function localize(presets: Manifest["views"]["presets"]) {
  const translate = ({ azimuthDeg, label }: (typeof presets)[number]) => ({
    azimuthDeg,
    get label() {
      return t(...label);
    },
  });
  const [first, ...others] = presets;
  return [translate(first), ...others.map(translate)] as const;
}
const standard = localize(standardViews);
export const exerciseViews = projectLibrary(({ slug, preview, views }) => ({
  path: "/" + slug,
  labParam: slug,
  labHref: "/lab?" + slug,
  preliminary: preview,
  presets: views.presets === standardViews ? standard : localize(views.presets),
  elevation: elevations[views.curve],
  lab: views.lab,
  tools: views.tools,
}));
export function benchLabViews(id: ExerciseId) {
  return [0, exerciseViews[id].presets[0].azimuthDeg, 90].map((angle) =>
    cameraAt(id, angle),
  );
}
export const tricepsView = { azimuthDeg: 105, elevationDeg: -50 };

export function exerciseFromPath(path: string) {
  return labIds.find((id) => exerciseViews[id].path === path);
}

export function exerciseFromLab(params: URLSearchParams) {
  return (
    labIds.find((id) => params.has(exerciseViews[id].labParam)) ??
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
