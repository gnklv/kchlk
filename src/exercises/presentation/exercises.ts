import { t } from "../../preferences";
import {
  projectLibrary,
  manifests,
  type Movement,
  type ExerciseId,
} from "../library";
export const exercises = projectLibrary((m) => m.labels);

export function exerciseDemo(id: ExerciseId, movement: Movement) {
  const { labels, roles, initialFraction } = manifests[id];
  const { repetition } = movement;
  const initialCycle = repetition.turnaround * initialFraction;
  return {
    get name() {
      return t(...labels.name);
    },
    get muscles() {
      return t(...labels.muscles);
    },
    get phases() {
      return [t(...labels.phases[0]), t(...labels.phases[1])] as const;
    },
    roles,
    movement,
    repetition,
    initialCycle,
  };
}
