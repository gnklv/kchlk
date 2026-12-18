import type { createTorso } from "../domain/body";
import type { createProjection } from "./projection";

// Resolve the camera in skull coordinates so the fringe, crown and
// strand details all follow the same projected axis through a hinge.
export function hairView(
  project: ReturnType<typeof createProjection>,
  head: ReturnType<typeof createTorso>,
) {
  const anchor = project(head.point(0, 25, 0));
  const up = project(head.direction(0, 1, 0));
  const forward = project(head.direction(0, 0, 1));
  const right = project(head.direction(1, 0, 0));
  const verticalScale = Math.hypot(up.x, up.y);
  const azimuth = Math.atan2(right.depth, forward.depth);
  return {
    anchor,
    tilt: Math.atan2(up.x, -up.y),
    side: Math.sin(azimuth),
    back: Math.max(0, -Math.cos(azimuth)),
    verticalScale,
    depthScale: up.depth,
  };
}

type HairView = ReturnType<typeof hairView>;

function hairProjection(view: HairView, rearView = false) {
  const { anchor, side, tilt, verticalScale, depthScale } = view;
  const profile = rearView ? side ** 4 : side;
  const at = (
    x: number,
    y: number,
    profileX: number,
    profileY: number,
    depth = 0,
  ) => {
    const u = x + (profileX - x) * profile;
    const v =
      (167 - y + (y - profileY) * profile) * verticalScale + depth * depthScale;
    return [
      anchor.x + u * Math.cos(tilt) - v * Math.sin(tilt),
      anchor.y + v * Math.cos(tilt) + u * Math.sin(tilt),
    ];
  };
  return at;
}

export function shortHair(view: HairView) {
  const at = hairProjection(view);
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

// Match the forehead, temple, ear and nape across front, profile and rear views.
export function sweptHair(view: HairView) {
  const rear = view.back > 0;
  const project = hairProjection(view, rear);
  const at = (
    x: number,
    y: number,
    sx: number,
    sy: number,
    rx: number,
    ry: number,
    depth = 0,
  ) => project(rear ? rx : x, rear ? ry : y, sx, sy, depth);
  return [
    `M${at(-22, 164, -16, 148, -20, 159)}`,
    `C${at(-27, 175, -29, 157, -27, 171)} ${at(-23, 189, -30, 182, -24, 187)} ${at(-13, 193, -16, 192, -14, 192)}`,
    `Q${at(-9, 197, -10, 197, -10, 196)} ${at(0, 197, -2, 197, 0, 196)}`,
    `L${at(-3, 195, -5, 195, -3, 195)}`,
    `C${at(13, 198, 8, 197, 14, 197)} ${at(27, 184, 21, 190, 27, 184)} ${at(22, 164, 22, 182, 21, 161)}`,
    `Q${at(21, 173, 20, 183, 20, 158, 6)} ${at(16, 176, 18, 182, 18, 156, 9)}`,
    `Q${at(13, 177, 16, 179, 16, 154, 13)} ${at(12, 180, 13, 178, 13, 152, 16)}`,
    `Q${at(6, 178, 14, 179, 12, 152, 19)} ${at(0, 181, 14, 180, 11, 151, 20)}`,
    `C${at(-5, 183, 10, 178, 7, 149, 21)} ${at(-8, 178, 7, 175, 3, 148, 20)} ${at(-14, 178, 6, 171, 0, 148, 17)}`,
    `Q${at(-12, 179, 5, 172, -2, 148, 14)} ${at(-11, 181, 5, 174, -4, 149, 13)}`,
    `Q${at(-18, 178, 2, 172, -7, 149, 10)} ${at(-19, 172, 1, 165, -10, 151, 8)}`,
    `C${at(-20, 168, -1, 169, -14, 152, 5)} ${at(-22, 165, -7, 169, -17, 154)} ${at(-22, 164, -7, 162, -18, 156)}`,
    `Q${at(-22, 164, -8, 154, -20, 157)} ${at(-22, 164, -16, 148, -20, 159)}Z`,
  ].join(" ");
}
