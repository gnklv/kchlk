import { catalogOnly } from "../domain/catalogPolicy";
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
  const { planning, review, gear, supports, load, sideBasis, family } =
    manifest;
  const approval = planning?.approval;
  const approved =
    review === "reviewed" &&
    approval &&
    approval.revision === planning?.revision &&
    Number.isSafeInteger(approval.revision) &&
    approval.revision > 0
      ? approval
      : undefined;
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
  return exerciseIds
    .filter((id) => !catalogOnly(id))
    .map((id) => projectCandidate(id, manifests[id], !unplayable.includes(id)));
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
