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
