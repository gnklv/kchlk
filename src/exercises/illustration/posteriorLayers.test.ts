import { expect, it } from "vitest";
import { movements } from "../domain/movements";
import { getFigureProportions } from "../domain/proportions";
import { buildSolids } from "./model";
import { muscleLayers } from "./scene";

it.each([true, false])(
  "isolates the posterior thigh and calf layers, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    function layers(
      id: "standingMachineCalfRaise" | "lyingMachineLegCurl",
      deep: boolean,
    ) {
      const movement = movements[id];
      const frame = movement.frame(movement.repetition.sample(0.25), shape);
      const body = { ...frame.pose, woman };
      const figure = {
        ...body,
        solids: buildSolids(body),
        progress: frame.progress,
        marker: frame.marker,
        path: [],
        muscle: true,
        trail: false,
        closeUp: false,
      };
      const camera =
        id === "standingMachineCalfRaise"
          ? { azimuthDeg: 180, elevationDeg: 0 }
          : { azimuthDeg: 90, elevationDeg: 55 };
      return muscleLayers(figure, camera, deep, new Map())
        .map((l) => l.key)
        .sort();
    }
    const both = (...names: string[]) =>
      names.flatMap((n) => [n + "1", n + "-1"]).sort();
    expect(layers("standingMachineCalfRaise", false)).toEqual(
      both("gastrocnemius-lateral", "gastrocnemius-medial"),
    );
    expect(layers("standingMachineCalfRaise", true)).toEqual(both("soleus"));
    expect(layers("lyingMachineLegCurl", false)).toEqual(
      both("biceps-femoris", "semitendinosus"),
    );
    expect(layers("lyingMachineLegCurl", true)).toEqual(
      both("biceps-femoris", "semimembranosus"),
    );
  },
);
