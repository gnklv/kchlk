import type movement from "../library/seatedMachineReverseFly/motion";
import { uprightBench } from "../equipment/dimensions";
import { torso } from "./torso";
import { limbs } from "./limbs";
import { rail, axle } from "./machineParts";
import { pairedLevers } from "./chestFly";
import type { Solid } from "./surface";

export function reverseFlySolids(
  pose: ReturnType<typeof movement.pose>["reverseFly"],
  woman: boolean,
): Solid[] {
  const { center, pitch, left, right } = pose;
  const trunk = torso(center, pitch, woman);
  const chest = trunk.find((p) => p.group === (woman ? "top" : "torso"))!;
  const chestZ = Math.max(...chest.rings.map(([c, , d]) => c[2] + d[2]));
  const support = { floorY: uprightBench.floorY };
  const floor = support.floorY + 5,
    top = 220;
  const steel = "var(--steel)",
    pad = "var(--plate)",
    rubber = "var(--rubber)";
  const front = chestZ + 21;
  return [
    axle([0, floor, -31], 110, 5, rubber),
    axle([0, floor, front], 110, 5, rubber),
    rail(0, [0, floor, -31], [0, floor, front], 6),
    rail(0, [0, floor, 5], [0, -32, 5], 8),
    {
      color: pad,
      rings: [-38, -35, -26, -23].map((y) => [
        [0, y, 3],
        [42, 0, 0],
        [0, 0, 41],
      ]),
    },
    {
      color: pad,
      group: "chest-pad",
      rings: [48, 51, 97, 100].map((y) => [
        [0, y, chestZ + 8],
        [24, 0, 0],
        [0, 0, 8],
      ]),
    },
    rail(0, [0, floor, front], [0, top, front], 6),
    rail(0, [0, top, front], [0, top, 0], 6),
    axle([0, top, 0], right.shoulder[0] * 2, 6, steel),
    ...pairedLevers(pose, top),
    ...trunk,
    ...limbs(left, woman, -1, false, "grip", undefined, support),
    ...limbs(right, woman, 1, false, "grip", undefined, support),
  ];
}
