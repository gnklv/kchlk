import type { Camera } from "../presentation/projection";
import { projectMuscle, type MuscleLayer } from "./muscleSurface";
import type { Solid } from "./surface";

// Follow the lateral iliac crest toward the right greater trochanter.
// The minimus sits deeper and slightly anterior to the medius.
export function projectHipAbductors(
  parts: Solid[],
  camera: Camera,
  progress: number,
  deep: boolean,
): MuscleLayer[] {
  const pelvis = parts.find((part) => part.group === "waist");
  if (!pelvis) return [];
  const rings = pelvis.rings.slice(-5).reverse();
  return [
    {
      key: deep ? "gluteus-minimus1" : "gluteus-medius1",
      groups: ["waist", "shorts1"],
      opacity: 0.96,
      torque: 0.39 + 0.44 * progress,
      muscle: projectMuscle(
        rings,
        0,
        camera,
        progress,
        (t, bulge) => ({
          axis: (deep ? 1.44 : 1.91) - 0.18 * t + 0.09 * progress * t,
          halfWidth:
            (deep ? 0.48 : 0.73) * (0.88 * (1 - t) + 0.1 + 0.39 * bulge),
        }),
        { kind: "glute", sign: 1 },
      ),
    },
  ];
}
