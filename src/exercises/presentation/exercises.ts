import { t } from "../../preferences";
import { movements, type ExerciseId } from "../domain/movements";
import { muscleRoles } from "../domain/muscleRoles";

type Translation = [string, string];

export const exercises = {
  barbellSquat: {
    name: ["Приседания со штангой", "Barbell squat"],
    phases: [
      ["Опускание", "Lowering"],
      ["Подъём", "Rising"],
    ],
    muscles: ["Бёдра и ягодицы", "Thighs and glutes"],
  },
  barbellBenchPress: {
    name: ["Жим штанги лёжа", "Barbell bench press"],
    phases: [
      ["Опускание", "Lowering"],
      ["Жим", "Pressing"],
    ],
    muscles: ["Грудь и трицепс", "Chest and triceps"],
  },
  conventionalBarbellDeadlift: {
    name: ["Классическая становая тяга", "Conventional barbell deadlift"],
    phases: [
      ["Подъём", "Lifting"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Ноги и спина", "Legs and back"],
  },
  latPulldown: {
    name: ["Тяга верхнего блока", "Lat pulldown"],
    phases: [
      ["Тяга к груди", "Pull to chest"],
      ["Возврат", "Return"],
    ],
    muscles: ["Широчайшие", "Lats"],
  },
  dumbbellLateralRaise: {
    name: ["Разведение гантелей стоя", "Standing dumbbell lateral raise"],
    phases: [
      ["Подъём", "Raising"],
      ["Опускание", "Lowering"],
    ],
    muscles: ["Средние дельты", "Middle deltoids"],
  },
  dumbbellBicepsCurl: {
    name: ["Сгибание руки с гантелью", "Dumbbell biceps curl"],
    phases: [
      ["Сгибание", "Flexion"],
      ["Разгибание", "Extension"],
    ],
    muscles: ["Бицепс", "Biceps"],
  },
} satisfies Record<
  ExerciseId,
  {
    name: Translation;
    phases: [Translation, Translation];
    muscles: Translation;
  }
>;

export function exerciseDemo(id: ExerciseId) {
  const labels = exercises[id];
  const movement = movements[id];
  const { repetition } = movement;
  const initialCycle =
    repetition.turnaround *
    (id === "conventionalBarbellDeadlift" ? 0.32 : 0.64);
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
    roles: muscleRoles[id],
    movement,
    repetition,
    initialCycle,
  };
}
