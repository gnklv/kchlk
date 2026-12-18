import { anteriorVisibility } from "./muscleSurface";
import type { createTorso } from "../domain/body";
import { createProjection, type Camera } from "../presentation/projection";
import type { Solid } from "./surface";
import type { StandingFigure } from "./physique";
import type { Figure } from "./model";

type Detail = { group: string; d: string; color: string; opacity: number };
const ink = "var(--skin-line)";
export function bodyDetails(
  figure: StandingFigure | Figure,
  camera: Camera,
  parts: Solid[],
  t: ReturnType<typeof createTorso>,
) {
  const result: Detail[] = [];
  const p = createProjection(camera);
  const lowerBody =
    "lunge" in figure ||
    "splitSquat" in figure ||
    "goblet" in figure ||
    "pose" in figure ||
    "dumbbellHinge" in figure ||
    "deadlift" in figure;
  const at = (x: number, y: number, z: number) => {
    const v = p(t.point(x, y, z));
    return [v.x, v.y];
  };
  const yaw = (camera.azimuthDeg * Math.PI) / 180;
  const front = Math.cos(yaw);
  const add = (group: string, d: string, opacity = 0.62, color = ink) =>
    result.push({ group, d, opacity, color });
  for (const sign of [-1, 1]) {
    const pt = (x: number, y: number, z: number) => at(sign * x, y, z);
    const visibility =
      sign === 1
        ? "physique" in figure
          ? Math.min(1, Math.max(0, front * 3))
          : 1
        : Math.max(0, front * 2 - 1);
    if (
      front < 0 &&
      ("raise" in figure || "press" in figure || "standingPress" in figure)
    ) {
      // The inferior angle swings out as the arm rises.
      const lift = figure.progress;
      const x = 16 + 11 * lift,
        y = 84 + 9 * lift;
      add(
        figure.woman ? "top" : "torso",
        `M${pt(32, 105 + 6 * lift, -19)} Q${pt(18 - 4 * lift, 106, -24)} ${pt(x - 2, y + 4, -28)} Q${pt(x, y - 2, -28)} ${pt(x + 5, y + 4, -25)}`,
        -front * (figure.woman ? 0.25 : 0.55),
        figure.woman ? "var(--fabric-light)" : ink,
      );
      continue;
    }
    if (front < 0 && ("cablePull" in figure || "freeRow" in figure)) {
      // Shoulder blades move medially and down with the shoulder girdle.
      const pull = "cablePull" in figure ? figure.cablePull : figure.freeRow;
      const t =
        "kind" in pull && pull.kind === "single" && sign === -1
          ? 0
          : pull.progress;
      const x = 20 - 7 * t,
        y =
          !("station" in pull) || pull.station === "low"
            ? 106 - 2 * t
            : 111 - 8 * t;
      add(
        figure.woman ? "top" : "torso",
        `M${pt(x + 11, y, -22)} Q${pt(x - 4, y - 2, -27)} ${pt(x, y - 19, -30)} Q${pt(x + 1, y - 23, -29)} ${pt(x + 5, y - 26, -28)}`,
        -front * (figure.woman ? 0.25 : 0.55),
        figure.woman ? "var(--fabric-light)" : ink,
      );
      continue;
    }
    if (front < 0) {
      if (figure.woman) continue;
      const back = -front;
      add(
        "torso",
        `M${pt(34, 105, -18)} Q${pt(22, 91, -27)} ${pt(15, 85, -26)} M${pt(31, 79, -18)} Q${pt(23, 66, -20)} ${pt(21, 54, -18)}`,
        back * 0.55,
      );
      continue;
    }
    if (!figure.woman) {
      add(
        "torso",
        `M${pt(3, 90, 38)} C${pt(10, 84, 38)} ${pt(28, 83, 32)} ${pt(37, 96, 22)} M${pt(5, 111, 29)} Q${pt(15, 116, 25)} ${pt(28, 114, 19)}`,
        0.72 * visibility,
      );
      add(
        "torso",
        `M${pt(32, 82, 23)} Q${pt(22, 72, 25)} ${pt(21, 61, 23)} M${pt(4, 73, 32)} Q${pt(11, 75, 32)} ${pt(16, 72, 30)}`,
        0.48 * visibility,
      );
    }
    add(
      "torso",
      `M${pt(24, 55, 18)} Q${pt(23, 44, 18)} ${pt(15, 36, 22)}`,
      0.5 * visibility,
    );
  }
  if (!figure.woman && front >= 0)
    add(
      "torso",
      `M${at(0, 104, 33)} Q${at(0, 99, 36)} ${at(0, 94, 38)} M${at(0, 81, 35)} L${at(0, 66, 31)} M${at(0, 54, 28)} L${at(0, 48, 26)}`,
      front * 0.5,
    );
  // A short curved accent follows the axis of each visible muscle belly.
  for (const { rings, group, biceps } of parts) {
    if (!group) continue;
    const [first] = rings[0]!,
      [last] = rings[rings.length - 1]!;
    const a = p(first),
      b = p(last);
    const dx = b.x - a.x,
      dy = b.y - a.y,
      length = Math.hypot(dx, dy);
    if (length < 9) continue;
    const direction = group.endsWith("-1") ? -1 : 1;
    function pos(fraction: number, offset: number) {
      const r = (direction * offset) / length;
      return [a.x + dx * fraction - dy * r, a.y + dy * fraction + dx * r];
    }
    if (group.startsWith("upper-arm") && rings.length > 5) {
      add(group, `M${pos(0.2, 10)} Q${pos(0.4, 10)} ${pos(0.42, 1)}`);
      if (
        !biceps ||
        !(
          "arm" in figure &&
          figure.muscle &&
          anteriorVisibility(camera.azimuthDeg)
        )
      )
        add(group, `M${pos(0.48, -8)} Q${pos(0.65, -11)} ${pos(0.83, -4)}`);
    } else if (group.startsWith("forearm")) {
      add(group, `M${pos(0.18, 5)} Q${pos(0.33, 8)} ${pos(0.65, 2)}`, 0.56);
    } else if (
      group.startsWith("thigh") &&
      !(
        lowerBody &&
        figure.muscle &&
        ("deadlift" in figure || anteriorVisibility(camera.azimuthDeg))
      )
    ) {
      add(
        group,
        `M${pos(0.23, 11)} Q${pos(0.56, 14)} ${pos(0.76, 4)} M${pos(0.56, -9)} Q${pos(0.73, -9)} ${pos(0.81, -5)}`,
        0.55,
      );
    } else if (group.startsWith("shin")) {
      add(group, `M${pos(0.18, 4)} Q${pos(0.36, 10)} ${pos(0.6, 3)}`, 0.47);
    } else if (group.startsWith("hand") && lowerBody) {
      add(
        group,
        [-0.22, 0, 0.22]
          .map((delta) => `M${pos(0.5 + delta, -7 * direction)} l0 7`)
          .join(" "),
      );
    }
  }
  return result;
}
