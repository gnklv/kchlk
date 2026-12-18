import { expect, it } from "vitest";
import { movements } from "../domain/movements";
import { getFigureProportions } from "../domain/proportions";
import { buildSolids } from "./model";
import { muscleLayers } from "./scene";

it.each([true, false])(
  "isolates working sides and deep muscle layers, woman=%s",
  (woman) => {
    const shape = getFigureProportions(woman);
    function layers(
      id:
        | "standingMachineCalfRaise"
        | "lyingMachineLegCurl"
        | "seatedPlateLoadedCalfRaise"
        | "seatedMachineReverseFly"
        | "standingCableHipAbduction"
        | "singleArmCableLateralRaise",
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
        id !== "lyingMachineLegCurl"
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
    expect(layers("seatedPlateLoadedCalfRaise", true)).toEqual(both("soleus"));
    expect(layers("seatedPlateLoadedCalfRaise", false)).toEqual(
      both("gastrocnemius-lateral", "gastrocnemius-medial"),
    );
    expect(layers("seatedMachineReverseFly", false)).toEqual(
      both("middle-trapezius", "posterior-deltoid"),
    );
    expect(layers("singleArmCableLateralRaise", false)).toEqual([
      "middle-deltoid1",
    ]);
    expect(layers("standingCableHipAbduction", false)).toEqual([
      "gluteus-medius1",
    ]);
    expect(layers("standingCableHipAbduction", true)).toEqual([
      "gluteus-minimus1",
    ]);
    expect(layers("lyingMachineLegCurl", false)).toEqual(
      both("biceps-femoris", "semitendinosus"),
    );
    expect(layers("lyingMachineLegCurl", true)).toEqual(
      both("biceps-femoris", "semimembranosus"),
    );
  },
);
