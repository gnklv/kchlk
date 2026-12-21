import type { ExerciseId } from "../../exercises/library";
import { expansion } from "../../exercises/library/expansion";

// The new variants can be logged and saved manually. Sharing a movement
// family does not qualify them for substitutions or generated weeks.
export function catalogOnly(id: ExerciseId) {
  return Object.hasOwn(expansion, id);
}
