import type hinge from "../library/dumbbellRomanianDeadlift/motion";
import type curl from "../library/inclineDumbbellBicepsCurl/motion";
import { createTorso } from "../domain/body";
import { getBicepsDynamics } from "../domain/bicepsDynamics";
import { uprightBench } from "../equipment/dimensions";
import { floorY } from "../families/barbellHinge";
import { handWeight } from "./handWeight";
import { limbs } from "./limbs";
import { torso } from "./torso";
import { gluteSections, hipExtensionShape } from "./lowerBodyShape";
import { uprightSeat } from "./bench";
import { rail } from "./machineParts";
import type { Solid } from "./surface";

export function dumbbellHingeSolids(
  pose: ReturnType<typeof hinge.pose>["dumbbellHinge"],
  woman: boolean,
): Solid[] {
  const { center, pitch, left, right } = pose;
  const trunk = torso(center, pitch, woman, "deadlift");
  const shape = hipExtensionShape(pose);
  const pelvis = trunk.find((part) => part.group === "waist")!;
  pelvis.rings = gluteSections(pelvis.rings, shape);
  return [
    ...trunk,
    ...limbs(left, woman, -1, true, "grip", shape, { floorY }),
    ...limbs(right, woman, 1, true, "grip", shape, { floorY }),
    ...handWeight(left),
    ...handWeight(right),
  ];
}

export function inclineCurlSolids(
  pose: ReturnType<typeof curl.pose>["inclineCurl"],
  woman: boolean,
): Solid[] {
  const { center, pitch, left, right, progress } = pose;
  const frame = createTorso(center, pitch, 0);
  const { floorY, backZ } = uprightBench;
  const bench = uprightSeat();
  // Replace the upright back pad and its support with inclined counterparts.
  bench[1] = {
    color: "var(--plate)",
    rings: [-6, 0, 70, 126, 149, 155].map((y) => [
      frame.point(0, y, backZ - 9),
      [y > 149 ? 24 : 30, 0, 0],
      frame.direction(0, 0, 9),
    ]),
  };
  bench[3] = rail(0, [0, floorY + 5, -48], frame.point(0, 100, backZ - 18), 7);
  const shape = getBicepsDynamics({ ...right, progress }, false);
  return [
    ...bench,
    ...torso(center, pitch, woman, "supine"),
    ...limbs(left, woman, -1, false, "grip", shape, { floorY }),
    ...limbs(right, woman, 1, false, "grip", shape, { floorY }),
    ...handWeight(left),
    ...handWeight(right),
  ];
}
