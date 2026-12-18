import { flexion } from "../domain/body";
import type { CablePose } from "../families/seatedCablePull";
import {
  createProjection,
  type Camera,
  type Point3,
} from "../presentation/projection";
import { projectMuscle, type MuscleLayer } from "./muscleSurface";
import type { Ring, Solid } from "./surface";
import { torso } from "./torso";

// Slide the visible fold down the rib cage as the upper arm descends.
function fold(high: Ring, low: Ring, t: number): Ring {
  function blend(i: 0 | 1 | 2): Point3 {
    const a = high[i],
      b = low[i];
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
  }
  return [blend(0), blend(1), blend(2)];
}

export function projectCableMuscles(
  pose: CablePose,
  woman: boolean,
  camera: Camera,
  parts: readonly Solid[] = torso(
    pose.center,
    pose.pitch,
    woman,
    "default",
    pose.extension,
  ),
): MuscleLayer[] {
  return projectPullMuscles(pose, camera, parts);
}

type PullSide = { hip: Point3; shoulder: Point3; elbow: Point3 };
type Pull = { left: PullSide; right: PullSide; progress: number } & (
  { station: "low" | "high" } | { kind: "single" | "supported" | "barbell" }
);
export function projectPullMuscles(
  pose: Pull,
  camera: Camera,
  parts: readonly Solid[],
): MuscleLayer[] {
  const row = !("station" in pose) || pose.station === "low";
  const base = parts.find((part) => part.group === "torso")?.rings;
  if (!base) return [];
  const top = parts.find((part) => part.group === "top")?.rings;
  const layers: MuscleLayer[] = [];
  const project = createProjection(camera);
  const [, width, depth] = base[2]!;
  for (const sign of [-1, 1] as const) {
    if ("kind" in pose && pose.kind === "single" && sign === -1) continue;
    // Blend out the far side as the camera passes the flank.
    const facing =
      (0.66 * sign * project(width).depth) / Math.hypot(...width) -
      (0.75 * project(depth).depth) / Math.hypot(...depth);
    const opacity = 0.94 * Math.min(1, Math.max(0, (facing + 0.25) * 1.65));
    if (!opacity) continue;
    const { hip, shoulder, elbow } = sign === 1 ? pose.right : pose.left;
    // The row follows handle travel and the pulldown follows arm angle.
    const shortening = row
      ? 0.45 + 0.49 * pose.progress
      : flexion(hip, shoulder, elbow);
    const rings = top
      ? [
          base[0]!,
          base[2]!,
          top[0]!,
          top[3]!,
          fold(top[11]!, top[8]!, shortening),
        ]
      : [
          base[0]!,
          base[2]!,
          base[3]!,
          base[5]!,
          fold(base[12]!, base[9]!, shortening),
        ];
    const muscle = projectMuscle(
      rings,
      0,
      camera,
      shortening,
      (t, bulge) => ({
        axis: sign * (Math.PI - 0.43 - 0.96 * t ** 1.85),
        halfWidth: 0.14 + (0.43 + 0.09 * shortening) * bulge ** 0.8,
      }),
      { kind: "latissimus", sign: sign === 1 ? -1 : 1 },
    );
    layers.push({
      key: "latissimus-dorsi" + sign,
      groups: top ? ["torso", "top"] : ["torso"],
      muscle,
      opacity,
      torque: 0.31 + 0.52 * shortening,
    });
    if (row)
      layers.push(
        ...projectMiddleTrapezius(parts, camera, pose.progress, [sign]),
      );
  }
  return layers;
}
export function projectMiddleTrapezius(
  parts: readonly Solid[],
  camera: Camera,
  progress: number,
  sides: readonly (-1 | 1)[] = [-1, 1],
): MuscleLayer[] {
  const base = parts.find((part) => part.group === "torso")?.rings;
  if (!base) return [];
  const top = parts.find((part) => part.group === "top")?.rings;
  const depth = base[2]![2],
    project = createProjection(camera);
  const layers: MuscleLayer[] = [];
  for (const sign of sides) {
    const back = Math.max(0, -project(depth).depth / Math.hypot(...depth));
    if (back > 0) {
      const rings = top
        ? [top[4]!, top[6]!, top[8]!, top[10]!, top[11]!]
        : [base[6]!, base[8]!, base[10]!, base[11]!, base[12]!];
      const muscle = projectMuscle(
        rings,
        0,
        camera,
        progress,
        (t, bulge) => ({
          axis: sign * (Math.PI - 0.13 - (0.78 - 0.18 * progress) * t),
          halfWidth: 0.23 * bulge,
        }),
        { kind: "longitudinal", sign },
      );
      layers.push({
        key: "middle-trapezius" + sign,
        groups: top ? ["top"] : ["torso"],
        muscle,
        opacity: 0.85 * back,
        torque: 0.32 + 0.48 * progress,
      });
    }
  }
  return layers;
}
