import type { Point3 } from "../domain/geometry";
import { kneeMachine } from "./legStation";
import { axle, rail } from "./machineParts";
import type { Solid } from "./surface";

export function seatedCurlStation(pose: {
  pivot: Point3;
  roller: Point3;
}): Solid[] {
  // A fixed thigh restraint sits just proximal to the knee axis.
  const restraint: Point3 = [0, 27, pose.pivot[2] - 32];
  return [
    ...kneeMachine(pose),
    rail(-68, pose.pivot, restraint, 5),
    axle([-7, restraint[1], restraint[2]], 130, 4, "var(--steel)"),
    axle(restraint, 112, 10, "var(--plate)"),
  ];
}
