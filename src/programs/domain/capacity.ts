import { capacityExercises, type Capacity } from "../../profile/profile";
import { manifests, type ExerciseId } from "../../exercises/library";
import type { starterHistory } from "./personalization";
import type { SlotInput } from "./programState";

const weighted: Partial<Record<ExerciseId, ExerciseId>> = {
  weightedPronatedPullUp: "pronatedPullUp",
  weightedParallelBarDip: "parallelBarDip",
};

export function capacityFor(id: ExerciseId, capacity?: Capacity) {
  const key = capacityExercises.find((k) => k === (weighted[id] ?? id));
  return key && capacity?.[key];
}

export function assessCapacity(
  slot: Pick<SlotInput, "exerciseId" | "min" | "sets" | "targetRir">,
  capacity?: Capacity,
  recent?: Pick<ReturnType<typeof starterHistory>, "demonstrated">,
) {
  const { exerciseId: id, min, sets, targetRir } = slot;
  const load = manifests[id].load;
  if (!capacityExercises.some((k) => k === id) && load !== "addedWeight")
    return "open";
  const declared = capacityFor(id, capacity);
  if (declared === 0 || (declared !== undefined && min && declared < min))
    return "below";
  if (!min) return "unknown";
  // Comfortable unweighted reps do not establish readiness for an added load.
  if (declared !== undefined && load !== "addedWeight") return "profile";
  const logged = recent?.demonstrated(id, sets, Math.max(1, targetRir ?? 1));
  if (logged !== undefined) return logged >= min ? "history" : "below";
  return load === "duration" ? "open" : "unknown";
}

export function capacityFits(status: ReturnType<typeof assessCapacity>) {
  return status !== "unknown" && status !== "below";
}

export function holdMinimum(
  id: ExerciseId,
  min: number,
  capacity?: Capacity,
  logged?: number,
) {
  if (manifests[id].load !== "duration") return min;
  const seconds = capacityFor(id, capacity) ?? logged;
  return seconds ? Math.min(min, seconds) : min;
}
