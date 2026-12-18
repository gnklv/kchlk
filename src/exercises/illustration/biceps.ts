import type { Camera } from "../presentation/projection";
import type { Solid } from "./surface";
import {
  anteriorVisibility,
  type MuscleLayer,
  projectMuscle,
} from "./muscleSurface";

export function projectBiceps(arm: Solid, camera: Camera, sign = 1) {
  if (!arm.biceps) return;
  const { belly, swell } = arm.biceps;
  return projectMuscle(
    arm.rings,
    arm.rings.indexOf(belly[0]!),
    camera,
    swell,
    (t, bulge) => ({
      halfWidth:
        0.25 * (1 - t) + 0.08 + (0.89 + 0.15 * swell) * Math.pow(bulge, 0.85),
      axis: sign * (0.14 + 0.16 * bulge - 0.17 * t),
    }),
    { kind: "biceps" },
  );
}

export function projectCurlMuscles(
  solids: Solid[],
  camera: Camera,
  deep: boolean,
  progress: number,
  neutral: boolean,
  relativeTorque?: number,
) {
  const layers: MuscleLayer[] = [];
  const angle = neutral ? 8 + 116 * progress : 20 + 124 * progress;
  const torque =
    0.32 + 0.46 * (relativeTorque ?? Math.sin((angle * Math.PI) / 180));
  for (const sign of [-1, 1] as const) {
    const upper = "upper-arm" + sign,
      lower = "forearm" + sign;
    const arm = solids.find((s) => s.group === upper && s.biceps);
    const forearm = solids.find((s) => s.group === lower);
    if (!arm || !forearm) continue;
    const opacity = anteriorVisibility(camera.azimuthDeg);
    layers.push({
      key: upper,
      groups: [upper],
      opacity,
      torque,
      muscle: deep
        ? projectMuscle(
            arm.rings,
            4,
            camera,
            progress,
            (t, b) => ({
              axis: sign * (0.8 - 0.35 * t),
              halfWidth: 0.15 + 0.82 * b,
            }),
            { kind: "longitudinal", sign },
          )
        : projectBiceps(arm, camera, sign)!,
    });
    if (neutral)
      layers.push({
        key: lower,
        groups: [lower],
        opacity: 0.76,
        torque,
        muscle: projectMuscle(
          forearm.rings,
          1,
          camera,
          progress,
          (t, b) => ({
            axis: sign * (1.07 - 0.55 * t),
            halfWidth: 0.12 + 0.49 * b,
          }),
          { kind: "longitudinal", sign },
        ),
      });
  }
  return layers;
}
