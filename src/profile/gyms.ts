import { catalogIds, manifests, type ExerciseId } from "../exercises/library";
import type { Gear, Manifest } from "../exercises/library/manifest";
import type { Profile, TrainingPreferences } from "./profile";
import { defaultPairs, validPairs, kg } from "../training/warmup";

type Support = Manifest["supports"][number];
export const supports: Support[] = [
  ...new Set(catalogIds.flatMap((id) => manifests[id].supports)),
].filter((id) => id !== "pullUpBar");
export const loadKeys = [
  "totalBarbell",
  "ez",
  "perDumbbell",
  "stack",
  "plates",
] as const;
export type GymRef = { id: string; name: string };
export type Gym = GymRef & {
  gear: Gear[];
  unavailable: Support[];
  pairs: number[];
  loads: Record<(typeof loadKeys)[number], string>;
};
export function newGym(id: string, gear: Gear[]): Gym {
  return {
    id,
    name: "",
    gear: [...gear],
    unavailable: [],
    pairs: [...defaultPairs],
    loads: {
      totalBarbell: "20",
      ez: "",
      perDumbbell: "2",
      stack: "5",
      plates: "5",
    },
  };
}
export function validGymRef(g: GymRef) {
  return (
    !!g &&
    typeof g.id === "string" &&
    !!g.id.trim() &&
    g.id.length <= 128 &&
    typeof g.name === "string" &&
    !!g.name.trim() &&
    g.name.length <= 48
  );
}
export function validGyms(profile: Profile, equipment: readonly Gear[]) {
  const { gyms = [], activeGymId } = profile;
  return (
    Array.isArray(gyms) &&
    gyms.every(
      (g) =>
        validGymRef(g) &&
        Array.isArray(g.gear) &&
        g.gear.length > 0 &&
        g.gear.every((k) => equipment.includes(k)) &&
        new Set(g.gear).size === g.gear.length &&
        Array.isArray(g.unavailable) &&
        g.unavailable.every((k) => supports.includes(k)) &&
        new Set(g.unavailable).size === g.unavailable.length &&
        validPairs(g.pairs) &&
        !!g.loads &&
        loadKeys.every(
          (k) =>
            typeof g.loads[k] === "string" &&
            ((k === "ez" && !g.loads[k]) || !!kg(g.loads[k])),
        ),
    ) &&
    new Set(gyms.map((g) => g.id)).size === gyms.length &&
    new Set(gyms.map((g) => g.name.trim().toLowerCase())).size ===
      gyms.length &&
    (activeGymId === undefined || gyms.some((g) => g.id === activeGymId))
  );
}
export function trainingFor(
  profile: Profile,
  id: string | null | undefined = profile.activeGymId,
): TrainingPreferences {
  const gym = profile.gyms?.find((g) => g.id === id);
  return gym ? { ...profile.training, gear: gym.gear, gym } : profile.training;
}
export function availableAt(id: ExerciseId, p: TrainingPreferences) {
  const m = manifests[id];
  return (
    p.gear.includes(m.gear) &&
    !m.supports.some((k) => p.gym?.unavailable.includes(k))
  );
}
