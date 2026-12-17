import type { SquatDynamics } from "../../exercises/domain/squatDynamics";
import type { Point3 } from "../../exercises/domain/geometry";
import type { Ring } from "./surface";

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
  state: SquatDynamics,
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
// extends towards the knee while the thigh's posterior contour stays fixed.
export function thighSections(
  rings: readonly Ring[],
  state: SquatDynamics,
): Ring[] {
  const { lengthRatio, thicknessRatio } = state.quadriceps;
  const axis = offset(rings[4]![0], rings[0]![0], -1);
  return rings.map(([centre, width, depth], i) => {
    const t = i / (rings.length - 1);
    const change = (thicknessRatio - 0.96) * Math.sin(Math.PI * t);
    const slide = [-0.35, 0, 0, 0.32, 0.65][i]! * (lengthRatio - 1.08);
    return [
      offset(offset(centre, axis, slide), depth, change),
      offset(width, width, change * 0.8),
      offset(depth, depth, change),
    ];
  });
}
