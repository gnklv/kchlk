import {
  validNotes,
  type ExerciseNote,
  type MachineSetup,
} from "./exerciseNotes";
import { validGyms, type Gym } from "./gyms";
export const sexes = ["male", "female"] as const;
export const goals = ["muscle", "strength", "maintenance"] as const;
export const levels = ["beginner", "regular", "returning"] as const;
export const priorities = [
  "balanced",
  "chest",
  "back",
  "shoulders",
  "arms",
  "core",
  "glutes",
  "legs",
] as const;
export const equipment = [
  "bar",
  "dumbbell",
  "cable",
  "machine",
  "bodyweight",
  "pullUpBar",
] as const;
export const durations = [30, 45, 60, 90] as const;
export type Sex = (typeof sexes)[number];
export type Priority = (typeof priorities)[number];
export const capacityExercises = [
  "pronatedPullUp",
  "neutralGripPullUp",
  "chinUp",
  "parallelBarDip",
  "pushUp",
  "hangingKneeRaise",
  "forearmPlank",
  "forearmSidePlank",
] as const;
export type CapacityExercise = (typeof capacityExercises)[number];
export type Capacity = Partial<Record<CapacityExercise, number>>;
export function validCapacity(value: unknown) {
  return (
    value === undefined ||
    (!!value &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      Object.entries(value).every(
        ([id, n]) =>
          capacityExercises.some((key) => key === id) &&
          Number.isInteger(n) &&
          n >= 0 &&
          n <= 3600,
      ))
  );
}
export type TrainingPreferences = {
  capacity?: Capacity;
  gym?: Gym; // Resolved for consumers only.
  goal: (typeof goals)[number];
  level: (typeof levels)[number];
  priority: Priority;
  days: number;
  minutes: (typeof durations)[number];
  gear: (typeof equipment)[number][];
};
export type Profile = {
  gyms?: Gym[];
  exerciseNotes?: ExerciseNote[];
  machineSetups?: MachineSetup[];
  activeGymId?: string;
  sex: Sex | null;
  model: Sex | null;
  training: TrainingPreferences;
  birthYear: number | null;
  heightCm: number | null;
  weights: { at: number; kg: number }[];
};
export type Snapshot = { profile: Profile; revision: number };
export interface ProfileRepository {
  read(): Promise<Snapshot>;
  save(profile: Profile, expectedRevision: number): Promise<void>;
  subscribe(fn: () => void): () => void;
}
export class ProfileConflict extends Error {}
export function emptyProfile(): Profile {
  return {
    sex: null,
    model: null,
    training: {
      goal: "muscle",
      level: "beginner",
      priority: "balanced",
      days: 3,
      minutes: 60,
      gear: [...equipment],
    },
    birthYear: null,
    heightCm: null,
    weights: [],
  };
}
export function character(profile: Profile) {
  return profile.model ?? profile.sex ?? "male";
}
export function setSex(profile: Profile, sex: Sex) {
  if (profile.sex !== sex) {
    profile.sex = sex;
    profile.model = null;
  }
}
export function setCharacter(profile: Profile, model: Sex) {
  profile.model = model === profile.sex ? null : model;
}
export function validProfile(data: unknown): data is Profile {
  if (!data || typeof data !== "object") return false;
  const p = data as Profile,
    t = p.training;
  return (
    (p.sex === null || sexes.includes(p.sex)) &&
    (p.model === null || sexes.includes(p.model)) &&
    !!t &&
    t.gym === undefined &&
    validCapacity(t.capacity) &&
    validGyms(p, equipment) &&
    validNotes(p) &&
    goals.includes(t.goal) &&
    levels.includes(t.level) &&
    priorities.includes(t.priority) &&
    Number.isInteger(t.days) &&
    t.days >= 1 &&
    t.days <= 6 &&
    durations.includes(t.minutes) &&
    Array.isArray(t.gear) &&
    t.gear.length > 0 &&
    t.gear.every((g) => equipment.includes(g)) &&
    new Set(t.gear).size === t.gear.length &&
    (p.birthYear === null ||
      (Number.isInteger(p.birthYear) &&
        p.birthYear >= 1900 &&
        p.birthYear <= new Date().getFullYear())) &&
    (p.heightCm === null ||
      (Number.isFinite(p.heightCm) && p.heightCm > 0 && p.heightCm <= 300)) &&
    Array.isArray(p.weights) &&
    p.weights.every(
      (w) =>
        w &&
        Number.isFinite(w.at) &&
        Number.isFinite(w.kg) &&
        w.kg > 0 &&
        w.kg <= 1000,
    )
  );
}
export function parseMeasurement(input: string) {
  const value = input.trim();
  if (!value) return null;
  if (!/^\d+([.,]\d{1,2})?$/.test(value)) return NaN;
  return Number(value.replace(",", "."));
}
