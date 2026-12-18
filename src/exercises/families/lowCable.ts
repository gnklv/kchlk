import {
  armToGrip,
  createTorso,
  lengths,
  pullShoulder,
  standingLeg,
} from "../domain/body";
import type { Point3 } from "../domain/geometry";
import type { getFigureProportions } from "../domain/proportions";
import { smoothStep } from "../domain/repetition";
import { advance } from "../equipment/dumbbell";

type Shape = ReturnType<typeof getFigureProportions>;
const pulley: Point3 = [-157, -178, 64];
const brace: Point3 = [-145, 86, 48];
const rad = Math.PI / 180;

function workingLeg(progress: number, hipOffset: number) {
  const hip: Point3 = [hipOffset, 0, 0];
  const angle = (10 + 29 * progress) * rad;
  // Keep the cuff just ahead of the planted shin as the leg swings laterally.
  const direction = (forward: number): Point3 => [
    Math.sin(angle) * Math.cos(forward),
    -Math.cos(angle) * Math.cos(forward),
    Math.sin(forward),
  ];
  const knee = advance(hip, direction(0.19), lengths.thigh);
  const shin = direction(0.09);
  const ankle = advance(knee, shin, lengths.shin);
  const cuff = advance(ankle, shin, -16);
  const attachment: Point3 = [
    cuff[0] - 9 * Math.cos(angle),
    cuff[1] - 9 * Math.sin(angle),
    cuff[2] + 6,
  ];
  return { hip, knee, ankle, shin, cuff, attachment, angle };
}

function workingArm(progress: number, offset: number) {
  const trunk = createTorso([0, 0, 0], 0, offset);
  const { clavicle } = trunk.shoulderGirdle(1);
  const shoulder = pullShoulder(
    trunk,
    1,
    offset,
    11 - 7 * smoothStep(progress),
    0,
  );
  const elevation = (2 + 88 * progress) * rad;
  // The links sweep together in front of the torso. Their angular separation
  // stays fixed while the handle remains perpendicular to the forearm.
  const direction = (forward: number): Point3 => [
    Math.sin(elevation) * Math.cos(forward),
    -Math.cos(elevation) * Math.cos(forward),
    Math.sin(forward),
  ];
  const elbow = advance(shoulder, direction(17 * rad), lengths.upperArm);
  const grip = advance(elbow, direction(33 * rad), lengths.elbowToGrip);
  const axis = direction(33 * rad + Math.PI / 2);
  return { clavicle, shoulder, elbow, grip, axis };
}

function span(p: Point3) {
  return Math.hypot(p[0] - pulley[0], p[1] - pulley[1], p[2] - pulley[2]);
}
export function lowCablePose(
  kind: "hip" | "arm",
  progress: number,
  { hipOffset, shoulderOffset }: Shape,
) {
  const center: Point3 = [0, 0, 0];
  const trunk = createTorso(center, 0, shoulderOffset);
  const near = trunk.shoulderGirdle(-1);
  const left = {
    ...standingLeg(-1, hipOffset),
    ...near,
    ...armToGrip(near.shoulder, brace, [-0.3, -1, 0]),
    axis: [0, 1, 0] as Point3,
  };
  const far = trunk.shoulderGirdle(1);
  const restingHand: Point3 = [61, 0, 37];
  const arm =
    kind === "arm"
      ? workingArm(progress, shoulderOffset)
      : {
          ...far,
          ...armToGrip(far.shoulder, restingHand, [1, 0, -0.2]),
          axis: [0, 0, 1] as Point3,
        };
  const cuff = kind === "hip" ? workingLeg(progress, hipOffset) : undefined;
  const leg = cuff ?? standingLeg(1, hipOffset);
  const attachment = cuff?.attachment ?? arm.grip;
  const start =
    kind === "hip"
      ? workingLeg(0, hipOffset).attachment
      : workingArm(0, shoulderOffset).grip;
  const right = { ...leg, ...arm, tip: attachment };
  const foot = (z: number): Point3 => [left.ankle[0], -211, left.ankle[2] + z];
  const contacts: { name: string; point: Point3; target: Point3 }[] = [
    ...(cuff
      ? [
          {
            name: "Опора пятки слева",
            point: foot(-7),
            target: [-41, -211, -7] as Point3,
          },
          {
            name: "Опора носка слева",
            point: foot(28),
            target: [-41, -211, 28] as Point3,
          },
        ]
      : [
          {
            name: "Опора слева",
            point: left.ankle,
            target: standingLeg(-1, hipOffset).ankle,
          },
          {
            name: "Опора справа",
            point: right.ankle,
            target: standingLeg(1, hipOffset).ankle,
          },
        ]),
    { name: "Хват слева", point: left.grip, target: brace },
    {
      name: kind === "arm" ? "Хват справа" : "Манжета справа",
      point: right.tip,
      target: attachment,
    },
  ];
  return {
    kind,
    cuff,
    progress,
    left,
    right,
    center,
    pitch: 0,
    contacts,
    pulley,
    brace,
    attachment,
    stackLift: (span(attachment) - span(start)) / 2,
    floorY: -211,
  };
}
export type LowCablePose = ReturnType<typeof lowCablePose>;
