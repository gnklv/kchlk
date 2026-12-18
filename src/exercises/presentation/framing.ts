import { createProjection, type Camera, type Point3 } from "./projection";
export function squatFrame(camera: Camera, closeUp: boolean) {
  const width = 390 - 85 * Math.sin((camera.azimuthDeg * Math.PI) / 180);
  return closeUp ? "-145 -48 290 290" : `${-width / 2} -228 ${width} 474`;
}
export function curlFrame(camera: Camera, closeUp: boolean, elbow: Point3) {
  if (!closeUp) return "-127 -222 268 459";
  const { x, y } = createProjection(camera)(elbow);
  return [
    x - 75 + Math.sin((camera.azimuthDeg * Math.PI) / 180) * 28,
    y - 94,
    150,
    200,
  ].join(" ");
}

export function deadliftFrame(camera: Camera, closeUp: boolean) {
  const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
  const width = closeUp ? 374 - 104 * side ** 2 : 392 - 76 * side ** 2;
  const clearance = Math.max(0, camera.elevationDeg - 9) * 1.35;
  return closeUp
    ? [-width / 2, -104, width, 344 + clearance].join(" ")
    : [-width / 2, -226, width, 474 + clearance].join(" ");
}

export function rowFrame(camera: Camera, closeUp: boolean) {
  const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
  if (closeUp) return [54 * side - 132, -208, 264, 255].join(" ");
  const width = 245 + 178 * side;
  const extra =
    Math.sin((camera.elevationDeg * Math.PI) / 180) *
    Math.cos((camera.azimuthDeg * Math.PI) / 180) *
    284;
  return [
    108 * side - width / 2,
    -220 + Math.min(0, extra),
    width,
    344 + Math.abs(extra),
  ].join(" ");
}
export function pulldownFrame(camera: Camera, closeUp: boolean) {
  const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
  if (closeUp) return "-132 -266 264 298";
  const center = 76 * side ** 2;
  const width = 310 + 34 * side;
  const extra = Math.max(
    0,
    Math.sin((camera.elevationDeg * Math.PI) / 180) *
      -Math.cos((camera.azimuthDeg * Math.PI) / 180) *
      191,
  );
  return [center - width / 2, -327 - extra, width, 482 + extra].join(" ");
}

export function lateralRaiseElevation(azimuthDeg: number) {
  return 17 * Math.abs(Math.sin((azimuthDeg * Math.PI) / 90));
}

// Keep the full arc in view. The detail view follows the near arm's
// workspace, with a fixed frame throughout the repetition.
export function lateralRaiseFrame(camera: Camera, closeUp: boolean) {
  const a = (camera.azimuthDeg * Math.PI) / 180;
  const side = Math.sin(a);
  if (!closeUp) {
    const width = 438 - 176 * side ** 2;
    return [46 * side - width / 2, -217, width, 456].join(" ");
  }
  const center = createProjection(camera)([95, 66, 28]);
  return [center.x - 138, center.y - 140, 276, 280].join(" ");
}
