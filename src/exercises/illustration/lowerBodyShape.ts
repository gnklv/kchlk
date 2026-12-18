import { flexion } from "../domain/body";
import type { getConventionalBarbellDeadliftPose } from "../domain/conventionalBarbellDeadlift";
import type { Point3 } from "../domain/geometry";
import type { Ring } from "./surface";

type Shape = { lengthRatio: number; thicknessRatio: number };
export type LowerBodyShape = {
  glutes: Shape;
  quadriceps: Shape;
  hamstrings?: Shape;
};

// Small illustrative changes, without assigning a joint moment to a muscle.
// Hip flexion lengthens the biarticular hamstrings, knee flexion offsets it.
export function deadliftShape({
  right: { shoulder, hip, knee, ankle },
}: ReturnType<typeof getConventionalBarbellDeadliftPose>): LowerBodyShape {
  const hipBend = flexion(shoulder, hip, knee);
  const kneeBend = flexion(hip, knee, ankle);
  const shape = (lengthRatio: number) => ({
    lengthRatio,
    thicknessRatio: 1 / Math.sqrt(lengthRatio),
  });
  return {
    glutes: shape(1 + 0.28 * hipBend),
    quadriceps: shape(1 + 0.25 * kneeBend),
    hamstrings: shape(1 + 0.25 * hipBend - 0.18 * kneeBend),
  };
}

function offset(p: Point3, axis: Point3, ratio: number): Point3 {
  return [
    p[0] + ratio * axis[0],
    p[1] + ratio * axis[1],
    p[2] + ratio * axis[2],
  ];
}

// Redistribute tissue on the posterior side, keeping the front of the
// pelvis and the waistband fixed. The ring axes already follow pelvic tilt.
export function gluteSections(
  rings: readonly Ring[],
  state: LowerBodyShape,
): Ring[] {
  const { lengthRatio, thicknessRatio } = state.glutes;
  return rings.map(([centre, width, depth], i) => {
    const t = i / (rings.length - 1);
    const belly = Math.sin(Math.PI * t) ** 2;
    const change = (thicknessRatio - 0.96) * belly;
    const extended = offset(centre, depth, -change);
    const along: Point3 = [0, depth[2], -depth[1]];
    return [
      offset(extended, along, (lengthRatio - 1) * (t - 1) * belly),
      offset(width, width, change * 0.6),
      offset(depth, depth, change),
    ];
  });
}

// Keep both hem sections on the same part of the thigh. The muscle belly
// extends towards the knee. Posterior thickness changes independently.
export function thighSections(
  rings: readonly Ring[],
  state: LowerBodyShape,
): Ring[] {
  const { lengthRatio, thicknessRatio } = state.quadriceps;
  const axis = offset(rings[4]![0], rings[0]![0], -1);
  return rings.map(([centre, width, depth], i) => {
    const t = i / (rings.length - 1);
    const change = (thicknessRatio - 0.96) * Math.sin(Math.PI * t);
    const posterior = state.hamstrings
      ? (state.hamstrings.thicknessRatio - 0.98) * Math.sin(Math.PI * t)
      : 0;
    const slide = [-0.35, 0, 0, 0.32, 0.65][i]! * (lengthRatio - 1.08);
    return [
      offset(offset(centre, axis, slide), depth, change - posterior),
      offset(width, width, change * 0.8),
      offset(depth, depth, change + posterior),
    ];
  });
}
