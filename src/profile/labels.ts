import { t } from "../preferences";
import type { TrainingPreferences, Priority, Sex } from "./profile";
type Key =
  | Sex
  | Priority
  | TrainingPreferences["goal" | "level"]
  | TrainingPreferences["gear"][number];
const labels: Record<Key, [string, string]> = {
  male: ["Мужской", "Male"],
  female: ["Женский", "Female"],
  muscle: ["Мышечная масса", "Build muscle"],
  strength: ["Сила", "Build strength"],
  maintenance: ["Поддержание формы", "Stay in shape"],
  beginner: ["Начинаю", "Just starting"],
  regular: ["Тренируюсь регулярно", "Training regularly"],
  returning: ["После перерыва", "Returning after a break"],
  balanced: ["Всё тело", "Full body"],
  chest: ["Грудь", "Chest"],
  back: ["Спина", "Back"],
  shoulders: ["Плечи", "Shoulders"],
  arms: ["Руки", "Arms"],
  glutes: ["Ягодицы", "Glutes"],
  core: ["Пресс", "Abs"],
  pullUpBar: ["Турник", "Pull-up bar"],
  bodyweight: ["Свой вес", "Bodyweight"],
  legs: ["Ноги", "Legs"],
  bar: ["Штанга", "Barbell"],
  dumbbell: ["Гантели", "Dumbbells"],
  machine: ["Тренажёры", "Machines"],
  cable: ["Блок", "Cable"],
};
export function label(key: Key) {
  return t(...labels[key]);
}
