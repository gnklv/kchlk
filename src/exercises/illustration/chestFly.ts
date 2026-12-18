import type { chestFlyPose } from "../families/chestFly";
import type { Point3 } from "../domain/geometry";
import { benchFloorZ, uprightBench } from "../equipment/dimensions";
import { handleRing } from "./handle";
import { handWeight } from "./handWeight";
import { pressBench, uprightSeat } from "./bench";
import { axle, rail } from "./machineParts";
import { torso } from "./torso";
import { limbs } from "./limbs";
import type { Solid } from "./surface";
type Fly = ReturnType<typeof chestFlyPose>;

export function pairedLevers(
  { left, right }: Pick<Fly, "left" | "right">,
  top: number,
): Solid[] {
  const steel = "var(--steel)";
  return [left, right].flatMap(({ shoulder, handle }) => {
    const x = shoulder[0];
    const [hx, hy, hz] = handle;
    const length = Math.hypot(hx - x, hz);
    const direction: Point3 = [(hx - x) / length, 0, hz / length];
    const lever = handleRing([x, top, 0], direction);
    const pivot = handleRing([x, top, 0], [0, 1, 0]);
    const post = handleRing(handle, [0, 1, 0]);
    return [
      { color: steel, rings: [lever(0, 4), lever(length, 4)] },
      { color: "var(--plate)", rings: [pivot(-7, 9), pivot(7, 9)] },
      { color: steel, rings: [post(-22, 3), post(top - hy + 3, 3)] },
      { color: "var(--rubber)", rings: [post(-21, 4), post(21, 4)] },
    ];
  });
}
function station({ left, right }: Fly): Solid[] {
  const top = 220;
  const rear = uprightBench.backZ - 20;
  const steel = "var(--steel)";
  const span = right.shoulder[0];
  return [
    ...uprightSeat(),
    rail(0, [0, 102, rear], [0, top, rear], 6),
    rail(0, [0, top, rear], [0, top, 0], 6),
    axle([0, top, 0], span * 2, 6, steel),
    ...pairedLevers({ left, right }, top),
  ];
}
export function chestFlySolids(pose: Fly, woman: boolean): Solid[] {
  const { kind, left, right, center, pitch } = pose;
  const flat = kind === "flat";
  const support = flat ? benchFloorZ : { floorY: uprightBench.floorY };
  return [
    ...(flat ? pressBench(pitch) : station(pose)),
    ...torso(center, pitch, woman, flat ? "supine" : "default"),
    ...limbs(left, woman, -1, false, "grip", undefined, support),
    ...limbs(right, woman, 1, false, "grip", undefined, support),
    ...(flat ? [...handWeight(left), ...handWeight(right)] : []),
  ];
}
