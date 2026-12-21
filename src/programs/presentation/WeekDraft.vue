<script setup lang="ts">
import FirstWeek from "./FirstWeek.vue";
import { computed, ref } from "vue";
import { requiresSide } from "../../training/log";
import { title } from "../../catalog/catalog";
import { locale, t } from "../../preferences";
import { label } from "../../profile/labels";
import type { TrainingPreferences } from "../../profile/profile";
import type { Entry, Session } from "../../training/log";
import UiButton from "../../ui/UiButton.vue";
import { weekDraft, type DraftDay } from "../weekDraft";
const props = defineProps<{
  preferences: TrainingPreferences;
  sessions: Session[];
  draft: Entry[];
  disabled: boolean;
}>();
defineEmits<{ apply: [days: DraftDay[]] }>();
const manual = ref(false);
const preview = computed(() =>
  weekDraft(props.preferences, props.sessions, props.draft),
);
const date = (ts: number) =>
  new Date(ts).toLocaleDateString(locale.value, {
    day: "numeric",
    month: "short",
  });
</script>
<template>
  <details class="week">
    <summary>
      {{ t("Неделя по профилю", "Week from profile") }} ·
      {{ preferences.days }} × {{ preferences.minutes }} {{ t("мин", "min") }}
    </summary>
    <div class="stack">
      <small
        >{{ label(preferences.goal) }} · {{ label(preferences.priority) }} ·
        {{ label(preferences.level) }}</small
      >
      <div class="modes" v-if="sessions.length">
        <button type="button" :aria-pressed="!manual" @click="manual = false">
          {{ t("Из истории", "History") }}
        </button>
        <button type="button" :aria-pressed="manual" @click="manual = true">
          {{ t("С нуля", "From scratch") }}
        </button>
      </div>
      <FirstWeek
        v-show="manual || !sessions.length"
        :preferences
        :disabled
        @apply="$emit('apply', $event)"
      />
      <template v-if="sessions.length && !manual">
        <p>
          {{
            t(
              "Из последних тренировок перенесём упражнения и число рабочих подходов. Проверьте длительность, повторы и отдых в редакторе.",
              "Recent sessions supply exercises and work set counts. Check duration, reps and rest in the editor.",
            )
          }}
        </p>
        <article v-for="(day, index) in preview.days" :key="index">
          <div>
            <b>{{ t("День", "Day") }} {{ index + 1 }}</b
            ><small v-if="day.source !== undefined">{{
              date(day.source)
            }}</small>
          </div>
          <div v-for="(slot, i) in day.slots" :key="i">
            <span>{{ title(slot.exerciseId) }}</span><strong
              >× {{ slot.sets
              }}{{
                requiresSide(slot.exerciseId)
                  ? t(" на сторону", " per side")
                  : ""
              }}</strong
            >
          </div>
          <small v-if="!day.slots.length">{{
            t("Заполните в редакторе", "Fill in the editor")
          }}</small>
        </article>
        <small v-if="preview.omitted"
          >{{ t("Пропущено упражнений", "Exercises omitted") }} ·
          {{ preview.omitted }}.
          {{
            t(
              "Проверяем оборудование, отметки боли, полноту записей и совместимость подходов.",
              "We check equipment, pain flags, complete records and compatible sets.",
            )
          }}</small
        >
        <UiButton :disabled icon="list" @click="$emit('apply', preview.days)">{{
          t("Заполнить неделю", "Fill week")
        }}</UiButton>
      </template>
    </div>
  </details>
</template>
<style scoped>
.modes {
  display: flex;
  gap: 4px;
}
.modes button {
  flex: 1;
  cursor: pointer;
  border: none;
  border-radius: 8px;
  background: var(--control);
  color: inherit;
  min-height: 44px;
  font: var(--type-label);
}
.modes [aria-pressed="true"] {
  background: var(--text);
  color: var(--bg);
}

.week {
  background: var(--panel);
  padding: 0 12px;
  border-radius: var(--radius);
}
summary {
  padding: 15px 0;
  font: var(--type-label);
  cursor: pointer;
}
.stack {
  padding-bottom: 12px;
  gap: 10px;
}
article {
  border-top: 1px solid var(--border);
  padding-top: 8px;
}
article div {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin: 4px 0;
  align-items: baseline;
}
b {
  font: var(--type-action);
}
strong {
  white-space: nowrap;
}
p,
article {
  font-size: 14px;
  margin: 0;
}
</style>
