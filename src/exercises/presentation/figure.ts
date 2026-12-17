import { shortHair } from "./hair";
import { innerBend, limbOutline } from "./limb";
import { standingLeg, createTorso, restingLeftArm } from "../domain/body";
import { getFigureProportions } from "../domain/proportions";
import { createProjection, type Camera, type Point3 } from "./projection";

export type Point = { x: number; y: number };
export function segment(a: Point, b: Point, r: number, s: number, bulge = 0) {
  const dx = b.x - a.x,
    dy = b.y - a.y;
  const length = Math.hypot(dx, dy);
  const x = length ? -dy / length : 1,
    y = length ? dx / length : 0;
  const at = (t: number, w: number) => [
    a.x + t * dx + x * w,
    a.y + t * dy + y * w,
  ];
  return `M${at(0, r)} Q${at(0.38, r + bulge)} ${at(1, s)} A${s} ${s} 0 0 0 ${at(1, -s)} Q${at(0.38, -r - bulge)} ${at(0, -r)} A${r} ${r} 0 0 0 ${at(0, r)}Z`;
}

type Section = [height: number, width: number, depth: number, forward?: number];
export function buildFigure(camera: Camera, woman: boolean) {
  const project = createProjection(camera);
  const point = (...p: Point3) => project(p);
  const side = Math.sin((camera.azimuthDeg * Math.PI) / 180);
  const front = Math.cos((camera.azimuthDeg * Math.PI) / 180);
  // Horizontal cross sections of the stylised silhouette.
  function contour(...rings: Section[]) {
    const edge = (sign: number) =>
      rings.map(([h, w, d, z = 0]) => {
        const { x, y } = point(0, h, z);
        return [x + sign * Math.hypot(w * front, d * side), y] as const;
      });
    const pts = [...edge(1), ...edge(-1).reverse()];
    // Round the transitions between sections without changing the end caps.
    const commands = pts.map(([x, y], index) => {
      const [nx, ny] = pts[(index + 1) % pts.length]!;
      return `Q${x} ${y} ${(x + nx) / 2} ${(y + ny) / 2}`;
    });
    const [x, y] = pts[0]!;
    const [lastX, lastY] = pts[pts.length - 1]!;
    return `M${(x + lastX) / 2} ${(y + lastY) / 2} ${commands.join(" ")}Z`;
  }
  const {
    shoulderOffset: offset,
    armRadius,
    waist,
    hipOffset,
    thighRadius,
  } = getFigureProportions(woman);
  const hipWidth = hipOffset + thighRadius;
  const torso = createTorso([0, 0, 0], 0, offset);
  const far = torso.shoulderGirdle(-1);
  const rest = restingLeftArm(far.shoulder, hipWidth);
  const restingElbow = project(rest.elbow);
  const hand = project(rest.grip);
  const legs = ([-1, 1] as const).map((dir) => {
    const leg = standingLeg(dir, hipOffset);
    const hip = project(leg.hip),
      knee = project(leg.knee),
      ankle = project(leg.ankle);
    return {
      shadow: point(dir * 45, -210, 10),
      thigh: limbOutline(hip, knee, thighRadius, 15, [3, 1, 3, 1]),
      calf: limbOutline(knee, ankle, 15, 8, [6, -2, 4, -1]),
      shoe: segment(
        point(dir * 41, -200, -6),
        point(dir * 51, -203, 29),
        11,
        8,
      ),
    };
  });

  const shoulders = segment(
    project(far.shoulder),
    project(torso.shoulderGirdle(1).shoulder),
    armRadius - 1,
    armRadius - 1,
    5,
  );
  const farArm = [
    limbOutline(
      project(far.shoulder),
      restingElbow,
      armRadius,
      10,
      [1, 4, 3, -2],
    ),
    limbOutline(restingElbow, hand, 10, 7, [6, -2, 4, -1]),
    innerBend(project(far.shoulder), restingElbow, hand, 10),
  ];

  const body = contour(
    [126, 16, 12],
    [118, offset, 25],
    [96, offset - 5, 30, 3],
    [70, 35, 29],
    [36, waist, 22],
    [9, 36, 28],
  );
  const shirt = contour(
    [126, 19, 15],
    [118, woman ? 30 : 38, 26],
    [99, woman ? 32 : 41, 36, 3],
    [88, woman ? 35 : 45, 37, 4],
    [75, woman ? 32 : 42, 34, 3],
    woman ? [58, 30, 27] : [18, 37, 28],
  );
  const pants = contour(
    [30, waist + 3, woman ? 22 : 25],
    [18, waist + 8, woman ? 24 : 28],
    [6, hipWidth - 2, woman ? 25 : 30],
    [-10, hipWidth, woman ? 24 : 30],
    [-22, 27, 22],
  );
  // Draw the near hip and thigh as one silhouette. The outline follows
  // the projected knee and narrows towards the back of the knee.
  function hipToKnee() {
    const knee = project(standingLeg(1, hipOffset).knee);
    const waistX = -Math.hypot((waist + 3) * front, 22 * side);
    const at = (x: number, y: number) => [x, point(0, -y, 0).y];
    const outer = -Math.hypot(hipWidth * front, 39 * side);
    const kneeEdge = knee.x - 15;
    const back = side * side;
    return [
      `M${at(waistX, -30)}`,
      `C${at(waistX - 3, -16)} ${at(outer, -9)} ${at(outer, 10)}`,
      `C${at(outer - 3 * front, 24)} ${at(outer - 3 * front + 7 * back, 28)} ${at(outer - 3 * front + 10 * back, 38)}`,
      `C${at(outer - 3 * front + 13 * back, 48)} ${[kneeEdge - 4, knee.y - 18]} ${[kneeEdge, knee.y]}`,
      `A15 15 0 0 0 ${[knee.x + 15, knee.y]}`,
      `Q${[knee.x + 25, knee.y - 36]} ${at(25 * side - 2 * front, 21)}`,
      `L${at(15 * side, -15)} Q${at(0, -30)} ${at(waistX, -30)}Z`,
    ].join(" ");
  }
  const nearHip = woman ? hipToKnee() : undefined;
  const face = contour(
    [192, 10, 13],
    [182, 22, 24],
    [165, 23, 25, 2],
    [157, 22, 27, 4],
    [153, 20, 24, 3],
    [141, 13, 18, 7],
    [138, 6, 11, 10],
  );
  const hair = !woman
    ? shortHair(camera, [0, 142, 0])
    : contour(
        [196, 6, 7, -2],
        [193, 15, 17, -3],
        [185, 23, 25, -2],
        [175, 25, 29, -2],
        [174, 25, 20, -9],
        [170 - 12 * side, 19, 13, -14],
        [181 - 36 * side, 7, 7, -16],
      );
  return {
    legs,
    shoulders,
    farArm,
    body,
    shirt,
    pants,
    nearHip,
    face,
    hair,
    hand,
    neck: segment(point(0, 149, 0), point(0, 116, 0), 12, 15),
    crown: point(0, 182, 0),
    bun: point(0, 186, -28),
    ear: point(21, 159, 0),
    side,
  };
}
