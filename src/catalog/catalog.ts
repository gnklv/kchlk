import type { ExerciseId } from "../exercises/domain/movements";
import {
  muscleRoles,
  muscleNames,
  type MuscleRoles,
} from "../exercises/domain/muscleRoles";
import { exercises } from "../exercises/presentation/exercises";
import { t } from "../preferences";
import { englishNames } from "../exercises/presentation/englishNames";
export const groups = {
  chest: ["Грудь", "Chest"],
  legs: ["Ноги", "Legs"],
  back: ["Спина", "Back"],
  shoulders: ["Плечи", "Shoulders"],
  arms: ["Руки", "Arms"],
} as const;
export const gear = {
  bar: ["Штанга", "Barbell"],
  dumbbell: ["Гантели", "Dumbbells"],
  cable: ["Блок", "Cable"],
} as const;
export type Group = keyof typeof groups;
export type Gear = keyof typeof gear;
export const catalog = {
  barbellBenchPress: { group: "chest", gear: "bar" },
  barbellSquat: { group: "legs", gear: "bar" },
  latPulldown: { group: "back", gear: "cable" },
  dumbbellLateralRaise: { group: "shoulders", gear: "dumbbell" },
  conventionalBarbellDeadlift: { group: "legs", gear: "bar" },
  dumbbellBicepsCurl: { group: "arms", gear: "dumbbell" },
} as const satisfies Record<ExerciseId, { group: Group; gear: Gear }>;
export const catalogIds = Object.keys(catalog) as ExerciseId[];
export const title = (id: ExerciseId) => t(...exercises[id].name);
export function subtitle(id: ExerciseId) {
  const meta = catalog[id];
  const label = (pair: readonly [string, string]) => t(pair[0], pair[1]);
  return label(groups[meta.group]) + " · " + label(gear[meta.gear]);
}
export function weightLabel(id: ExerciseId) {
  switch (catalog[id].gear) {
    case "dumbbell":
      return t("кг на гантель", "kg per dumbbell");
    case "bar":
      return t("кг с грифом", "kg incl. bar");
    case "cable":
      return t("кг на блоке", "stack kg");
  }
}
function normalize(s: string) {
  return s.toLowerCase().replaceAll("ё", "е");
}
export type Filters = {
  query: string;
  group: Group | null;
  gear: Gear | null;
  starred: boolean;
};
export function emptyFilters(): Filters {
  return { query: "", group: null, gear: null, starred: false };
}
const searchIndex = new Map(
  catalogIds.map((id) => {
    const { group, gear: equipment } = catalog[id];
    const muscles = Object.values(muscleRoles[id] as MuscleRoles)
      .flat()
      .flatMap((m) => [muscleNames[m], englishNames[m]]);
    return [
      id,
      normalize(
        [
          ...exercises[id].name,
          ...exercises[id].muscles,
          ...groups[group],
          ...gear[equipment],
          ...muscles,
        ].join(" "),
      ),
    ];
  }),
);
export function search(f: Filters, favorites: readonly ExerciseId[]) {
  const words = normalize(f.query.trim()).split(/\s+/);
  return catalogIds.filter(
    (id) =>
      (!f.starred || favorites.includes(id)) &&
      (!f.group || catalog[id].group === f.group) &&
      (!f.gear || catalog[id].gear === f.gear) &&
      words.every((word) => searchIndex.get(id)!.includes(word)),
  );
}
