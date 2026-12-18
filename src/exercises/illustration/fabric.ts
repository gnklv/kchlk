import { createProjection, type Camera } from "../presentation/projection";
import type { Solid, Ring } from "./surface";

// Sample the visible half of each garment. The stripe rises towards
// the outside of the limb and follows the fabric as the joint turns.
export function fabricStripes(parts: Solid[], camera: Camera) {
  const project = createProjection(camera);
  const stripes: { group: string; d: string; color: string }[] = [];
  function stripe(
    group: string,
    rings: readonly Ring[],
    height: (side: number, front: number) => number,
    width: number,
    color: string,
  ) {
    const [, x, z] = rings[1]!;
    const view = Math.atan2(
      project(x).depth / Math.hypot(...x) ** 2,
      project(z).depth / Math.hypot(...z) ** 2,
    );
    const points = Array.from({ length: 33 }, (_, i) => {
      const angle = view + Math.PI * (i / 32 - 0.5);
      const side = Math.sin(angle),
        front = Math.cos(angle);
      const edge = (row: number) => pointOnFabric(rings, row, angle, project);
      const h = height(side, front);
      return [edge(h), edge(h + width)];
    });
    const path = [
      ...points.map((p) => p[0]),
      ...points.reverse().map((p) => p[1]),
    ];
    stripes.push({ group, d: "M" + path.join("L") + "Z", color });
  }

  const top = parts.find((p) => p.group === "top");
  if (top)
    stripe(
      "top",
      top.rings,
      (side) => 0.58 + 2.2 * side ** 4,
      0.52,
      "var(--accent)",
    );
  const waist = parts.find((p) => p.group === "waist");
  if (waist)
    stripe(
      "waist",
      waist.rings.slice(-4),
      (side, front) => 1.48 + 0.72 * side ** 2 + 0.18 * front,
      0.34,
      "var(--accent)",
    );
  for (const sign of [-1, 1]) {
    const group = "shorts" + sign;
    const shorts = parts.find((p) => p.group === group);
    if (!shorts) continue;
    stripe(
      group,
      shorts.rings.slice(-3),
      (side) => 1.58 - 0.72 * Math.max(0, side * sign) ** 3,
      0.19,
      "var(--fabric-seam)",
    );
  }
  return stripes;
}

function pointOnFabric(
  rings: readonly Ring[],
  row: number,
  angle: number,
  project: ReturnType<typeof createProjection>,
) {
  const j = Math.floor(row);
  const t = row - j;
  const at = ([c, w, d]: Ring, k: 0 | 1 | 2) =>
    c[k] + w[k] * Math.sin(angle) + d[k] * Math.cos(angle);
  const coord = (k: 0 | 1 | 2) =>
    at(rings[j]!, k) * (1 - t) + at(rings[j + 1]!, k) * t;
  const p = project([coord(0), coord(1), coord(2)]);
  return p.x + "," + p.y;
}

// Two tapered arcs follow the lower edge of each volume.
export function fabricFolds(parts: Solid[], camera: Camera) {
  const yaw = (camera.azimuthDeg * Math.PI) / 180;
  const facing = Math.cos(yaw);
  if (Math.abs(facing) < 0.1) return;
  const front = facing > 0;
  const group = front ? "top" : "waist";
  const panel = parts.find((p) => p.group === group);
  if (!panel) return;
  const project = createProjection(camera);
  const view = front ? yaw : Math.PI - yaw;
  // Share the centre sample so the two curves form a single soft ridge.
  const far = Math.min(1.1, Math.PI / 2 - view);
  const edge = (offset: number) =>
    Array.from({ length: 41 }, (_, i) => {
      const angle = ((i - 20) / 20) * (i < 20 ? far : 1.1);
      const t = Math.abs(angle) / 1.1;
      const bend = Math.sin(Math.PI * t);
      const taper = bend + 0.72 * (1 - t) ** 5;
      const lift = (1 - t) ** 5;
      const row = front
        ? 3.62 + 0.65 * lift + 1.26 * t * t - 1.26 * bend
        : 2.23 + 0.56 * lift + 1.12 * t * t - 0.84 * bend;
      return pointOnFabric(
        panel.rings,
        row + offset * taper * (front ? 0.2 : 0.14),
        front ? angle : Math.PI - angle,
        project,
      );
    });

  return {
    group,
    color: front ? "var(--fabric-light)" : "var(--fabric-shadow)",
    opacity: Math.abs(facing) * (front ? 0.37 : 0.52),
    d: "M" + [...edge(1), ...edge(-1).reverse()].join("L") + "Z",
  };
}
