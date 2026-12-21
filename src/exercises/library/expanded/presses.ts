import { lever } from "./lever";
import {
  bent,
  both,
  leg,
  offset,
  rad,
  reach,
  seated,
  sitting,
  zAxis,
  type Routine,
  type P,
} from "./rig";
export const presses: Routine = (id, t, shape) => {
  switch (id) {
    case "pushUp": {
      // The toes are the pivot. The palms stay below the starting shoulders.
      const pitch = Math.acos((102 - 89 * t) / 305),
        center: P = [
          0,
          40 + 197 * Math.cos(pitch),
          197 * Math.sin(pitch) - 150,
        ];
      return {
        center,
        pitch,
        focus: "press",
        legs: (_, h) => bent(h, -pitch / rad, -pitch / rad, -Math.PI / 2),
        arms: (s, a) => reach(a, [s * 73, 10, 137], [s * 0.58, 0, -1], zAxis),
        anchors: [...both("ankle"), ...both("grip")],
        track: (r) => r.shoulder,
      };
    }
    case "closeGripBarbellBenchPress":
    case "dumbbellFloorPress":
    case "smithBenchPress":
    case "inclineSmithBenchPress": {
      const incline = id === "inclineSmithBenchPress",
        floor = id === "dumbbellFloorPress",
        close = id === "closeGripBarbellBenchPress";
      const pitch = incline ? -60 * rad : -Math.PI / 2;
      const width = shape.shoulderOffset + (close ? 6 : 48);
      const barZ = incline ? -60 : close ? -105 + 34 * t : -81;
      const minHeight = floor
        ? 56
        : shape.benchChestDepth + 4 + (incline ? 45 : 0);
      const top = incline ? 176 : 121;
      return {
        center: sitting,
        pitch,
        focus: "press",
        legs: (s, h) =>
          leg(
            h,
            [s * 49, floor ? -17 : -91, floor ? 149 : 119],
            [s * 0.22, 1, 0.1],
          ),
        arms: (s, a) =>
          reach(
            a,
            [
              s * (floor ? 36 + 47 * t : width),
              top + (minHeight - top) * t,
              barZ,
            ],
            [s * (close ? 0.25 : 1), 0, close ? 1 : 0.72],
          ),
      };
    }
    case "standingBarbellOverheadPress":
      return {
        center: sitting,
        pitch: -0.12 * (1 - t),
        focus: "shoulders",
        girdle: [10 - 11 * t, 3],
        arms: (s, a) =>
          reach(
            a,
            [s * 60, 121 + 132 * t, 44 - 43 * t * t],
            [s * 0.55, -1, 0.76],
          ),
      };
    case "seatedMachineChestPress":
    case "seatedMachineShoulderPress":
    case "plateLoadedInclineChestPress":
    case "plateLoadedShoulderPress": {
      const overhead =
          id === "seatedMachineShoulderPress" ||
          id === "plateLoadedShoulderPress",
        incline = id === "plateLoadedInclineChestPress";
      return {
        center: sitting,
        pitch: incline ? -0.51 : -0.08,
        focus: overhead ? "shoulders" : "press",
        legs: seated,
        girdle: overhead ? [10 - 10 * t, 4] : [11, 6 * t],
        arms: (s, a) =>
          overhead
            ? reach(a, lever(id, s, t).grip, [s, -1, 0.22])
            : reach(a, lever(id, s, t).grip, [s, -0.65, -0.4]),
      };
    }
    case "standingCableChestFly": {
      return {
        center: [0, -9, 0],
        pitch: 0.15,
        focus: "fly",
        legs: (s, h) => leg(h, [s * 43, -195, s * 48]),
        arms: (s, a) => {
          const theta = (5 + 75 * t) * rad;
          const elbow = offset(
            a,
            s * 64 * Math.cos(theta),
            0,
            64 * Math.sin(theta),
          );
          const phi = theta + 0.62;
          return {
            elbow,
            grip: offset(elbow, s * 73 * Math.cos(phi), 0, 73 * Math.sin(phi)),
            axis: [0, 1, 0],
          };
        },
      };
    }
    case "halfKneelingSingleArmCablePress":
      return {
        center: [0, -82, 0],
        pitch: 0.04,
        focus: "press",
        legs: (s, h) =>
          s === 1 ? bent(h, 0, -90, -Math.PI / 2) : bent(h, 90, 0),
        arms: (s, a) =>
          s === 1
            ? reach(
                a,
                [55 - 23 * t, 16 + 10 * t, 49 + 86 * t],
                [1, -1, -0.5],
                [0, 1, 0],
              )
            : reach(a, [-28, -12, 52], [-1, -1, -0.5]),
      };
    case "parallelBarDip":
    case "assistedParallelBarDip":
    case "weightedParallelBarDip": {
      const assisted = id === "assistedParallelBarDip";
      return {
        center: [0, 21 - 70 * t, -14],
        pitch: 0.12 + 0.16 * t,
        focus: "press",
        anchors: both("grip"),
        legs: (_, h) => bent(h, assisted ? 0 : 9, assisted ? -90 : -52, -1.1),
        arms: (s, a) => reach(a, [s * 64, 0, 0], [s * 0.23, -0.25, -1], zAxis),
        track: (r) => r.shoulder,
      };
    }
    default:
      throw new Error("Unknown press " + id);
  }
};
