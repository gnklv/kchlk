import { createProjection, type Camera } from "./projection";

// The figure is authored upright. In world space its local Y axis points
// towards the head (-Z) and local Z points up. Resolve the same view in
// torso coordinates, then roll the entire drawing including the overlays.
export function benchCamera(view: Camera) {
  const rad = Math.PI / 180;
  const a = view.azimuthDeg * rad,
    e = view.elevationDeg * rad;
  const x = Math.sin(a) * Math.cos(e),
    y = -Math.cos(a) * Math.cos(e),
    z = Math.sin(e);
  const yaw = Math.atan2(x, z);
  const camera = {
    azimuthDeg: yaw / rad,
    elevationDeg: Math.atan2(y, Math.hypot(x, z)) / rad,
  };
  const right = createProjection(view)([-Math.cos(yaw), Math.sin(yaw), 0]);
  return { camera, roll: Math.atan2(right.y, right.x) / rad };
}

// A continuous arc from overhead to profile, then towards the head.
export function benchElevation(azimuth: number) {
  const t = Math.abs(azimuth - 90) / 90;
  return azimuth <= 90
    ? 90 * t * (0.6 + 0.4 * t)
    : 12 * Math.sin(Math.PI * t) + 32 * Math.max(0, 2 * t - 1) ** 2;
}

export function benchFrame(view: Camera, close: boolean) {
  const project = createProjection(view);
  const center = project(close ? [0, 65, -95] : [0, 8, -26]);
  if (close && view.elevationDeg < 0) center.y += view.elevationDeg * 0.85;
  const side = Math.sin((view.azimuthDeg * Math.PI) / 180);
  const width = close
    ? 352 - 68 * side
    : 376 + 66 * Math.sin(Math.PI * side) + 44 * side;
  const height = close
    ? 254
    : 410 + 56 * Math.abs(Math.sin((view.elevationDeg * Math.PI) / 90));
  return [center.x - width / 2, center.y - height / 2, width, height].join(" ");
}
