import { flatBench } from "./bench";
import { benchFloorZ } from "../domain/barbellBenchPress";
import { gluteSections } from "./squatShape";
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
  [x, y, z]: Point3,
  length: number,
  radius: number,
  color: string,
): Solid {
  return {
    color,
    rings: [-1, 1].map((sign) => [
      [x + (sign * length) / 2, y, z],
      [0, radius, 0],
      [0, 0, radius],
    ]),
  };
}
function plate(center: Point3, width: number, r: number) {
  return [
    cylinder(center, width, r, "#1e312d"),
    cylinder(center, width + 1, r * 0.81, "#405851"),
    cylinder(center, width + 2, r * 0.42, "#253b34"),
    cylinder(center, width + 3, r * 0.2, "#a2aea6"),
  ];
}

function barbell(bar: Point3, left: Point3, right: Point3): Solid[] {
  return [
    cylinder(bar, 332, 3.5, "#72817b"),
    ...plate(left, 10, 31),
    ...plate(right, 10, 31),
  ].map((part) => ({ ...part, group: "barbell" }));
}

export function buildSolids(
  f: Figure,
  dynamics?: BicepsDynamics | SquatDynamics,
): Solid[] {
  const { woman } = f;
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
  if ("pose" in f) {
    const { left, right, center, pitch, bar } = f.pose;
    const motion = dynamics && "glutes" in dynamics ? dynamics : undefined;
    const trunk = torso(center, pitch, woman);
    const pelvis = trunk.find((s) => s.group === "waist");
    if (motion && pelvis) pelvis.rings = gluteSections(pelvis.rings, motion);
    return [
      ...trunk,
      ...limbs(left, woman, -1, true, "grip", motion),
      ...limbs(right, woman, 1, true, "grip", motion),
      ...barbell(bar, left.plate, right.plate),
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
