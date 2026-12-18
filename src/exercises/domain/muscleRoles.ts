import type { ExerciseId } from "./movements";

// Coaching roles for these specific variants. A muscle can have a different
// role in another movement. Roles are not weights for counting sets.
export const muscleNames = {
  middleDeltoid: "Средняя часть дельтовидной",
  supraspinatus: "Надостная",
  serratusAnterior: "Передняя зубчатая",
  trapezius: "Трапециевидная",
  remainingCuff: "Подостная, малая круглая и подлопаточная",
  latissimusDorsi: "Широчайшая мышца спины",
  teresMajor: "Большая круглая",
  posteriorDeltoid: "Задняя дельта",
  middleTrapezius: "Средняя часть трапециевидной",
  pectoralisMajor: "Большая грудная",
  tricepsBrachii: "Трицепс",
  anteriorDeltoid: "Передняя дельта",
  rotatorCuff: "Вращательная манжета плеча",
  hamstrings: "Задняя группа мышц бедра",
  quadriceps: "Квадрицепс",
  gluteusMaximus: "Большая ягодичная",
  adductorMagnus: "Большая приводящая",
  erectorSpinae: "Разгибатели позвоночника",
  abdominals: "Мышцы живота",
  bicepsBrachii: "Бицепс",
  brachialis: "Плечевая мышца",
  brachioradialis: "Плечелучевая мышца",
} as const;
export type MuscleId = keyof typeof muscleNames;
export type MuscleRoles = Record<
  "primary" | "secondary" | "stabilizers",
  readonly MuscleId[]
>;
export const muscleRoles = {
  dumbbellLateralRaise: {
    primary: ["middleDeltoid"],
    secondary: [
      "supraspinatus",
      "anteriorDeltoid",
      "serratusAnterior",
      "trapezius",
    ],
    stabilizers: ["remainingCuff", "abdominals", "erectorSpinae"],
  },
  latPulldown: {
    primary: ["latissimusDorsi"],
    secondary: [
      "bicepsBrachii",
      "brachialis",
      "brachioradialis",
      "teresMajor",
      "posteriorDeltoid",
      "middleTrapezius",
    ],
    stabilizers: ["rotatorCuff", "abdominals", "erectorSpinae"],
  },
  barbellBenchPress: {
    primary: ["pectoralisMajor", "tricepsBrachii"],
    secondary: ["anteriorDeltoid"],
    stabilizers: ["rotatorCuff"],
  },
  conventionalBarbellDeadlift: {
    primary: ["gluteusMaximus", "quadriceps", "hamstrings"],
    secondary: ["adductorMagnus"],
    stabilizers: ["erectorSpinae", "abdominals"],
  },
  barbellSquat: {
    primary: ["quadriceps", "gluteusMaximus"],
    secondary: ["adductorMagnus"],
    stabilizers: ["erectorSpinae", "abdominals"],
  },
  dumbbellBicepsCurl: {
    primary: ["bicepsBrachii", "brachialis"],
    secondary: ["brachioradialis"],
    stabilizers: ["anteriorDeltoid"],
  },
} as const satisfies Record<ExerciseId, MuscleRoles>;
