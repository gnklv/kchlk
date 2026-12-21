import {
  computed,
  provide,
  type ComputedRef,
  type InjectionKey,
  type Ref,
} from "vue";
import type { Journal } from "../../training/log";
import { emptyProfile, type TrainingPreferences } from "../../profile/profile";
import { replacementContext } from "../domain/replacements";
import { useToday } from "./useToday";
export const replacementKey: InjectionKey<
  ComputedRef<ReturnType<typeof replacementContext>>
> = Symbol("replacements");
export function provideReplacements(
  journal: Ref<Journal>,
  preferences: () => TrainingPreferences | undefined,
) {
  const today = useToday();
  provide(
    replacementKey,
    computed(() =>
      replacementContext(
        journal.value,
        preferences() ?? emptyProfile().training,
        today.value,
      ),
    ),
  );
}
