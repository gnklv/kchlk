import { getBarbellSquatPose } from "./barbellSquat";
import type { getFigureProportions } from "./proportions";

type Pose = ReturnType<typeof getBarbellSquatPose>;
type Proportions = ReturnType<typeof getFigureProportions>;

type Muscle = {
  lengthRatio: number;
  thicknessRatio: number;
  relativeTorque: number;
};

export type SquatDynamics = {
  quadriceps: Muscle;
  glutes: Muscle;
  rectus: Muscle;
  phase: "top" | "bottom" | "lengthening" | "shortening";
};

function measure({ right: { hip, knee, ankle }, pitch, bar }: Pose) {
  const thigh = Math.atan2(knee[2] - hip[2], hip[1] - knee[1]);
  const shin = Math.atan2(knee[2] - ankle[2], knee[1] - ankle[1]);
  return {
    kneeAngle: thigh + shin,
    hipAngle: thigh + pitch,
    kneeArm: Math.abs(knee[2] - bar[2]),
    hipArm: Math.abs(hip[2] - bar[2]),
  };
}

function calibrate(proportions: Proportions) {
  const at = (p: number) => measure(getBarbellSquatPose(p, proportions));
  const top = at(0);
  let maxKnee = top.kneeArm;
  let maxHip = top.hipArm;
  // The hip moment arm can peak before the deepest pose.
  for (let i = 1; i <= 100; i++) {
    const { kneeArm, hipArm } = at(i / 100);
    maxKnee = Math.max(maxKnee, kneeArm);
    maxHip = Math.max(maxHip, hipArm);
  }
  return { top, bottom: at(1), maxKnee, maxHip };
}

const ranges = new Map<string, ReturnType<typeof calibrate>>();

function muscle(lengthRatio: number, relativeTorque: number): Muscle {
  return {
    lengthRatio,
    thicknessRatio: 1 / Math.sqrt(lengthRatio),
    relativeTorque,
  };
}

export function getSquatDynamics(
  pose: Pose,
  returning: boolean,
  proportions: Proportions,
): SquatDynamics {
  const key = `${proportions.hipOffset}:${proportions.shoulderOffset}`;
  let range = ranges.get(key);
  if (!range) {
    range = calibrate(proportions);
    ranges.set(key, range);
  }
  const { top, bottom, maxKnee, maxHip } = range;
  const { kneeAngle, hipAngle, kneeArm, hipArm } = measure(pose);
  const knee = (kneeAngle - top.kneeAngle) / (bottom.kneeAngle - top.kneeAngle);
  const hip = (hipAngle - top.hipAngle) / (bottom.hipAngle - top.hipAngle);
  // External barbell leverage only. Each joint has its own scale.
  const kneeTorque = Math.min(1, kneeArm / maxKnee);
  const hipTorque = Math.min(1, hipArm / maxHip);
  // Illustrative strain. Hip flexion offsets knee flexion in rectus femoris.
  return {
    quadriceps: muscle(1 + 0.18 * knee, kneeTorque),
    glutes: muscle(1 + 0.2 * hip, hipTorque),
    rectus: muscle(1 + 0.18 * knee - 0.13 * hip, kneeTorque),
    phase:
      pose.progress <= 0
        ? "top"
        : pose.progress >= 1
          ? "bottom"
          : returning
            ? "shortening"
            : "lengthening",
  };
}
