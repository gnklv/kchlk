import {
  createProjection,
  type Camera,
  type Point3,
} from "../presentation/projection";
import { fingerCreases } from "./fingerCreases";
import { trace } from "./trace";

export type Ring = readonly [
  center: Point3,
  widthAxis: Point3,
  depthAxis: Point3,
];
export type Solid = {
  digit?: number;
  quadriceps?: {
    belly: readonly Ring[];
    bend: number;
    hipFlexion: number;
    sign: 1 | -1;
  };
  biceps?: { belly: readonly Ring[]; swell: number };
  group?: string;
  color: string;
  rings: readonly Ring[];
};
type Vertex = { x: number; y: number; depth: number };
const segments = 32;
const circle = Array.from(
  { length: segments },
  (_, i) =>
    [
      Math.cos((2 * Math.PI * i) / segments),
      Math.sin((2 * Math.PI * i) / segments),
    ] as const,
);

// Keep sampling fixed in model units. Zoom and viewport changes never move a contour.
const scale = 2;

function midpoint(a: Point3, b: Point3, c: Point3, d: Point3): Point3 {
  const axis = (i: 0 | 1 | 2) => (9 * (b[i] + c[i]) - a[i] - d[i]) / 16;
  return [axis(0), axis(1), axis(2)];
}

export function intermediateRing(rings: readonly Ring[], i: number): Ring {
  const b = rings[i]!,
    c = rings[i + 1]!;
  const a = rings[i - 1] ?? b,
    d = rings[i + 2] ?? c;
  const sample = (j: 0 | 1 | 2) => midpoint(a[j], b[j], c[j], d[j]);
  return [sample(0), sample(1), sample(2)];
}

// Reuse one visibility buffer per mounted illustration. Only region boundaries
// reach the DOM. The buffer never stores lighting, textures or display pixels.
export function createIllustrator(halfWidth = 184, minY = -228, maxY = 252) {
  const height = (maxY - minY) * scale;
  const minX = -halfWidth,
    width = 2 * halfWidth * scale;
  const labels = new Uint8Array(width * height);
  const owners = new Uint8Array(width * height);
  const depths = new Float32Array(width * height);
  function triangle(
    a: Vertex,
    b: Vertex,
    c: Vertex,
    label: number,
    groupId: number,
  ) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      ex = c.x - a.x,
      ey = c.y - a.y;
    const area = dx * ey - dy * ex;
    if (Math.abs(area) < 1e-8) return;
    const x0 = Math.max(0, Math.ceil(Math.min(a.x, b.x, c.x)));
    const x1 = Math.min(width - 1, Math.floor(Math.max(a.x, b.x, c.x)));
    const y0 = Math.max(0, Math.ceil(Math.min(a.y, b.y, c.y)));
    const y1 = Math.min(height - 1, Math.floor(Math.max(a.y, b.y, c.y)));
    const du = ey / area,
      dv = -dy / area;
    for (let y = y0; y <= y1; y++) {
      let u = ((x0 - a.x) * ey - (y - a.y) * ex) / area;
      let v = ((y - a.y) * dx - (x0 - a.x) * dy) / area;
      for (
        let x = x0, k = y * width + x0;
        x <= x1;
        x++, k++, u += du, v += dv
      ) {
        if (u < -1e-8 || v < -1e-8 || u + v > 1.00000001) continue;
        const z = a.depth + (b.depth - a.depth) * u + (c.depth - a.depth) * v;
        if (z > depths[k]!) {
          depths[k] = z;
          labels[k] = label;
          owners[k] = groupId;
        }
      }
    }
  }
  return (solids: readonly Solid[], camera: Camera) => {
    const project = createProjection(camera);
    const colors = [""];
    const groups = [""];
    labels.fill(0);
    owners.fill(0);
    depths.fill(-Infinity);
    function vertex(p: Point3) {
      const { x, y, depth } = project(p);
      return {
        x: (x - minX) * scale - 0.5,
        y: (y - minY) * scale - 0.5,
        depth,
      };
    }
    // Digit masks share the skin fill but retain their own visible contours.
    const digits = new Map<number, { group: string; digit: number }>();
    for (const { color, rings, group = "", digit } of solids) {
      const region = digit ? group + "-digit-" + digit : group;
      let groupId = groups.indexOf(region);
      if (groupId < 0) groupId = groups.push(region) - 1;
      if (digit) digits.set(groupId, { group, digit });
      let label = colors.indexOf(color);
      if (label < 0) label = colors.push(color) - 1;
      let previous: Vertex[] | undefined;
      function row([center, w, d]: Ring, cap: boolean) {
        const points = circle.map(([cos, sin]) =>
          vertex([
            center[0] + cos * w[0] + sin * d[0],
            center[1] + cos * w[1] + sin * d[1],
            center[2] + cos * w[2] + sin * d[2],
          ]),
        );
        const middle = vertex(center);
        for (let i = 0; i < segments; i++) {
          const j = (i + 1) % segments;
          if (cap) triangle(middle, points[i]!, points[j]!, label, groupId);
          if (previous) {
            triangle(previous[i]!, previous[j]!, points[i]!, label, groupId);
            triangle(points[i]!, previous[j]!, points[j]!, label, groupId);
          }
        }
        previous = points;
      }
      for (let i = 0; i < rings.length; i++) {
        const b = rings[i]!,
          c = rings[i + 1];
        row(b, i === 0 || !c);
        if (c && rings.length > 2) row(intermediateRing(rings, i), false);
      }
    }
    const paths = Array.from(
      trace(labels, width, height, scale, minX, minY, 6),
      ([id, path]) => ({ color: colors[id]!, path }),
    );
    const masks = new Map<string, string>();
    const fingers: string[] = [];
    for (const [id, path] of trace(
      owners,
      width,
      height,
      scale,
      minX,
      minY,
      6,
      (id, x, y) => {
        const finger = digits.get(id);
        if (finger)
          fingers.push(
            fingerCreases(x, y, scale, minX, minY, (i, j) => {
              const other = digits.get(owners[j * width + i]!);
              return (
                other?.group === finger.group &&
                (finger.digit === 5 ||
                  (other.digit === finger.digit + 1 && other.digit !== 5))
              );
            }),
          );
      },
    )) {
      const hand = digits.get(id)?.group;
      const key = hand ?? groups[id]!;
      masks.set(key, (masks.get(key) ?? "") + path);
    }
    return { paths, masks, fingers: fingers.join("") };
  };
}
