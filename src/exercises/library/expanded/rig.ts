import {
  lengths,
  createTorso,
  armToGrip,
  pullShoulder,
  type Side,
} from "../../domain/body";
import { solveJoint, type Point3 as P } from "../../domain/geometry";
import type { getFigureProportions } from "../../domain/proportions";
import type { expansion } from "../expansion";
export type Id = keyof typeof expansion;
export type Shape = ReturnType<typeof getFigureProportions>;
export type { P, Side };
export const rad = Math.PI / 180;
export const xAxis: P = [1, 0, 0],
  zAxis: P = [0, 0, 1];
export function offset([x, y, z]: P, a: number, b: number, c: number): P {
  return [x + a, y + b, z + c];
}
export function along(a: P, d: P, length: number): P {
  const k = length / Math.hypot(...d);
  return offset(a, d[0] * k, d[1] * k, d[2] * k);
}
export function polar(a: P, degrees: number, length: number): P {
  return offset(
    a,
    0,
    -length * Math.cos(degrees * rad),
    length * Math.sin(degrees * rad),
  );
}
export function leg(hip: P, ankle: P, bend: P = [0, 0, 1], shoeAngle = 0) {
  return {
    hip,
    knee: solveJoint(hip, ankle, lengths.thigh, lengths.shin, bend),
    ankle,
    shoeAngle,
  };
}
export function bent(hip: P, thigh: number, shin: number, shoeAngle = 0) {
  const knee = polar(hip, thigh, lengths.thigh);
  return { hip, knee, ankle: polar(knee, shin, lengths.shin), shoeAngle };
}
export function reach(shoulder: P, grip: P, bend: P, axis: P = xAxis) {
  return { ...armToGrip(shoulder, grip, bend), axis };
}
export function curl(
  shoulder: P,
  upper: number,
  lower: number,
  axis: P = xAxis,
) {
  const elbow = polar(shoulder, upper, lengths.upperArm);
  return { elbow, grip: polar(elbow, lower, lengths.elbowToGrip), axis };
}
export type Half = ReturnType<typeof bent> &
  ReturnType<typeof curl> & { shoulder: P; clavicle: P; wrist?: P };
export type Joint = "ankle" | "knee" | "grip" | "hip" | "elbow" | "wrist";
export type Anchor = readonly [side: "left" | "right", joint: Joint];
export type Focus =
  | "press"
  | "shoulders"
  | "front"
  | "row"
  | "pull"
  | "triceps"
  | "curl"
  | "fly"
  | "reverse"
  | "squat"
  | "hinge"
  | "glute"
  | "abduct"
  | "adduct"
  | "abs"
  | "calf"
  | "wrist"
  | "shrug"
  | "sumo";
export type Setup = {
  center: P;
  pitch: number;
  focus: Focus;
  anchors?: Anchor[];
  track?: (side: Half, center: P) => P;
  girdle?: readonly [drop: number, forward: number];
  legs?: (s: Side, hip: P) => ReturnType<typeof leg>;
  arms?: (s: Side, shoulder: P) => ReturnType<typeof curl> & { wrist?: P };
};
export type Routine = (id: Id, t: number, shape: Shape) => Setup;
export const both = (j: Joint): Anchor[] => [
  ["left", j],
  ["right", j],
];
export function rig(id: Id, t: number, shape: Shape, setup: Setup) {
  const {
    center,
    pitch,
    focus,
    legs,
    arms,
    anchors = both("ankle"),
    girdle,
    track,
  } = setup;
  const torso = createTorso(center, pitch, shape.shoulderOffset);
  function side(s: Side): Half {
    const hip = torso.point(s * shape.hipOffset, 0, 0);
    const { clavicle, shoulder: rest } = torso.shoulderGirdle(s);
    const shoulder = girdle
      ? pullShoulder(torso, s, shape.shoulderOffset, ...girdle)
      : rest;
    return {
      clavicle,
      shoulder,
      ...(legs ? legs(s, hip) : leg(hip, [s * 38, -195, 0], [s * 0.16, 0, 1])),
      ...(arms ? arms(s, shoulder) : hang(s, shoulder)),
    };
  }
  const left = side(-1),
    right = side(1);
  return {
    id,
    progress: t,
    center,
    pitch,
    focus,
    anchors,
    left,
    right: { ...right, tip: track ? track(right, center) : right.grip },
  };
}
export type Rig = ReturnType<typeof rig>;
export function hang(s: Side, shoulder: P) {
  return reach(
    shoulder,
    [s * 68, shoulder[1] - 132, shoulder[2] + 11],
    [s * 0.1, 0, -1],
    zAxis,
  );
}
export const seated = (s: Side, hip: P) => leg(hip, [s * 38, -100, 102]);
export const sitting: P = [0, 0, 0];
