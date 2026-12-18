import { handleRing } from "./handle";
import { pulldownStation } from "./pulldownStation";
import { deadliftPlateRadius } from "../domain/conventionalBarbellDeadlift";
import { flatBench } from "./bench";
import { benchFloorZ } from "../domain/barbellBenchPress";
import { deadliftShape, gluteSections } from "./lowerBodyShape";
import type { SquatDynamics } from "../domain/squatDynamics";
import type { BicepsDynamics } from "../domain/bicepsDynamics";
import type { Point3 } from "../domain/geometry";
import { createTorso, standingLeg, restingLeftArm } from "../domain/body";
import { getFigureProportions } from "../domain/proportions";
import type { useExerciseDemo } from "../presentation/useExerciseDemo";
import { torso } from "./torso";
import { limbs } from "./limbs";
import type { Solid } from "./surface";
export type Figure = ReturnType<typeof useExerciseDemo>["figure"]["value"];

function cylinder(
  center: Point3,
  length: number,
  radius: number,
  color: string,
  axis?: Point3,
): Solid {
  const ring = handleRing(center, axis);
  return {
    color,
    rings: [ring(-length / 2, radius), ring(length / 2, radius)],
  };
}
function plate(center: Point3, width: number, r: number, axis?: Point3) {
  return [
    cylinder(center, width, r, "#1e312d", axis),
    cylinder(center, width + 1, r * 0.81, "#405851", axis),
    cylinder(center, width + 2, r * 0.42, "#253b34", axis),
    cylinder(center, width + 3, r * 0.2, "#a2aea6", axis),
  ];
}

function barbell(
  bar: Point3,
  left: Point3,
  right: Point3,
  radius = 31,
): Solid[] {
  return [
    cylinder(bar, 332, 3.5, "#72817b"),
    ...(radius > 0
      ? [...plate(left, 10, radius), ...plate(right, 10, radius)]
      : []),
  ].map((part) => ({ ...part, group: "barbell" }));
}

export function buildSolids(
  f: Figure,
  dynamics?: BicepsDynamics | SquatDynamics,
  hidePlates = false,
): Solid[] {
  const { woman } = f;
  if ("raise" in f) {
    const { left, right, center, pitch } = f.raise;
    return [
      ...torso(center, pitch, woman),
      ...limbs(left, woman, -1, false, "grip"),
      ...limbs(right, woman, 1, false, "grip"),
      ...[left, right].flatMap(({ grip, axis, frontPlate, rearPlate }) => [
        cylinder(grip, 40, 3.5, "#657870", axis),
        ...plate(frontPlate, 8, 15, axis),
        ...plate(rearPlate, 8, 15, axis),
      ]),
    ];
  }
  if ("pulldown" in f) {
    const { left, right, center, pitch, floorY } = f.pulldown;
    return [
      ...pulldownStation(f.pulldown),
      ...torso(center, pitch, woman, "default", f.pulldown.extension),
      ...limbs(left, woman, -1, false, "grip", undefined, { seated: floorY }),
      ...limbs(right, woman, 1, false, "grip", undefined, { seated: floorY }),
    ];
  }
  if ("bench" in f) {
    const { left, right, bar } = f.bench;
    return [
      ...flatBench(),
      ...torso([0, 0, 0], 0, woman, "supine"),
      ...limbs(left, woman, -1, false, "grip", undefined, benchFloorZ),
      ...limbs(right, woman, 1, false, "grip", undefined, benchFloorZ),
      ...barbell(bar, left.plate, right.plate),
    ];
  }
  if ("pose" in f || "deadlift" in f) {
    const { left, right, center, pitch, bar } =
      "deadlift" in f ? f.deadlift : f.pose;
    const motion =
      "deadlift" in f
        ? deadliftShape(f.deadlift)
        : dynamics && "glutes" in dynamics
          ? dynamics
          : undefined;
    const trunk = torso(
      center,
      pitch,
      woman,
      "deadlift" in f ? "deadlift" : "default",
    );
    const pelvis = trunk.find((s) => s.group === "waist");
    if (motion && pelvis) pelvis.rings = gluteSections(pelvis.rings, motion);
    return [
      ...trunk,
      ...limbs(left, woman, -1, true, "grip", motion),
      ...limbs(right, woman, 1, true, "grip", motion),
      ...barbell(
        bar,
        left.plate,
        right.plate,
        "deadlift" in f ? (hidePlates ? 0 : deadliftPlateRadius) : 31,
      ),
    ];
  }
  const { hipOffset, shoulderOffset, thighRadius } =
    getFigureProportions(woman);
  const center: Point3 = [0, 0, 0];
  const far = createTorso(center, 0, shoulderOffset).shoulderGirdle(-1);
  const rest = restingLeftArm(far.shoulder, hipOffset + thighRadius);
  const [x, y, z] = f.arm.grip;
  return [
    ...torso(center, 0, woman),
    ...limbs(
      { ...standingLeg(-1, hipOffset), ...far, ...rest },
      woman,
      -1,
      false,
    ),
    ...limbs(
      { ...standingLeg(1, hipOffset), ...f.arm },
      woman,
      1,
      false,
      "grip",
      dynamics && "lengthRatio" in dynamics ? dynamics : undefined,
    ),
    cylinder(f.arm.grip, 38, 4, "#657870"),
    ...plate([x - 19, y, z], 9, 17),
    ...plate([x + 19, y, z], 9, 17),
  ];
}
