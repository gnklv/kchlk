import type { SquatDynamics } from "../domain/squatDynamics";
import type { Camera } from "../presentation/projection";
import {
  anteriorVisibility,
  projectMuscle,
  type MuscleLayer,
} from "./muscleSurface";
import type { Solid } from "./surface";

export function projectSquatMuscles(
  parts: readonly Solid[],
  camera: Camera,
  deep = false,
  dynamics?: SquatDynamics,
): MuscleLayer[] {
  return projectQuadriceps(parts, camera, deep, dynamics).concat(
    projectGlutes(parts, camera, dynamics),
  );
}
export function projectQuadriceps(
  parts: readonly Solid[],
  camera: Camera,
  deep = false,
  dynamics?: SquatDynamics,
  visibility = anteriorVisibility(camera.azimuthDeg),
): MuscleLayer[] {
  const result: MuscleLayer[] = [];
  for (const { quadriceps } of parts) {
    if (!quadriceps || !visibility) continue;
    const { belly, bend, sign } = quadriceps;
    // The same anterior and lateral fibres cross the hem. Keep their
    // position tied to the femur throughout the descent and ascent.
    const stretchRatio =
      dynamics && !deep
        ? dynamics.rectus.lengthRatio / dynamics.quadriceps.lengthRatio
        : 1;
    const muscle = projectMuscle(
      belly,
      0,
      camera,
      0.65 + 0.4 * bend,
      (t, bulge) => ({
        axis: sign * (0.23 + 0.12 * bulge - 0.16 * t),
        halfWidth: 0.17 + 1.1 * Math.pow(bulge, 0.56) - 0.08 * t,
      }),
      { kind: "quadriceps", sign, deep, stretchRatio },
    );
    const span = Math.hypot(
      muscle.start.x - muscle.end.x,
      muscle.start.y - muscle.end.y,
    );
    result.push({
      key: "quad" + sign,
      torque: dynamics?.quadriceps.relativeTorque,
      groups: ["thigh" + sign, "shorts" + sign],
      muscle,
      opacity: Math.min(1, span / 26) * visibility,
    });
  }

  return result;
}

export function projectGlutes(
  parts: readonly Solid[],
  camera: Camera,
  dynamics?: SquatDynamics,
): MuscleLayer[] {
  const result: MuscleLayer[] = [];
  const pelvis = parts.find((p) => p.group === "waist");
  if (!pelvis) return result;
  const rings = [...pelvis.rings].reverse();
  // The last section closes the shorts under the pelvis. Stop at the
  // preceding section so the fibres terminate on the outer thigh.
  const start = Math.min(2, rings.length - 6);
  for (const { quadriceps } of parts) {
    if (!quadriceps) continue;
    const { sign, hipFlexion: stretch } = quadriceps;
    const reveal =
      sign === 1
        ? (camera.azimuthDeg - 15) / 52
        : (camera.azimuthDeg - 90) / 70;
    if (reveal <= 0) continue;
    // Keep the proximal end on the pelvis as the distal fibres stretch
    // towards the outer thigh during hip flexion.
    const muscle = projectMuscle(
      rings,
      start,
      camera,
      0.6 + 0.4 * stretch,
      (t, bulge) => ({
        axis:
          sign *
          (2.89 -
            (1.23 +
              0.26 * stretch +
              (dynamics ? 0.85 * (dynamics.glutes.lengthRatio - 1.08) : 0)) *
              t ** 1.5),
        halfWidth: Math.min(
          0.14 + (0.7 + 0.1 * stretch) * Math.pow(bulge, 0.65),
          (0.24 + 1.23 * t ** 1.5) / 1.16,
        ),
      }),
      { kind: "glute", sign },
    );
    result.push({
      key: "glute" + sign,
      torque: dynamics?.glutes.relativeTorque,
      groups: ["waist", "shorts" + sign],
      muscle,
      opacity: Math.min(1, reveal),
    });
  }
  return result;
}
