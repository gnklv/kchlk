import { currentApproval, draftRule } from "../domain/catalogPolicy";
import {
  exerciseIds,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import type { Manifest } from "../../exercises/library/manifest";
import { equipment, type TrainingPreferences } from "../../profile/profile";
import type { Candidate, Inventory } from "../domain/model";

export function projectCandidate(
  id: ExerciseId,
  manifest: Manifest,
  playable: boolean,
): Candidate {
  const { planning, gear, supports, load, sideBasis, family } = manifest;
  const approved = currentApproval(manifest);
  return {
    id,
    family,
    load,
    sideBasis,
    playable,
    requirements: [...new Set([gear, ...supports])],
    revision: planning?.revision ?? 0,
    approvedFor: approved?.objectives ?? null,
    volume: approved?.volume,
  };
}

// Every registered variant has a lazy movement loader. Do not load animations during selection.
export function planningCatalog(unplayable: readonly ExerciseId[] = []) {
  return exerciseIds.map((id) => {
    const candidate = projectCandidate(
      id,
      manifests[id],
      !unplayable.includes(id),
    );
    const draft = draftRule(id);
    return draft
      ? {
          ...candidate,
          revision: draft.revision,
          draftFor: draft.objective,
          volume: draft.volume,
        }
      : candidate;
  });
}

// A selected gear category permits consideration. Only a gym inventory confirms availability.
export function inventoryForProfile(
  preferences: TrainingPreferences,
  confirmed: Inventory,
): Inventory {
  const inventory = { ...confirmed };
  for (const gear of equipment)
    if (!preferences.gear.includes(gear)) inventory[gear] = "absent";
  for (const support of preferences.gym?.unavailable ?? [])
    inventory[support] = "absent";
  return inventory;
}
