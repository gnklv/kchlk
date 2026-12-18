import type { seatedCalfPose } from "../library/seatedPlateLoadedCalfRaise/motion";
import { torso } from "./torso";
import { limbs } from "./limbs";
import { rail, axle } from "./machineParts";
import { plate } from "./handWeight";
import type { Solid } from "./surface";

export function seatedCalfSolids(
  pose: ReturnType<typeof seatedCalfPose>,
  woman: boolean,
): Solid[] {
  const { left, right, pitch, center, step, angle, progress, padY, padZ } =
    pose;
  const support = { shoeAngle: angle, calfProgress: progress };
  const rubber = "var(--rubber)",
    pad = "var(--plate)",
    steel = "var(--steel)";
  const floor = -146,
    guide = 155;
  return [
    axle([0, floor, -26], 110, 6, rubber),
    axle([0, floor, guide], 130, 6, rubber),
    rail(0, [0, floor, -26], [0, floor, guide], 7),
    rail(0, [0, floor, 5], [0, -32, 5], 9),
    {
      color: pad,
      rings: [-38, -35, -26, -23].map((y) => [
        [0, y, 3],
        [42, 0, 0],
        [0, 0, 41],
      ]),
    },
    rail(0, [0, floor, step[2]], step, 7),
    axle([0, step[1] - 3, step[2]], 120, 3, rubber),
    rail(0, [0, floor, guide], [0, 64, guide], 5),
    rail(0, [0, padY + 10, guide], [0, padY + 10, padZ], 6),
    axle([0, padY + 10, guide], 117, 5, steel),
    ...[-50, 50].flatMap((x) => plate([x, padY + 10, guide], 10, 27)),
    axle([0, padY + 10, padZ], 115, 10, pad),
    rail(0, [0, padY + 10, padZ], [0, padY + 35, padZ], 5),
    axle([0, padY + 35, padZ], 118, 4, rubber),
    ...torso(center, pitch, woman),
    ...limbs(left, woman, -1, true, "grip", undefined, support),
    ...limbs(right, woman, 1, true, "grip", undefined, support),
  ];
}
