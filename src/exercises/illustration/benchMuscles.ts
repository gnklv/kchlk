import type { BenchPose } from "../families/benchPress";
import { flexion, lengths } from "../domain/body";
import {
  createProjection,
  type Camera,
  type Point3,
} from "../presentation/projection";
import type { MuscleLayer } from "./muscleSurface";
import type { Ring, Solid } from "./surface";

type Surface = (along: number, across: number) => Point3;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

// Sample the same elliptical sections that define the silhouette.
function onSurface(rings: readonly Ring[], row: number, angle: number): Point3 {
  const lo = Math.floor(row),
    hi = Math.ceil(row);
  const x = Math.sin(angle),
    z = Math.cos(angle);
  const at = ([c, w, d]: Ring, i: 0 | 1 | 2) => c[i] + w[i] * x + d[i] * z;
  const coord = (i: 0 | 1 | 2) =>
    at(rings[lo]!, i) * (hi === lo ? 1 : hi - row) +
    at(rings[hi]!, i) * (row - lo);
  return [coord(0), coord(1), coord(2)];
}

// Artistic cues derived from the same pose in every view. These are
// neither EMG percentages nor estimates of individual muscle forces.
export function benchHighlights({
  right: { shoulder, elbow, grip },
  progress,
  pitch,
}: BenchPose) {
  const bend = flexion(shoulder, elbow, grip);
  const spread = clamp(
    ((shoulder[2] - elbow[2]) * Math.cos(pitch) -
      (shoulder[1] - elbow[1]) * Math.sin(pitch) +
      lengths.upperArm) /
      (lengths.upperArm * 1.55),
  );
  return {
    pectoral: 0.36 + 0.54 * spread,
    triceps: 0.43 + 0.48 * Math.sin(Math.PI * bend),
    deltoid: 0.21 + 0.25 * progress * progress,
  };
}

export function projectBenchMuscles(
  parts: readonly Solid[],
  camera: Camera,
  pose: BenchPose,
  deep = false,
): MuscleLayer[] {
  return projectPressMuscles(
    parts,
    camera,
    pose.progress,
    { ...benchHighlights(pose), incline: pose.pitch },
    deep,
  );
}
export function projectPressMuscles(
  parts: readonly Solid[],
  camera: Camera,
  progress: number,
  highlights: {
    incline?: number;
    pectoral?: number;
    triceps?: number;
    flexionAxis?: Point3;
    deltoid?: number;
  },
  deep = false,
): MuscleLayer[] {
  const project = createProjection(camera);
  const result: MuscleLayer[] = [];
  const top = parts.find((p) => p.group === "top");
  const chest = top ?? parts.find((p) => p.group === "torso");
  // Relative colour is illustrative, without a force or activation estimate.
  const phase = clamp(progress);
  const overhead =
    highlights.pectoral === undefined && highlights.deltoid !== undefined;
  function add(
    key: string,
    group: string,
    surface: Surface,
    intensity: number,
    opacity: number,
    divisions: number[],
    fibres: number[],
  ) {
    if (opacity <= 0) return;
    const sample = (t: number, u: number) => project(surface(t, u));
    const start = sample(0, 0),
      end = sample(1, 0);
    const fade = clamp(Math.hypot(end.x - start.x, end.y - start.y) / 12);
    if (!fade) return;
    function ribbon(offset: number, width: number, taper = false) {
      function edge(side: number) {
        return Array.from({ length: 17 }, (_, i) => {
          const t = i / 16;
          const p = sample(
            t,
            offset + side * width * (taper ? Math.sin(Math.PI * t) : 1),
          );
          return p.x + "," + p.y;
        });
      }
      return "M" + [...edge(-1), ...edge(1).reverse()].join("L") + "Z";
    }
    result.push({
      key,
      groups: [group],
      opacity: opacity * fade,
      torque: intensity,
      muscle: {
        start,
        end,
        swell: 1 - phase,
        throughFabric: group === "top",
        deepArea: "",
        layers: ([0.1, 0.15, 0.22, 0.28, 0.4, 0.55] as const).map(
          (opacity, i) => ({
            d: ribbon(0, 1.13 - 0.09 * i),
            opacity,
          }),
        ),
        fibres: fibres.map((u) => ribbon(u, 0.034, true)),
        divisions: divisions.map((u) => ribbon(u, 0.053, true)),
      },
    });
  }
  for (const side of [-1, 1]) {
    if (chest?.group && highlights.pectoral !== undefined) {
      // A broad sternocostal fan and a smaller clavicular portion
      // converge toward the upper arm. Stop at the silhouette in profile.
      const pitch = highlights.incline ?? 0;
      const normal: Point3 = [0, -Math.sin(pitch), Math.cos(pitch)];
      const facing = project([
        side * 0.55,
        normal[1] * 0.84,
        normal[2] * 0.84,
      ]).depth;
      const view = Math.atan2(
        project([side, 0, 0]).depth,
        project(normal).depth,
      );
      add(
        "pectoral" + side,
        chest.group,
        (t, u) => {
          const angle = 0.032 + t * (1.13 + 0.1 * phase);
          const visible = Math.max(
            view - Math.PI / 2,
            Math.min(view + Math.PI / 2, angle),
          );
          const centre = (top ? 7.6 : 9.55) + (pitch ? 0.72 * (1 - t) : 0);
          const spread = (top ? 3.34 : 2.58) * (1 - 0.82 * t * t);
          return onSurface(
            chest.rings,
            centre + 0.6 * t + u * spread,
            side * visible,
          );
        },
        highlights.pectoral,
        clamp(facing * 2),
        [0.48],
        [-0.77, -0.44, -0.11, 0.22, 0.73],
      );
    }
    if (highlights.triceps === undefined && highlights.deltoid === undefined)
      continue;
    const group = "upper-arm" + side;
    const arm = parts.find((p) => p.group === group && p.rings.length >= 9);
    const forearm = parts.find((p) => p.group === "forearm" + side);
    if (!arm || !forearm) continue;
    // Upright movements use the forward direction even at full extension.
    // The bench press follows the rotating elbow bend instead.
    const [, w, d] = arm.rings[3]!;
    const [a] = forearm.rings[0]!,
      [b] = forearm.rings.at(-1)!;
    // A fixed bend direction keeps the triceps stable near lockout.
    const along = (v: Point3) =>
      v.reduce(
        (sum, k, i) => sum + k * (highlights.flexionAxis?.[i] ?? b[i]! - a[i]!),
        0,
      ) / Math.hypot(...v);
    const anterior =
      highlights.pectoral === undefined && !highlights.flexionAxis
        ? Math.atan2(w[2] / Math.hypot(...w), d[2] / Math.hypot(...d))
        : Math.atan2(along(w), along(d));
    const view = Math.atan2(
      project(w).depth / Math.hypot(...w),
      project(d).depth / Math.hypot(...d),
    );
    // The long and lateral heads flank the common distal tendon.
    // The deep view removes them to expose the shorter medial head.
    function region(
      key: string,
      axis: number,
      from: number,
      to: number,
      halfWidth: number,
      opacity: number,
      intensity: number,
      convergence = 0,
    ) {
      if (!arm) return;
      const diff = Math.atan2(Math.sin(view - axis), Math.cos(view - axis));
      const visible = clamp(
        (Math.PI / 2 + halfWidth - Math.abs(diff)) / halfWidth,
      );
      add(
        key + side,
        group,
        (t, u) => {
          const bulge = Math.sin(Math.PI * t);
          const width =
            halfWidth *
            (overhead && key.includes("deltoid")
              ? 0.66 * (1 - t) + 0.66 * bulge
              : 0.32 + 0.68 * bulge);
          const offset = convergence * t ** 4 + u * width;
          const angle =
            axis +
            Math.max(diff - Math.PI / 2, Math.min(diff + Math.PI / 2, offset));
          return onSurface(arm.rings, from + (to - from) * t, angle);
        },
        intensity,
        opacity * visible,
        key === "triceps-long" ? [-side * 0.92] : [],
        [-0.56, 0, 0.56],
      );
    }
    if (highlights.deltoid !== undefined) {
      region(
        "deltoid",
        anterior,
        overhead ? 1.35 : 1,
        overhead ? 5.35 : 4,
        overhead ? 0.75 : 0.98,
        overhead ? 0.9 : 0.43,
        highlights.deltoid,
      );
      if (overhead)
        region(
          "middle-deltoid",
          anterior + side * 1.27,
          1.35,
          5.5,
          0.8,
          0.93,
          highlights.deltoid,
        );
    }
    if (highlights.triceps === undefined) continue;
    const posterior = anterior + Math.PI;
    if (deep) {
      region(
        "triceps-medial",
        posterior + side * 0.16,
        4.1,
        8.1,
        1.05,
        1,
        highlights.triceps,
      );
    } else {
      region(
        "triceps-long",
        posterior + side * 0.64,
        1.85,
        7.75,
        0.69,
        1,
        highlights.triceps,
        -side * 0.5,
      );
      region(
        "triceps-lateral",
        posterior - side * 0.78,
        2.6,
        7.85,
        0.78,
        1,
        highlights.triceps,
        side * 0.62,
      );
    }
  }
  return result;
}
