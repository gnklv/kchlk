import { lengths, type Side } from "../domain/body";
import type { Point3 } from "../domain/geometry";
export function squatStance(
  progress: number,
  hipOffset: number,
  kneeTravel: number,
) {
  const ankleX = 49,
    ankleY = -193;
  const kneeX = 45 + 15 * progress;
  const kneeZ = 5 + kneeTravel * progress * (1.48 - 0.48 * progress);
  const kneeY =
    ankleY + Math.sqrt(lengths.shin ** 2 - (kneeX - ankleX) ** 2 - kneeZ ** 2);
  const thighAngle = ((4 + 87 * progress) * Math.PI) / 180;
  const thighReach = Math.sqrt(lengths.thigh ** 2 - (kneeX - hipOffset) ** 2);
  const hipY = kneeY + thighReach * Math.cos(thighAngle);
  const hipZ = kneeZ - thighReach * Math.sin(thighAngle);
  const center: Point3 = [0, hipY, hipZ];
  function leg(sign: Side) {
    const ankle: Point3 = [sign * ankleX, ankleY, 0];
    const knee: Point3 = [sign * kneeX, kneeY, kneeZ];
    const hip: Point3 = [sign * hipOffset, hipY, hipZ];
    return { hip, knee, ankle };
  }
  return { center, leg };
}
