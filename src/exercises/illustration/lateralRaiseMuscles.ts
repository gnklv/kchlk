import {
  createProjection,
  type Camera,
  type Point3,
} from "../presentation/projection";
import { projectMuscle, type MuscleLayer } from "./muscleSurface";
import type { Solid } from "./surface";

type Arm = { shoulder: Point3; elbow: Point3 };
type Pose = { left: Arm; right: Arm; progress: number };

// The acromial head rotates from the outer arm onto its upper surface.
// Resolve that direction in the humeral ring basis, which itself rotates.
function outward({ shoulder, elbow }: Pose["right"], sign: -1 | 1): Point3 {
  const x = elbow[0] - shoulder[0],
    y = elbow[1] - shoulder[1],
    z = elbow[2] - shoulder[2];
  const span = Math.hypot(x, z);
  if (span < 1e-6) return [sign, 0, 0];
  const length = Math.hypot(span, y);
  return [
    (-y / length) * (x / span),
    span / length,
    (-y / length) * (z / span),
  ];
}

export function projectLateralRaiseMuscles(
  parts: readonly Solid[],
  camera: Camera,
  pose: Pose,
  mode: "both" | "right" | "reverse" = "both",
): MuscleLayer[] {
  const layers: MuscleLayer[] = [];
  const project = createProjection(camera);
  for (const sign of [-1, 1] as const) {
    if (mode === "right" && sign === -1) continue;
    const group = "upper-arm" + sign;
    const arm = parts.find(
      (part) => part.group === group && part.rings.length > 5,
    );
    if (!arm) continue;
    const side = sign === 1 ? pose.right : pose.left;
    // In a reverse fly the rear deltoid turns from the side of the
    // forward-reaching arm toward the back as the arms open.
    const dx = side.elbow[0] - side.shoulder[0],
      dz = side.elbow[2] - side.shoulder[2];
    const span = Math.hypot(dx, dz);
    const normal: Point3 =
      mode === "reverse" && span > 0
        ? [(sign * dz) / span, 0, (-sign * dx) / span]
        : outward(side, sign);
    const [, width, depth] = arm.rings[2]!;
    const component = (v: Point3) =>
      (normal[0] * v[0] + normal[1] * v[1] + normal[2] * v[2]) /
      Math.hypot(...v);
    const axis = Math.atan2(component(width), component(depth));
    const opacity = Math.max(
      0,
      Math.min(1, (project(normal).depth + 0.68) * 1.45),
    );
    if (!opacity) continue;
    const swell = mode === "reverse" ? pose.progress : normal[1];
    // Broad origin at the acromion and a tapered insertion at mid-humerus.
    const muscle = projectMuscle(
      arm.rings,
      1,
      camera,
      swell,
      (t, bulge) => ({
        axis,
        halfWidth: 0.14 + 0.55 * (1 - t) + (0.68 + 0.21 * swell) * bulge,
      }),
      { kind: mode === "reverse" ? "longitudinal" : "middleDeltoid", sign },
    );
    layers.push({
      key: (mode === "reverse" ? "posterior-deltoid" : "middle-deltoid") + sign,
      groups: [group],
      muscle,
      opacity,
      torque: 0.18 + 0.74 * swell,
    });
  }
  return layers;
}
