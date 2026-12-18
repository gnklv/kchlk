import type { Camera } from "../presentation/projection";
import type { Solid } from "./surface";
import { projectMuscle, type MuscleLayer } from "./muscleSurface";

// Follow the paired rectus muscles from the waistband to the rib cage.
// The chest sections rotate with the thoracic segment during the curl.
export function projectAbdominals(
  parts: Solid[],
  camera: Camera,
  progress: number,
): MuscleLayer[] {
  const abdomen = parts.find((part) => part.group === "torso")!;
  const top = parts.find((part) => part.group === "top");
  const rings = top
    ? [...abdomen.rings.slice(0, 4), top.rings[2]!]
    : abdomen.rings;
  return ([-1, 1] as const).map((sign) => ({
    key: "rectus-abdominis" + sign,
    groups: top ? ["torso", "top"] : ["torso"],
    muscle: projectMuscle(
      rings,
      0,
      camera,
      progress,
      (t, bulge) => ({
        axis: sign * (0.21 + 0.08 * t),
        halfWidth: (0.17 + 0.06 * t) * (0.75 + 0.25 * bulge),
      }),
      { kind: "longitudinal", sign },
    ),
    opacity: 0.96,
    torque: 0.36 + 0.46 * progress,
  }));
}
