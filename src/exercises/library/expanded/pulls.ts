import { pullBend } from "../../domain/body";
import { lever } from "./lever";
import {
  along,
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
} from "./rig";
export const pulls: Routine = (id, t, shape) => {
  switch (id) {
    case "bentOverDumbbellRow":
    case "chestSupportedTBarRow": {
      const supported = id === "chestSupportedTBarRow";
      return {
        center: supported ? [0, -34, -35] : [0, -17, -43],
        pitch: supported ? 0.97 : 1.08,
        focus: "row",
        girdle: [11, 10 - 17 * t],
        arms: (s, a) =>
          reach(
            a,
            offset(a, s * (16 + 8 * t), -133 + 78 * t, -7 - 30 * t),
            [s * 0.4, 0, -1],
            zAxis,
          ),
        legs: (s, h) => leg(h, [s * 43, -195, 0]),
      };
    }
    case "seatedMachineRow":
    case "wideGripCableRow": {
      const wide = id === "wideGripCableRow";
      return {
        center: sitting,
        pitch: wide ? 0.07 - 0.16 * t : 0.03,
        focus: "row",
        girdle: [11, 11 - 19 * t],
        legs: wide
          ? (s, h) => leg(h, [s * 40, -31, 183], [0, 1, 0], 1.38)
          : seated,
        arms: (s, a) =>
          reach(
            a,
            wide
              ? [s * 86, 85, 143 - 96 * t]
              : lever("seatedMachineRow", s, t).grip,
            [s * (wide ? 1 : 0.48), -1, -0.7],
            wide ? [1, 0, 0] : [0, 1, 0],
          ),
      };
    }
    case "neutralGripLatPulldown":
    case "supinatedLatPulldown": {
      const neutral = id === "neutralGripLatPulldown";
      return {
        center: sitting,
        pitch: -0.055 - 0.155 * t,
        legs: seated,
        focus: "pull",
        girdle: [3 + 10 * t, 6 - 10 * t],
        arms: (s, a) => {
          const g = [
            s * (neutral ? 20 : 39),
            238 - 132 * t,
            43 - 19 * t,
          ] as const;
          return reach(
            a,
            g,
            pullBend(a, g, s, neutral ? 0.35 : 0.21),
            neutral ? zAxis : [1, 0, 0],
          );
        },
      };
    }
    case "chinUp":
    case "neutralGripPullUp":
    case "weightedPronatedPullUp":
    case "hangingKneeRaise": {
      const knee = id === "hangingKneeRaise",
        neutral = id === "neutralGripPullUp";
      const width =
        id === "weightedPronatedPullUp"
          ? shape.shoulderOffset * 1.32
          : neutral
            ? 48
            : 36;
      const lift = knee ? 0 : t;
      return {
        center: [0, -30 + 114 * lift + 6 * (knee ? t : 0), -10 - 9 * lift],
        pitch: -0.055 - 0.14 * (knee ? t : lift),
        focus: knee ? "abs" : "pull",
        anchors: both("grip"),
        girdle: [4 + 8 * lift, 4 - 6 * lift],
        arms: (s, a) => {
          const g = [s * width, 217, 0] as const;
          return reach(
            a,
            g,
            pullBend(
              a,
              g,
              s,
              id === "weightedPronatedPullUp" ? 1.65 : neutral ? 0.42 : 0.2,
            ),
            neutral ? zAxis : [1, 0, 0],
          );
        },
        legs: (_, h) =>
          knee
            ? bent(h, 6 + 109 * t, -14 + 40 * t, -0.55)
            : bent(h, 6, -19, -0.56),
        track: (r) => (knee ? r.knee : r.shoulder),
      };
    }
    case "ropeFacePull":
      return {
        center: [0, -5, 0],
        pitch: -0.16,
        focus: "reverse",
        girdle: [11, 9 - 16 * t],
        arms: (s, a) =>
          reach(
            a,
            [s * (18 + 65 * t), 117 + 34 * t, 118 - 109 * t],
            [s, -0.25, -0.6],
            [0, 1, 0],
          ),
      };
    case "bentOverDumbbellReverseFly":
    case "dumbbellFrontRaise": {
      const front = id === "dumbbellFrontRaise";
      return {
        center: front ? sitting : [0, -17, -43],
        pitch: front ? 0 : 1.18,
        focus: front ? "front" : "reverse",
        girdle: [11 - 5 * t, 4 - 7 * t],
        arms: (s, a) => {
          const theta = (9 + 77 * t) * rad;
          const dir = (v: number) =>
            front
              ? ([s * 0.09, -Math.cos(v), Math.sin(v)] as const)
              : ([s * Math.sin(v), -Math.cos(v), 0.16] as const);
          const elbow = along(a, dir(theta), 64);
          return {
            elbow,
            grip: along(elbow, dir(theta + (front ? 0.19 : -0.23)), 73),
            axis: front ? [1, 0, 0] : zAxis,
          };
        },
      };
    }
    case "dumbbellShrug":
      return {
        center: sitting,
        pitch: 0,
        focus: "shrug",
        girdle: [11 - 18 * t, 1],
      };
    default:
      throw new Error("Unknown pull " + id);
  }
};
