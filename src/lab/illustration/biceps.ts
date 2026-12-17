import type { Camera } from "../../exercises/presentation/projection";
import type { Solid } from "./surface";
import { projectMuscle } from "./muscleSurface";

export function projectBiceps(arm: Solid, camera: Camera) {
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
      axis: 0.14 + 0.16 * bulge - 0.17 * t,
    }),
    { kind: "biceps" },
  );
}
