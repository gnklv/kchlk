import { createProjection, type Camera, type Point3 } from "./projection";

// Paired frontal and profile controls for a swept forelock and short temples.
// The part travels with the head, while the outer contour keeps its fullness.
export function shortHair(camera: Camera, origin: Point3, pitch = 0) {
  const project = createProjection(camera);
  const azimuth = (camera.azimuthDeg * Math.PI) / 180;
  const side = Math.sin(azimuth);
  const elevation = (camera.elevationDeg * Math.PI) / 180;
  const tilt = Math.atan2(
    Math.sin(pitch) * side,
    Math.cos(pitch) * Math.cos(elevation) -
      Math.sin(pitch) * Math.cos(azimuth) * Math.sin(elevation),
  );
  const point = (h: number): Point3 => [
    origin[0],
    origin[1] + h * Math.cos(pitch),
    origin[2] + h * Math.sin(pitch),
  ];
  const anchor = project(point(25));
  const at = (
    x: number,
    y: number,
    profileX: number,
    profileY: number,
    depth = 0,
  ) => {
    const u = x + (profileX - x) * side;
    const v =
      (167 - y + (y - profileY) * side) * Math.cos(elevation) +
      depth * Math.sin(elevation);
    return [
      anchor.x + u * Math.cos(tilt) - v * Math.sin(tilt),
      anchor.y + v * Math.cos(tilt) + u * Math.sin(tilt),
    ];
  };
  return [
    `M${at(-22, 163, -17, 148)}`,
    `C${at(-24, 171, -25, 153)} ${at(-26, 187, -29, 179)} ${at(-17, 190, -18, 188)}`,
    `Q${at(-19, 193, -19, 191)} ${at(-19, 192, -19, 190)}`,
    `Q${at(-15, 195, -15, 194)} ${at(-11, 194, -10, 193)}`,
    `C${at(-5, 200, -2, 198)} ${at(6, 200, 12, 197)} ${at(13, 199, 19, 199)}`,
    `L${at(10, 196, 16, 196)}`,
    `Q${at(20, 197, 24, 196)} ${at(22, 199, 27, 198)}`,
    `Q${at(25, 194, 30, 193)} ${at(21, 189, 25, 190)}`,
    `Q${at(24, 190, 28, 190)} ${at(25, 191, 28, 191)}`,
    `Q${at(25, 186, 28, 186)} ${at(23, 183, 24, 182)}`,
    `Q${at(24, 172, 19, 180)} ${at(21, 163, 14, 181, 12)}`,
    `L${at(18, 174, 9, 181, 15)}`,
    `Q${at(16, 177, 6, 177, 18)} ${at(15, 181, 6, 173, 19)}`,
    `C${at(6, 177, 5, 170, 23)} ${at(-5, 185, 3, 167, 23)} ${at(-14, 181, 3, 161, 18)}`,
    `Q${at(-18, 182, 1, 166, 14)} ${at(-19, 173, -3, 165, 8)}`,
    `L${at(-21, 164, -6, 154)}Z`,
  ].join(" ");
}
