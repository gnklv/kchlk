import { flexion } from "../domain/body";
import type { getLatPulldownPose } from "../domain/latPulldown";
import {
  createProjection,
  type Camera,
  type Point3,
} from "../presentation/projection";
import { projectMuscle } from "./muscleSurface";
import type { SquatLayer } from "./squatMuscles";
import type { Ring, Solid } from "./surface";
import { torso } from "./torso";

type Pose = ReturnType<typeof getLatPulldownPose>;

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

export function projectPulldownMuscles(
  pose: Pose,
  woman: boolean,
  camera: Camera,
  parts: readonly Solid[] = torso(
    pose.center,
    pose.pitch,
    woman,
    "default",
    pose.extension,
  ),
): SquatLayer[] {
  const base = parts.find((part) => part.group === "torso")?.rings;
  if (!base) return [];
  const top = parts.find((part) => part.group === "top")?.rings;
  const layers: SquatLayer[] = [];
  const project = createProjection(camera);
  const [, width, depth] = base[2]!;
  for (const sign of [-1, 1] as const) {
    // Blend out the far side as the camera passes the flank.
    const facing =
      (0.66 * sign * project(width).depth) / Math.hypot(...width) -
      (0.75 * project(depth).depth) / Math.hypot(...depth);
    const opacity = 0.94 * Math.min(1, Math.max(0, (facing + 0.25) * 1.65));
    if (!opacity) continue;
    const { hip, shoulder, elbow } = sign === 1 ? pose.right : pose.left;
    // The arm angle controls shortening and colour, not a force estimate.
    const shortening = flexion(hip, shoulder, elbow);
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
  }
  return layers;
}
