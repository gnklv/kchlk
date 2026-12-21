import type { TrainingPreferences } from "../profile/profile";
import type { ExerciseId } from "../exercises/library";
import { planningCatalog, inventoryForProfile } from "./adapters/catalog";
import type { Request, Preview } from "./domain/model";
import { previewProgram } from "./domain/preview";

export type PreviewInput = Pick<
  Request,
  "recent" | "inventory" | "excluded" | "comparableHistory"
> & {
  preferences: TrainingPreferences;
  unplayable?: readonly ExerciseId[];
};

// The application entry point always uses the registered approval and review metadata.
export function previewTrainingProgram({
  preferences,
  recent,
  inventory,
  unplayable,
  excluded,
  comparableHistory,
}: PreviewInput): Preview {
  return previewProgram({
    preferences,
    recent,
    inventory: inventoryForProfile(preferences, inventory),
    catalog: planningCatalog(unplayable),
    excluded,
    comparableHistory,
  });
}
