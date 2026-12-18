import { fibrePattern, type FibrePattern } from "./fibrePatterns";
import {
  createProjection,
  type Camera,
  type Point3,
} from "../presentation/projection";
import { intermediateRing, type Ring } from "./surface";

type Point = { x: number; y: number };
function smooth(points: Point[]) {
  let d = "";
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!,
      b = points[i]!;
    d += `Q${a.x} ${a.y} ${(a.x + b.x) / 2} ${(a.y + b.y) / 2}`;
  }
  const last = points.at(-1)!;
  return d + `L${last.x} ${last.y}`;
}

type Profile = (
  t: number,
  bulge: number,
) => { axis: number; halfWidth: number };
export type ProjectedMuscle = ReturnType<typeof projectMuscle>;

export type MuscleLayer = {
  key: string;
  groups: string[];
  muscle: ProjectedMuscle;
  opacity: number;
  torque?: number;
};

// Fade anterior highlights as the camera passes the lateral surface.
export function anteriorVisibility(angle: number) {
  return Math.max(0, Math.min(1, (155 - angle) / 60));
}

// Five anchor sections and their interpolated midpoints follow the curved
// surface. The profile describes angles around the bone, in radians.
export function projectMuscle(
  rings: readonly Ring[],
  start: number,
  camera: Camera,
  swell: number,
  profile: Profile,
  pattern: FibrePattern,
) {
  const throughFabric =
    pattern.kind !== "biceps" && pattern.kind !== "middleDeltoid";
  const project = createProjection(camera);
  const rows = rings
    .slice(start, start + 5)
    .flatMap((r, i) =>
      i === 4 ? [r] : [r, intermediateRing(rings, start + i)],
    );
  const sections = rows.map(([center, width, depth], i) => {
    const t = i / (rows.length - 1);
    const bulge = Math.sin(Math.PI * t);
    const { axis, halfWidth } = profile(t, bulge);
    // Clamp to the visible half of the elliptical section so fibres on
    // the far side cannot fold back across the silhouette in profile.
    const direction = Math.atan2(
      project(width).depth / Math.hypot(...width) ** 2,
      project(depth).depth / Math.hypot(...depth) ** 2,
    );
    // Unwrap the angle for the far leg and the back of the pelvis.
    const view =
      direction + Math.round((axis - direction) / (2 * Math.PI)) * 2 * Math.PI;
    return (offset: number) => {
      const angle = Math.min(
        view + Math.PI / 2,
        Math.max(view - Math.PI / 2, axis + offset * halfWidth),
      );
      const coord = (k: 0 | 1 | 2) =>
        center[k] + Math.sin(angle) * width[k] + Math.cos(angle) * depth[k];
      const point: Point3 = [coord(0), coord(1), coord(2)];
      return project(point);
    };
  });
  function shape(a: Point[], b: Point[]) {
    return `M${a[0]!.x} ${a[0]!.y}` + smooth(a) + smooth(b.reverse()) + "Z";
  }
  function band(from: number, to: number) {
    return shape(
      sections.map((row) => row(from)),
      sections.map((row) => row(to)),
    );
  }
  const sign = pattern.kind === "biceps" ? 1 : pattern.sign;
  const detail = fibrePattern(
    pattern,
    (from, to, width, first, last, lengthScale = 1) => {
      const span = sections.slice(first, last + 1);
      const edge = (side: number) =>
        span.map((row, i) => {
          const t = i / (last - first);
          const across =
            sign *
            (from +
              (to - from) * t +
              side * width * 0.5 * Math.sin(Math.PI * t));
          if (lengthScale === 1) return row(across);
          // Rectus femoris also crosses the hip and stretches less than the vasti.
          const position = Math.max(
            0,
            Math.min(8, 4 + (first + i - 4) * lengthScale),
          );
          const lower = Math.floor(position);
          const a = sections[lower]!(across),
            b = sections[Math.ceil(position)]!(across);
          const u = position - lower;
          return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
        });
      return shape(edge(-1), edge(1));
    },
  );
  return {
    start: sections[0]!(0),
    end: sections.at(-1)!(0),
    swell,
    layers: (throughFabric
      ? ([
          [1.16, 0.06],
          [1.1, 0.1],
          [1.04, 0.15],
          [0.98, 0.22],
          [0.92, 0.28],
          [0.86, 0.34],
          [0.8, 0.4],
          [0.74, 0.49],
          [0.68, 0.55],
        ] as const)
      : ([
          [1.16, 0.12],
          [1.05, 0.28],
          [0.94, 0.45],
          [0.82, 0.54],
          [0.68, 0.45],
        ] as const)
    ).map(([width, opacity]) => ({ d: band(-width, width), opacity })),
    throughFabric,
    ...detail,
  };
}
