import { movements, type ExerciseId } from "../domain/movements";
import { muscleRoles } from "../domain/muscleRoles";

export const exercises = {
  barbellSquat: {
    name: "Приседания со штангой",
    phases: ["Опускание", "Подъём"],
    muscles: "Бёдра и ягодицы",
  },
  barbellBenchPress: {
    name: "Жим штанги лёжа",
    phases: ["Опускание", "Жим"],
    muscles: "Грудь и трицепс",
  },
  conventionalBarbellDeadlift: {
    name: "Классическая становая тяга",
    phases: ["Подъём", "Опускание"],
    muscles: "Ноги и спина",
  },
  latPulldown: {
    name: "Тяга верхнего блока",
    phases: ["Тяга к груди", "Возврат"],
    muscles: "Широчайшие",
  },
  dumbbellLateralRaise: {
    name: "Разведение гантелей стоя",
    phases: ["Подъём", "Опускание"],
    muscles: "Средние дельты",
  },
  dumbbellBicepsCurl: {
    name: "Сгибание руки с гантелью",
    phases: ["Сгибание", "Разгибание"],
    muscles: "Бицепс",
  },
} satisfies Record<
  ExerciseId,
  { name: string; phases: [string, string]; muscles: string }
>;

export function exerciseDemo(id: ExerciseId) {
  const movement = movements[id];
  const { repetition } = movement;
  const initialCycle =
    repetition.turnaround *
    (id === "conventionalBarbellDeadlift" ? 0.32 : 0.64);
  return {
    ...exercises[id],
    roles: muscleRoles[id],
    movement,
    repetition,
    initialCycle,
  };
}
