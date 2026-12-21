import { solveJoint } from "../../domain/geometry";
import { createTorso } from "../../domain/body";
import { legPressPose } from "../inclineSledLegPress/motion";
import {
  bent,
  both,
  curl,
  leg,
  offset,
  rad,
  reach,
  sitting,
  type Routine,
  type P,
} from "./rig";
export const lower: Routine = (id, t, shape) => {
  switch (id) {
    case "seatedMachineHipAbduction":
    case "seatedMachineHipAdduction": {
      const open = id === "seatedMachineHipAbduction" ? t : 1 - t;
      return {
        center: sitting,
        pitch: -0.1,
        focus: id === "seatedMachineHipAbduction" ? "abduct" : "adduct",
        anchors: both("hip"),
        legs: (s, h) => {
          const theta = (5 + 38 * open) * rad;
          const knee = offset(
            h,
            s * 101 * Math.sin(theta),
            0,
            101 * Math.cos(theta),
          );
          return { hip: h, knee, ankle: offset(knee, 0, -96, 0), shoeAngle: 0 };
        },
        arms: (s, a) => reach(a, [s * 68, -11, 0], [s * 0.25, 0, -1]),
        track: (r) => r.knee,
      };
    }
    case "standingCableHipExtension":
      return {
        center: [0, -8, 0],
        pitch: 0.36,
        focus: "glute",
        anchors: [["left", "ankle"], ...both("grip")],
        legs: (s, h) =>
          s === 1
            ? bent(h, 4 - 38 * t, -20 - 30 * t, -0.45)
            : leg(h, [-32, -195, 0]),
        arms: (s, a) => reach(a, [s * 47, 100, 158], [s * 0.4, -1, -0.3]),
        track: (r) => r.ankle,
      };
    case "barbellFrontSquat":
    case "smithSquat": {
      const front = id === "barbellFrontSquat";
      const pitch = (front ? 0.06 : 0) + t * (front ? 0.38 : 0.22);
      const center: P = [0, -3 - 105 * t, -(front ? 57 : 23) * t];
      return {
        center,
        pitch,
        focus: "squat",
        legs: (s, h) =>
          leg(h, [s * 48, -195, front ? 0 : 31], [s * 0.35, 0, 1]),
        arms: (s, a) => {
          if (!front)
            return reach(
              a,
              [s * 90, center[1] + 115, -26],
              [s * 0.35, -1, -0.35],
            );
          const grip = offset(a, s * 21, 13, 20);
          const elbow = offset(
            a,
            -s * 10,
            -4,
            Math.sqrt(64 ** 2 - 10 ** 2 - 4 ** 2),
          );
          const wrist = solveJoint(elbow, grip, 59, 14, [s * 0.65, -1, 0.2]);
          return { grip, elbow, wrist, axis: [1, 0, 0] };
        },
      };
    }
    case "dumbbellForwardLunge": {
      const stride = Math.min(1, t / 0.55),
        down = Math.max(0, (t - 0.42) / 0.58);
      const angle = -0.86 * down,
        c = Math.cos(angle),
        sn = Math.sin(angle);
      const ease = stride * stride * (3 - 2 * stride);
      return {
        center: [0, -4 - 19 * ease - 72 * down, 72 * ease],
        pitch: 0.16 * t,
        focus: "squat",
        anchors: [["left", "ankle"]],
        legs: (s, h) =>
          leg(
            h,
            [
              s * 37,
              s > 0
                ? -195 + 24 * Math.sin(Math.PI * stride)
                : -212 + 17 * c - 39.6 * sn,
              s > 0 ? 148 * ease : 39.6 * (1 - c) - 17 * sn,
            ],
            [s * 0.16, 0, 1],
            s < 0 ? angle : 0,
          ),
        track: (r) => r.knee,
      };
    }
    case "dumbbellStepUp":
      return {
        center: [0, -20 + 91 * t, 77 * t],
        pitch: 0.38 * (1 - t),
        focus: "squat",
        anchors: [["right", "ankle"]],
        legs: (s, h) =>
          leg(
            h,
            [
              s * 39,
              s > 0 ? -122 : -195 + 106 * t + 17 * Math.sin(Math.PI * t),
              s > 0 ? 89 : -73 + 121 * t,
            ],
            [s * 0.18, 0, 1],
          ),
        track: (r) => r.hip,
      };
    case "sumoBarbellDeadlift": {
      const center: P = [0, -93 + 66 * t, -61 + 61 * t],
        pitch = 0.86 - 0.82 * t;
      return {
        center,
        pitch,
        focus: "sumo",
        legs: (s, h) => leg(h, [s * 101, -195, 0], [s * 0.65, 0, 1]),
        arms: (s, a) => {
          const dx = 34 - Math.abs(a[0]),
            dz = 47 - a[2];
          return reach(
            a,
            [s * 34, a[1] - Math.sqrt(136.85 ** 2 - dx * dx - dz * dz), 47],
            [0, 0, -1],
          );
        },
      };
    }
    case "bodyweightHipExtension":
      return {
        center: sitting,
        pitch: 1.86 - 1.08 * t,
        focus: "hinge",
        legs: (_, h) => bent(h, -45, -45, -0.77),
        arms: (_, a) =>
          curl(a, -32 - (1.86 - 1.08 * t) / rad, 100 - (1.86 - 1.08 * t) / rad),
        track: (r) => r.shoulder,
      };
    case "cablePullThrough":
    case "singleLegDumbbellRomanianDeadlift": {
      const single = id === "singleLegDumbbellRomanianDeadlift",
        f = single ? t : 1 - t;
      return {
        center: [0, -5 - (single ? 9 : 25) * f, -(single ? 27 : 65) * f],
        pitch: 0.05 + f * 1.17,
        focus: "hinge",
        anchors: single ? [["right", "ankle"]] : both("ankle"),
        legs: (s, h) =>
          single && s < 0
            ? bent(h, -70 * f, -30 - 46 * f, -0.08 - 1.18 * f)
            : leg(h, [s * (single ? 28 : 57), -195, 0]),
        arms: (s, a) =>
          single
            ? reach(a, offset(a, s * 6, -136, 3), [0, 0, -1], [0, 0, 1])
            : reach(
                a,
                [s * 14, a[1] - 122, a[2] + 37 - 79 * f],
                [s * 0.4, 0, -1],
                [0, 0, 1],
              ),
      };
    }
    case "reverseCrunch": {
      // Pivot at the shoulder line while the knees travel towards the chest.
      const tilt = 0.26 * t;
      const pitch = -Math.PI / 2 - tilt;
      return {
        center: [0, 108 * Math.sin(tilt), 108 * (Math.cos(tilt) - 1)],
        pitch,
        focus: "abs",
        anchors: both("grip"),
        legs: (_, h) => bent(h, 171 + 58 * t, 81 + 58 * t, (74 + 58 * t) * rad),
        arms: (s, a) => reach(a, [s * 74, -27, 19], [s, -0.52, 0]),
        track: (r) => r.knee,
      };
    }
    case "kneelingCableCrunch": {
      const pitch = 0.21 + 0.97 * t;
      const frame = createTorso(sitting, pitch, shape.shoulderOffset);
      return {
        center: sitting,
        pitch,
        focus: "abs",
        legs: (_, h) => bent(h, 0, -90, -1.57),
        arms: (s, a) =>
          reach(
            a,
            frame.point(s * 39, 149, 29),
            frame.direction(0.24 * s, -1, 1),
            frame.direction(0, 1, 0),
          ),
        track: (r) => r.shoulder,
      };
    }
    case "standingDumbbellCalfRaise": {
      const theta = 0.44 * t;
      const y = 31 * Math.sin(theta) + 17 * (Math.cos(theta) - 1);
      return {
        center: [0, y, 0],
        pitch: 0,
        focus: "calf",
        anchors: both("ankle"),
        legs: (s, h) =>
          leg(
            h,
            [
              s * 38,
              -195 + y,
              31 * (1 - Math.cos(theta)) + 17 * Math.sin(theta),
            ],
            [s * 0.17, 0, 1],
            -theta,
          ),
        track: (r) => r.ankle,
      };
    }
    case "sledCalfPress":
    case "singleLegSledPress": {
      const calf = id === "sledCalfPress";
      const base = legPressPose(calf ? 0.04 : t, shape);
      return {
        center: sitting,
        pitch: base.pitch,
        focus: calf ? "calf" : "squat",
        anchors: both("grip"),
        arms: (s, a) => reach(a, [s * 57, 0, 9], [s * 0.3, -1, 0]),
        legs: (s, h) => {
          if (!calf && s < 0) return leg(h, [-65, -42, 95], [0, 1, 0]);
          const half = s < 0 ? base.left : base.right;
          return { ...half, shoeAngle: base.shoeAngle - (calf ? 0.47 * t : 0) };
        },
        track: (r) =>
          calf
            ? offset(
                r.ankle,
                0,
                31 * Math.sin(r.shoeAngle) - 17 * Math.cos(r.shoeAngle),
                31 * Math.cos(r.shoeAngle) + 17 * Math.sin(r.shoeAngle),
              )
            : r.ankle,
      };
    }
    default:
      throw new Error("Unknown lower movement " + id);
  }
};
