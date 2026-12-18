import type { getSquatDynamics } from "./squatDynamics";
import type { getBicepsDynamics } from "./bicepsDynamics";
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
export function defineMovement<Pose>({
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
