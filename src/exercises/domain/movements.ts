// Eager compatibility adapter for the inspection lab and geometry tests only.
// App views load individual solvers through the library.
import {
  exerciseIds,
  loadMovement,
  type MovementMap,
  type Movement,
} from "../library";
export { exerciseIds, type ExerciseId } from "../library";
export type { Dynamics } from "./defineMovement";
export type MovementPose = ReturnType<Movement["pose"]>;
export const movements = Object.fromEntries(
  await Promise.all(
    exerciseIds.map(async (id) => [id, await loadMovement(id)] as const),
  ),
) as MovementMap;
