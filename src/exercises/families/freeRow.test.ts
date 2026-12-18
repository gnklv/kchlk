import { expect, it } from "vitest";

import { getFigureProportions } from "../domain/proportions";
import { buildSolids } from "../illustration/model";
import { projectPullMuscles } from "../illustration/cableMuscles";
import { movements } from "../domain/movements";

it.each([
  "singleArmDumbbellRow",
  "chestSupportedDumbbellRow",
  "bentOverBarbellRow",
] as const)("highlights only pulling sides for %s", (id) => {
  for (const woman of [false, true]) {
    const frame = movements[id].pose(0.7, getFigureProportions(woman));
    const parts = buildSolids({ ...frame, woman });
    const layers = projectPullMuscles(
      frame.freeRow,
      { azimuthDeg: 180, elevationDeg: 25 },
      parts,
    );
    const sides = id === "singleArmDumbbellRow" ? [1] : [-1, 1];
    expect(layers.map((l) => l.key)).toEqual(
      sides.flatMap((sign) => [
        "latissimus-dorsi" + sign,
        "middle-trapezius" + sign,
      ]),
    );
  }
});
