import type { assistedPose } from "../library/assistedNeutralPullUp/motion";
import { limbs } from "./limbs";
import { torso } from "./torso";
import { rail, axle } from "./machineParts";
import type { Solid } from "./surface";
export function assistedPullUpSolids(
  pose: ReturnType<typeof assistedPose>,
  woman: boolean,
): Solid[] {
  const {
    padY,
    counterY,
    handleY: y,
    halfGrip,
    center,
    pitch,
    left,
    right,
  } = pose;
  const steel = "var(--steel)",
    rubber = "var(--rubber)";
  const parts: Solid[] = [
    {
      color: "var(--plate)",
      rings: [-35, -30, 20, 25].map((z, i) => [
        [0, padY - 8, z],
        [i === 0 || i === 3 ? 45 : 51, 0, 0],
        [0, 8, 0],
      ]),
    },
    rail(0, [0, padY - 14, 0], [0, padY - 14, 75], 6),
    axle([0, padY - 14, 75], 110, 8, steel),
    axle([0, y, 87], 12, 13, rubber),
    { ...rail(0, [0, padY - 14, 74], [0, y, 74], 1.4), color: rubber },
    { ...rail(0, [0, counterY + 36, 100], [0, y, 100], 1.4), color: rubber },
    axle([0, y, 75], 118, 5, steel),
    axle([0, -182, 100], 146, 6, rubber),
    axle([0, y, 100], 48, 4, steel),
  ];
  for (const sign of [-1, 1]) {
    const x = sign * halfGrip;
    parts.push(
      rail(x, [x, y, -22], [x, y, 75], 4),
      { ...rail(x, [x, y, -20], [x, y, 21], 5), color: rubber },
      rail(x, [x, -182, 75], [x, y, 75], 6),
      rail(x, [x, -182, -72], [x, -182, 108], 6),
      rail(sign * 19, [0, -182, 100], [0, y, 100], 2),
    );
  }
  for (let i = 0; i < 5; i++)
    parts.push(axle([0, counterY + i * 9, 100], 54, 4, "var(--plate)"));
  const support = { shoeAngle: -1.84 };
  return [
    ...parts,
    ...torso(center, pitch, woman),
    ...limbs(left, woman, -1, false, "overhead", undefined, support),
    ...limbs(right, woman, 1, false, "overhead", undefined, support),
  ];
}
