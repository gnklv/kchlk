import {
  conventionalBarbellDeadliftRepetition,
  getConventionalBarbellDeadliftPose,
} from "./conventionalBarbellDeadlift";
import { getLatPulldownPose, latPulldownRepetition } from "./latPulldown";
import {
  getDumbbellLateralRaisePose,
  dumbbellLateralRaiseRepetition,
} from "./dumbbellLateralRaise";
import {
  getBarbellBenchPressPose,
  barbellBenchPressRepetition,
} from "./barbellBenchPress";
import { getSquatDynamics } from "./squatDynamics";
import { getBicepsDynamics } from "./bicepsDynamics";
import { barbellSquatRepetition, getBarbellSquatPose } from "./barbellSquat";
import {
  dumbbellBicepsCurlRepetition,
  getDumbbellBicepsCurlArm,
} from "./dumbbellBicepsCurl";
import type { getFigureProportions } from "./proportions";

import type { Point3 } from "./geometry";
import type { createRepetition } from "./repetition";

type Shape = ReturnType<typeof getFigureProportions>;
type Repetition = ReturnType<typeof createRepetition>;
type Sample = ReturnType<Repetition["sample"]>;
export type Dynamics =
  ReturnType<typeof getSquatDynamics> | ReturnType<typeof getBicepsDynamics>;

// Both the moving marker and the static path use the same anatomical
// or equipment landmark. Path sampling is independent of playback speed.
function defineMovement<Pose>({
  repetition,
  pose,
  track,
  dynamics,
}: {
  repetition: Repetition;
  pose: (progress: number, shape: Shape) => Pose;
  track: (pose: Pose) => Point3;
  dynamics?: (pose: Pose, returning: boolean, shape: Shape) => Dynamics;
}) {
  function frame({ progress, returning }: Sample, shape: Shape) {
    const current = pose(progress, shape);
    return {
      pose: current,
      progress,
      marker: track(current),
      dynamics: dynamics?.(current, returning, shape),
    };
  }
  function path(shape: Shape) {
    const segments = 50;
    return Array.from({ length: segments + 1 }, (_, i) =>
      track(pose(i / segments, shape)),
    );
  }
  return { repetition, pose, frame, path };
}

export const movements = {
  barbellSquat: defineMovement({
    repetition: barbellSquatRepetition,
    pose: (t, shape) => ({ pose: getBarbellSquatPose(t, shape) }),
    track: ({ pose }) => pose.right.tip,
    dynamics: ({ pose }, returning, shape) =>
      getSquatDynamics(pose, returning, shape),
  }),
  barbellBenchPress: defineMovement({
    repetition: barbellBenchPressRepetition,
    pose: (t, shape) => ({ bench: getBarbellBenchPressPose(t, shape) }),
    track: ({ bench }) => bench.right.tip,
  }),
  conventionalBarbellDeadlift: defineMovement({
    repetition: conventionalBarbellDeadliftRepetition,
    pose: (t, shape) => ({
      deadlift: getConventionalBarbellDeadliftPose(t, shape),
    }),
    track: ({ deadlift }) => deadlift.right.tip,
  }),
  latPulldown: defineMovement({
    repetition: latPulldownRepetition,
    pose: (t, shape) => ({ pulldown: getLatPulldownPose(t, shape) }),
    track: ({ pulldown }) => pulldown.right.tip,
  }),
  dumbbellLateralRaise: defineMovement({
    repetition: dumbbellLateralRaiseRepetition,
    pose: (t, shape) => ({ raise: getDumbbellLateralRaisePose(t, shape) }),
    track: ({ raise }) => raise.right.grip,
  }),
  dumbbellBicepsCurl: defineMovement({
    repetition: dumbbellBicepsCurlRepetition,
    pose: (t, shape) => ({
      arm: getDumbbellBicepsCurlArm(t, shape.shoulderOffset),
    }),
    track: ({ arm }) => arm.grip,
    dynamics: ({ arm }, returning) => getBicepsDynamics(arm, returning),
  }),
};

export type ExerciseId = keyof typeof movements;
export const exerciseIds = Object.keys(movements) as ExerciseId[];
export type MovementPose = ReturnType<(typeof movements)[ExerciseId]["pose"]>;
