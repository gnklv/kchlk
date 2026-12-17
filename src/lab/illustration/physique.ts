import type { Point3 } from "../../exercises/domain/geometry";
import type { Solid, Ring } from "./surface";
import { standingSolids } from "./standing";

export type Physique = { upper: number; waist: number; lower: number };
export type StandingFigure = {
  woman: boolean;
  physique: Physique;
  trail: false;
};
export const baseline: Physique = { upper: 0, waist: 0, lower: 0 };
export const athletic: Physique = { upper: 1, waist: 1, lower: 1 };

// Smooth falloff around a landmark in the neutral stance, in model units.
function influence(y: number, peak: number, radius: number) {
  const t = Math.max(0, 1 - Math.abs(y - peak) / radius);
  return t * t * (3 - 2 * t);
}
function scale(axis: Point3, factor: number): Point3 {
  return [axis[0] * factor, axis[1] * factor, axis[2] * factor];
}

export function standingBody({ woman, physique }: StandingFigure): Solid[] {
  const { upper, waist, lower } = physique;
  function shape(group: string, [center, width, depth]: Ring): Ring {
    const [x, y, z] = center;
    const taper = waist * influence(y, 42, 34);
    if (group === "torso" || group === "top" || group === "waist") {
      const chest = upper * influence(y, 94, 48);
      const hip = lower * influence(y, -9, 36);
      const rear =
        group === "waist"
          ? lower * influence(y, 2, 27) * (woman ? 0.7 : 0.6)
          : 0;
      // Round the side of the shorts into the upper thigh.
      const contour =
        group === "waist"
          ? lower * (0.04 * influence(y, -14, 18) - 0.02 * influence(y, 3, 17))
          : 0;
      return [
        [x, y, z - rear],
        scale(
          width,
          1 +
            chest * (woman ? 0.05 : 0.11) -
            taper * 0.075 +
            hip * (woman ? 0.032 : 0.012) +
            contour,
        ),
        scale(
          depth,
          1 + chest * (woman ? 0.025 : 0.06) - taper * 0.05 + rear / depth[2],
        ),
      ];
    }
    let amount = 0;
    if (group.startsWith("upper-arm")) {
      amount = upper * (woman ? 0.1 : 0.17) * influence(y, 96, 54);
      const spread = upper * (woman ? 0.035 : 0.065) * influence(y, 105, 62);
      center = [x * (1 + spread), y, z];
    } else if (group.startsWith("forearm")) {
      amount = upper * (woman ? 0.045 : 0.08) * influence(y, 29, 33);
    } else if (group.startsWith("thigh") || group.startsWith("shorts")) {
      amount = lower * (woman ? 0.085 : 0.095) * influence(y, -33, 64);
    } else if (group.startsWith("shin")) {
      amount = lower * 0.07 * influence(y, -134, 40);
    }
    return [center, scale(width, 1 + amount), scale(depth, 1 + amount)];
  }
  return standingSolids(woman).map((part) => {
    const { group } = part;
    return group
      ? { ...part, rings: part.rings.map((ring) => shape(group, ring)) }
      : part;
  });
}
