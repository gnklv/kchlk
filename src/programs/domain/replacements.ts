import {
  catalogIds,
  manifests,
  type ExerciseId,
} from "../../exercises/library";
import type { Gear, Manifest } from "../../exercises/library/manifest";
import type { TrainingPreferences } from "../../profile/profile";
import type { Journal } from "../../training/log";
import { compatibleReplacement } from "./programState";
import { starterHistory } from "./personalization";

export type Support = Manifest["supports"][number];
export function replacementPool(source: ExerciseId) {
  const original = manifests[source];
  return catalogIds
    .filter((id) => compatibleReplacement(source, id))
    .flatMap((id) => {
      const variant = manifests[id];
      const primary = original.roles.primary.filter((m) =>
        variant.roles.primary.some((other) => m === other),
      );
      return primary.length
        ? [
            {
              id,
              primary,
              lost: original.roles.primary.filter((m) => !primary.includes(m)),
              exact:
                primary.length === original.roles.primary.length &&
                primary.length === variant.roles.primary.length,
              gear: variant.gear,
              supports: variant.supports,
              sameLoad: original.load === variant.load,
            },
          ]
        : [];
    });
}

export function replacementContext(
  journal: Pick<Journal, "favorites" | "programs" | "sessions"> &
    Partial<Pick<Journal, "draft">>,
  preferences: TrainingPreferences,
  today: string,
) {
  const { pain, familiar } = starterHistory(
    journal.sessions,
    journal.programs,
    today,
    journal.draft,
  );
  return { preferences, pain, familiar, favorites: new Set(journal.favorites) };
}
export function rankReplacements(
  pool: ReturnType<typeof replacementPool>,
  context: ReturnType<typeof replacementContext>,
  used: readonly string[],
  gear: readonly Gear[] = context.preferences.gear,
  unavailable: readonly Support[] = context.preferences.gym?.unavailable ?? [],
) {
  const { pain, familiar, favorites, preferences } = context;
  const rows = pool.filter(
    (row) =>
      !used.includes(row.id) &&
      !pain.has(row.id) &&
      gear.includes(row.gear) &&
      !row.supports.some((s) => unavailable.includes(s)),
  );
  return rows
    .map((row) => ({
      ...row,
      favorite: favorites.has(row.id),
      familiar: familiar(row.id),
      priority:
        preferences.priority !== "balanced" &&
        manifests[row.id].priorities.some((p) => p === preferences.priority),
    }))
    .sort(
      (a, b) =>
        b.primary.length - a.primary.length ||
        Number(b.exact) - Number(a.exact) ||
        Number(b.priority) - Number(a.priority) ||
        Number(b.favorite) - Number(a.favorite) ||
        Number(b.familiar) - Number(a.familiar) ||
        Number(b.sameLoad) - Number(a.sameLoad),
    );
}
