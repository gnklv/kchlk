import type { HingePose } from "../families/barbellHinge";
import { flexion } from "../domain/body";
import { createProjection, type Camera } from "../presentation/projection";
import { projectMuscle, type MuscleLayer } from "./muscleSurface";
import { projectSquatMuscles } from "./squatMuscles";
import type { Ring, Solid } from "./surface";

type Pose = Pick<HingePose, "pitch" | "kneeDrive"> & {
  right: Pick<HingePose["right"], "shoulder" | "hip" | "knee" | "ankle">;
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));

// Independent teaching cues for the lift and its reverse. No EMG or force scale.
function highlights({ right: { shoulder, hip, knee, ankle }, pitch }: Pose) {
  const hipBend = clamp(flexion(shoulder, hip, knee) * 1.6);
  const kneeBend = clamp(flexion(hip, knee, ankle) * 2);
  const inclination = clamp(Math.sin(pitch));
  return {
    quadriceps: 0.26 + 0.64 * kneeBend,
    glutes: 0.33 + 0.55 * hipBend,
    hamstrings: 0.34 + 0.5 * inclination,
    back: 0.29 + 0.4 * inclination,
  };
}

export function projectDeadliftMuscles(
  parts: Solid[],
  camera: Camera,
  pose: Pose,
  deep = false,
): MuscleLayer[] {
  const cue = highlights(pose);
  const layers = projectSquatMuscles(parts, camera, deep).filter(
    (layer) => pose.kneeDrive || layer.groups.includes("waist"),
  );
  for (const layer of layers)
    layer.torque = layer.groups.includes("waist") ? cue.glutes : cue.quadriceps;
  return projectPosterior(parts, camera, deep, cue, layers);
}

export function projectPosterior(
  parts: Solid[],
  camera: Camera,
  deep: boolean,
  cue: { hamstrings?: number; back?: number; calf?: number },
  layers: MuscleLayer[] = [],
) {
  const project = createProjection(camera);

  // Each column follows five cross sections. The posterior normal turns with
  // the segment so visibility responds to trunk pitch as well as camera yaw.
  function column(
    name: string,
    sign: 1 | -1,
    groups: string[],
    rings: readonly Ring[],
    start: number,
    end: number,
    width: number,
    intensity: number,
    opacity: number,
  ) {
    const [, x, z] = rings[2]!;
    const mid = (start + end) / 2;
    const normal =
      (sign * Math.sin(mid) * project(x).depth) / Math.hypot(...x) -
      (Math.cos(mid) * project(z).depth) / Math.hypot(...z);
    const facing = clamp((normal + width * 0.4) * 2);
    if (!facing) return;
    const muscle = projectMuscle(
      rings,
      0,
      camera,
      intensity,
      (t, bulge) => ({
        axis: sign * (Math.PI - start - (end - start) * t),
        halfWidth: width * (0.2 + 0.8 * bulge ** 0.62),
      }),
      { kind: "longitudinal", sign },
    );
    const span = Math.hypot(
      muscle.end.x - muscle.start.x,
      muscle.end.y - muscle.start.y,
    );
    layers.push({
      key: name + sign,
      groups,
      muscle,
      torque: intensity,
      opacity: opacity * facing * clamp(span / 24),
    });
  }

  if (cue.calf !== undefined) {
    for (const sign of [-1, 1] as const) {
      const group = "shin" + sign;
      const rings = parts.find((p) => p.group === group)?.rings;
      if (!rings) continue;
      if (deep) {
        column(
          "soleus",
          sign,
          [group],
          rings.slice(2, 7),
          0.1,
          0,
          1.22,
          cue.calf,
          0.94,
        );
      } else {
        column(
          "gastrocnemius-lateral",
          sign,
          [group],
          rings.slice(1, 6),
          0.84,
          0.23,
          0.58,
          cue.calf,
          0.94,
        );
        column(
          "gastrocnemius-medial",
          sign,
          [group],
          rings.slice(1, 6),
          -0.76,
          -0.36,
          0.65,
          cue.calf,
          0.95,
        );
      }
    }
  }
  if (cue.hamstrings !== undefined)
    for (const { quadriceps } of parts) {
      if (!quadriceps) continue;
      const { sign, belly } = quadriceps;
      const groups = ["shorts" + sign, "thigh" + sign];
      // The long head tracks laterally to the fibula. The two medial
      // muscles pass towards the tibia, with semimembranosus deeper.
      column(
        "biceps-femoris",
        sign,
        groups,
        belly,
        0.17,
        0.91,
        0.6,
        cue.hamstrings,
        0.93,
      );
      if (deep)
        column(
          "semimembranosus",
          sign,
          groups,
          belly,
          -0.21,
          -0.69,
          0.57,
          cue.hamstrings,
          0.96,
        );
      else
        column(
          "semitendinosus",
          sign,
          groups,
          belly,
          -0.14,
          -0.57,
          0.44,
          cue.hamstrings,
          0.9,
        );
    }
  const torso = parts.find((p) => p.group === "torso")?.rings;
  const top = parts.find((p) => p.group === "top")?.rings;
  if (torso && cue.back !== undefined) {
    // Continue the lumbar columns across the lower edge of the sports top.
    const back = top
      ? [torso[1]!, torso[2]!, top[0]!, top[4]!, top[8]!]
      : [torso[1]!, torso[2]!, torso[3]!, torso[6]!, torso[9]!];
    for (const sign of [-1, 1] as const)
      column(
        "erector-spinae",
        sign,
        top ? ["torso", "top"] : ["torso"],
        back,
        0.21,
        0.31,
        0.2,
        cue.back,
        0.61,
      );
  }
  return layers;
}
