<script setup lang="ts">
import { computed, inject, ref } from "vue";
import type { ExerciseId } from "../../exercises/library";
import type { Gear } from "../../exercises/library/manifest";
import { muscleNames } from "../../exercises/domain/muscleRoles";
import { englishNames } from "../../exercises/presentation/englishNames";
import { title, weightLabel } from "../../catalog/catalog";
import { t } from "../../preferences";
import { label } from "../../profile/labels";
import UiIcon from "../../ui/UiIcon.vue";
import { supportNames } from "./supportNames";
import { replacementKey } from "./replacementContext";
import {
  replacementPool,
  rankReplacements,
  reviewReplacements,
  type ReplacementSchedule,
  type Support,
} from "../domain/replacements";
const props = defineProps<{
  source: ExerciseId;
  schedule?: ReplacementSchedule;
  used: readonly string[];
  disabled: boolean;
  today?: boolean;
}>();
const emit = defineEmits<{ pick: [id: ExerciseId] }>();
const context = inject(replacementKey)!;
const dialog = ref<HTMLDialogElement>();
const open = ref(false);
const pool = computed(() => replacementPool(props.source));
const gears = computed(() => [...new Set(pool.value.map((r) => r.gear))]);
const stations = computed(() =>
  [...new Set(pool.value.flatMap((r) => r.supports))].filter(
    (s) => s !== "pullUpBar",
  ),
);
const gear = ref<Gear[]>([]);
const missing = ref<Support[]>([]);
const rows = computed(() =>
  reviewReplacements(
    props.source,
    rankReplacements(
      pool.value,
      context.value,
      props.used,
      gear.value,
      missing.value,
      props.schedule?.days[props.schedule.day]?.slots[props.schedule.index],
    ),
    props.schedule,
  ),
);
const heading = computed(() =>
  props.today
    ? t("Заменить сегодня", "Replace today")
    : t("Подобрать замену", "Find a replacement"),
);
function show() {
  gear.value = [...context.value.preferences.gear];
  missing.value = [...(context.value.preferences.gym?.unavailable ?? [])];
  open.value = true;
  dialog.value?.showModal();
  dialog.value?.scrollTo(0, 0);
}
function pick(id: ExerciseId) {
  if (props.disabled || !rows.value.some((r) => r.id === id)) return;
  dialog.value?.close();
  emit("pick", id);
}
</script>
<template>
  <button
    v-if="pool.length"
    class="plain swap"
    type="button"
    :disabled
    aria-haspopup="dialog"
    :aria-label="heading + ' · ' + title(source)"
    @click="show"
  >
    {{ heading }}<UiIcon name="right" />
  </button>
  <Teleport to="body">
    <dialog
      v-if="pool.length"
      ref="dialog"
      class="drawer replacements"
      :aria-label="heading"
      @close="open = false"
    >
      <header>
        <h2>{{ heading }}</h2>
        <button
          type="button"
          class="round"
          @click="dialog?.close()"
          :aria-label="t('Закрыть', 'Close')"
        >
          <UiIcon name="close" />
        </button>
      </header>
      <template v-if="open">
        <strong>{{ title(source) }}</strong>
        <small>{{
          today
            ? t(
                "Только оставшиеся подходы по плану. Вес выберите заново.",
                "Only remaining planned sets. Choose the load again.",
              )
            : t(
                "Цели сохранятся. Проверьте повторы и запас. Отметки мышц для подсчёта объёма сбросятся.",
                "Targets carry over. Check reps and reserve. Manual muscle credits will reset.",
              )
        }}</small>
        <details>
          <summary>
            {{ t("Доступное оборудование", "Available equipment") }}
          </summary>
          <small>{{
            t(
              "Оставьте выделенным только доступное. Профиль не изменится.",
              "Keep available items selected. Your profile stays unchanged.",
            )
          }}</small>
          <div class="wrap">
            <button
              v-for="g in gears"
              :key="g"
              class="pill"
              type="button"
              :aria-pressed="gear.includes(g)"
              @click="
                gear = gear.includes(g)
                  ? gear.filter((x) => x !== g)
                  : [...gear, g]
              "
            >
              {{ label(g) }}
            </button>
            <button
              v-for="s in stations"
              :key="s"
              class="pill"
              type="button"
              :aria-pressed="!missing.includes(s)"
              @click="
                missing = missing.includes(s)
                  ? missing.filter((x) => x !== s)
                  : [...missing, s]
              "
            >
              {{ supportNames[s] }}
            </button>
          </div>
        </details>
        <button
          v-for="r in rows"
          class="option"
          type="button"
          :key="r.id"
          :disabled
          :data-replacement="r.id"
          @click="pick(r.id)"
        >
          <span
            ><strong>{{ title(r.id) }}</strong>
            <small>{{
              [
                label(r.gear),
                ...r.supports
                  .filter((s) => s !== "pullUpBar")
                  .map((s) => supportNames[s]),
                weightLabel(r.id),
              ].join(" · ")
            }}</small>
            <small
              >{{ t("Общие основные мышцы", "Shared primary muscles") }} ·
              {{
                r.primary
                  .map((m) => t(muscleNames[m], englishNames[m]))
                  .join(", ")
              }}</small
            >
            <small v-if="r.checkCapacity">{{
              t(
                "Проверьте, посильна ли цель для этого варианта.",
                "Check that you can meet the target for this variation.",
              )
            }}</small>
            <small v-if="r.overlap">{{
              t("Проверьте интервал восстановления", "Check recovery spacing")
            }}</small>
            <small v-if="r.broader">{{
              t(
                "Проверьте, подходит ли вариант под цель упражнения",
                "Check the movement against your training goal",
              )
            }}</small>
            <small v-if="r.lost.length"
              >{{ t("Больше не в числе основных", "No longer primary") }} ·
              {{
                r.lost.map((m) => t(muscleNames[m], englishNames[m])).join(", ")
              }}</small
            >
            <span
              v-if="r.favorite || r.familiar || r.priority"
              class="tags wrap"
            >
              <b v-if="r.favorite">{{ t("В избранном", "Favorite") }}</b>
              <b v-if="r.familiar">{{ t("Знакомое", "Familiar") }}</b>
              <b v-if="r.priority">{{ label(context.preferences.priority) }}</b>
            </span></span
          ><UiIcon name="right" />
        </button>
        <p v-if="!rows.length" role="status">
          {{
            t(
              "Нет подходящих замен. Проверьте доступное оборудование.",
              "No suitable alternatives. Check available equipment.",
            )
          }}
        </p>
        <small v-if="pool.some((r) => context.pain.has(r.id))">{{
          t(
            "Скрыты упражнения с действующей отметкой о боли.",
            "Exercises with active pain flags are hidden.",
          )
        }}</small>
        <small v-if="pool.some((r) => used.includes(r.id))">{{
          t(
            "Упражнения, которые уже есть в этом дне, скрыты.",
            "Exercises already in this workout are hidden.",
          )
        }}</small>
      </template>
    </dialog>
  </Teleport>
</template>
<style scoped>
.swap {
  justify-self: start;
  font-size: 13px;
  min-height: 40px;
}
.swap svg {
  width: 16px;
}
.replacements {
  box-sizing: border-box;
  max-height: 90dvh;
  overflow: auto;
  padding: 0 16px calc(18px + env(safe-area-inset-bottom));
  overscroll-behavior: contain;
}
header,
.option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
header {
  position: sticky;
  top: 0;
  background: var(--bg);
  padding: 12px 0;
}
h2 {
  font: var(--type-action);
  text-transform: uppercase;
  margin: 0;
}
small {
  display: block;
  margin-top: 5px;
}
details {
  margin: 12px 0;
}
summary {
  font: var(--type-label);
  cursor: pointer;
  padding: 12px 0;
}
.wrap {
  margin-top: 10px;
}
.option {
  width: 100%;
  padding: 14px;
  background: var(--panel);
  border: none;
  color: inherit;
  text-align: left;
  border-radius: var(--radius);
  font: inherit;
  cursor: pointer;
  margin-bottom: 10px;
}
.option svg {
  flex: none;
}
.tags b {
  border-radius: 6px;
  font: var(--type-label);
  font-size: 12px;
  background: var(--control);
  padding: 4px 8px;
}
.tags b:first-child {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
</style>
