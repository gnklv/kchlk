import {
  createProjection,
  type Camera,
  type Point3,
} from "../../exercises/presentation/projection";
import { intermediateRing, type Solid } from "./surface";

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

// A material coordinate on the anterior surface. Each band runs along the
// same deforming sections as the skin, from the shoulder toward the elbow.
export function projectBiceps(arm: Solid, camera: Camera) {
  if (!arm.biceps) return;
  const { belly, swell } = arm.biceps;
  const project = createProjection(camera);
  const start = arm.rings.indexOf(belly[0]!);
  const rows = belly.flatMap((r, i) =>
    i === belly.length - 1 ? [r] : [r, intermediateRing(arm.rings, start + i)],
  );
  const sections = rows.map(([center, width, depth], i) => {
    const t = i / (rows.length - 1);
    const bulge = Math.sin(Math.PI * t);
    const halfWidth =
      0.25 * (1 - t) + 0.08 + (0.89 + 0.15 * swell) * Math.pow(bulge, 0.85);
    const axis = 0.14 + 0.16 * bulge - 0.17 * t;
    // Clamp to the visible half of the elliptical section so fibres on
    // the far side cannot fold back across the silhouette in profile.
    const view = Math.atan2(
      project(width).depth / Math.hypot(...width) ** 2,
      project(depth).depth / Math.hypot(...depth) ** 2,
    );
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
  const band = (
    from: number,
    to: number,
    first = 0,
    last = sections.length,
    taper = false,
  ) => {
    const span = sections.slice(first, last);
    const a = span.map((row) => row(from)),
      b = span
        .map((row, i) =>
          row(taper && (i === 0 || i === span.length - 1) ? from : to),
        )
        .reverse();
    return `M${a[0]!.x} ${a[0]!.y}` + smooth(a) + smooth(b) + "Z";
  };
  return {
    start: sections[0]!(0),
    end: sections.at(-1)!(0),
    swell,
    layers: [1.16, 1.05, 0.94, 0.82, 0.68].map((w, i) => ({
      d: band(-w, w),
      opacity: [0.12, 0.28, 0.45, 0.54, 0.45][i],
    })),
    fibres: [
      band(-0.72, -0.65, 1, 7, true),
      band(-0.39, -0.33, 2, 9, true),
      band(-0.18, -0.1, 0, 8, true),
      band(0.12, 0.17, 1, 8, true),
      band(0.35, 0.44, 1, 9, true),
      band(0.6, 0.64, 2, 7, true),
      band(0.72, 0.79, 2, 8, true),
    ],
  };
}
