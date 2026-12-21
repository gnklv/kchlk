import {
  catalogIds,
  manifests,
  projectLibrary,
  type ExerciseId,
} from "../exercises/library";
import type { Gear, Group, LoadBasis } from "../exercises/library/manifest";
import { muscleNames } from "../exercises/domain/muscleRoles";
import { t } from "../preferences";
import { englishNames } from "../exercises/presentation/englishNames";
export type { Group, Gear };
export { catalogIds };
export const groups = {
  chest: ["Грудь", "Chest"],
  legs: ["Ноги", "Legs"],
  back: ["Спина", "Back"],
  shoulders: ["Плечи", "Shoulders"],
  core: ["Пресс", "Abs"],
  arms: ["Руки", "Arms"],
} as const satisfies Record<Group, readonly [string, string]>;
export const gear = {
  pullUpBar: ["Турник", "Pull-up bar"],
  bodyweight: ["Свой вес", "Bodyweight"],
  bar: ["Штанга", "Barbell"],
  dumbbell: ["Гантели", "Dumbbells"],
  machine: ["Тренажёр", "Machine"],
  cable: ["Блок", "Cable"],
} as const satisfies Record<Gear, readonly [string, string]>;

export const catalog = projectLibrary(({ group, gear }) => ({ group, gear }));
export function sideLabel(id: ExerciseId) {
  if (manifests[id].sideBasis === "supportSide")
    return t("Опорная сторона", "Support side");
  if (manifests[id].sideBasis === "leg")
    return t("Рабочая нога", "Working leg");
  return manifests[id].sideBasis === "frontLeg"
    ? t("Передняя нога", "Front leg")
    : t("Рабочая рука", "Working arm");
}
export const title = (id: ExerciseId) => t(...manifests[id].labels.name);
export function subtitle(id: ExerciseId) {
  const meta = catalog[id];
  const label = (pair: readonly [string, string]) => t(pair[0], pair[1]);
  return label(groups[meta.group]) + " · " + label(gear[meta.gear]);
}
const loadLabels: Record<LoadBasis, [string, string]> = {
  totalBarbell: ["кг с грифом", "kg incl. bar"],
  perDumbbell: ["кг на гантель", "kg per dumbbell"],
  plates: ["кг дисков суммарно", "total plate kg"],
  bodyweight: ["Свой вес", "Bodyweight"],
  addedWeight: ["Доп. вес, кг", "Added load, kg"],
  assistance: ["Противовес, кг", "Assistance, kg"],
  duration: ["Секунды", "Seconds"],
  stack: ["кг на блоке", "stack kg"],
};
export function weightLabel(id: ExerciseId) {
  if (manifests[id].gear === "machine" && manifests[id].load === "stack")
    return t("кг на тренажёре", "stack kg");
  return t(...loadLabels[manifests[id].load]);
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
    const muscles = Object.values(manifests[id].roles)
      .flat()
      .flatMap((m) => [muscleNames[m], englishNames[m]]);
    return [
      id,
      normalize(
        [
          ...manifests[id].labels.name,
          ...manifests[id].labels.muscles,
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
