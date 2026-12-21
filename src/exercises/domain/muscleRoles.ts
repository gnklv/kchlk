import { projectLibrary } from "../library";

// Coaching roles for these specific variants. A muscle can have a different
// role in another movement. Roles are not weights for counting sets.
export const muscleNames = {
  wristFlexors: "Сгибатели запястья",
  wristExtensors: "Разгибатели запястья",
  hipAdductors: "Приводящие мышцы бедра",
  hipFlexors: "Сгибатели бедра",
  middleDeltoid: "Средняя часть дельтовидной",
  supraspinatus: "Надостная",
  serratusAnterior: "Передняя зубчатая",
  trapezius: "Трапециевидная",
  remainingCuff: "Подостная, малая круглая и подлопаточная",
  latissimusDorsi: "Широчайшая мышца спины",
  teresMajor: "Большая круглая",
  posteriorDeltoid: "Задняя дельта",
  rhomboids: "Ромбовидные мышцы",
  middleTrapezius: "Средняя часть трапециевидной",
  pectoralisMajor: "Большая грудная",
  anconeus: "Локтевая мышца",
  tricepsBrachii: "Трицепс",
  anteriorDeltoid: "Передняя дельта",
  rotatorCuff: "Вращательная манжета плеча",
  gastrocnemius: "Икроножная",
  soleus: "Камбаловидная",
  hamstrings: "Задняя группа мышц бедра",
  quadriceps: "Квадрицепс",
  gluteusMedius: "Средняя ягодичная",
  gluteusMinimus: "Малая ягодичная",
  tensorFasciaeLatae: "Напрягатель широкой фасции бедра",
  gluteusMaximus: "Большая ягодичная",
  adductorMagnus: "Большая приводящая",
  erectorSpinae: "Разгибатели позвоночника",
  rectusAbdominis: "Прямая мышца живота",
  obliques: "Косые мышцы живота",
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
export const muscleRoles = projectLibrary((m) => m.roles);
