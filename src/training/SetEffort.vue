<script setup lang="ts">
import { ref, useId, watch, nextTick } from "vue";
import { t } from "../preferences";
import type { DraftSet, DraftPatch } from "./log";
import UiIcon from "../ui/UiIcon.vue";
const props = defineProps<{
  set: DraftSet;
  planned: boolean;
  expanded: boolean;
  number: number;
  target?: number;
}>();
const emit = defineEmits<{
  update: [patch: DraftPatch];
  toggle: [];
  remove: [];
}>();
const more = ref(false);
function expandScale() {
  more.value = true;
  nextTick(() =>
    toggle.value?.closest(".effort")?.scrollIntoView({ block: "nearest" }),
  );
}
const id = useId();
const toggle = ref<HTMLButtonElement>();
function collapse() {
  toggle.value?.focus({ preventScroll: true });
  emit("toggle");
}
watch(
  () => props.expanded,
  (open) => {
    if (!open) more.value = false;
  },
);
</script>
<template>
  <div class="effort">
    <button
      type="button"
      class="plain disclosure"
      ref="toggle"
      :aria-expanded="expanded"
      :aria-controls="expanded ? id : undefined"
      @click="emit('toggle')"
    >
      <span
        >{{ t("Подход", "Set") }} {{ number
        }}<template v-if="set.warmup">
          · {{ t("Разминка", "Warm-up") }}</template
        >
        <template v-if="set.rir !== undefined"> · RIR {{ set.rir }}</template>
        <span v-if="set.pain !== undefined" :class="{ warning: set.pain }">
          · {{ set.pain ? t("Боль", "Pain") : t("Без боли", "No pain") }}</span
        >
        <template
          v-if="set.rir === undefined && set.pain === undefined && !set.warmup"
        >
          ·
          {{
            set.done ? t("Оценить", "Rate set") : t("Детали", "Details")
          }}</template
        ></span
      >
      <UiIcon name="right" />
    </button>
    <div v-if="expanded" :id="id" class="panel">
      <fieldset v-if="set.seconds === undefined">
        <legend>
          {{ t("Повторы в запасе (RIR)", "Reps in reserve (RIR)") }}
          <small v-if="target !== undefined">
            · {{ t("цель", "target") }} {{ target }}</small
          >
        </legend>
        <div class="ratings">
          <button
            v-for="n in more || (set.rir ?? 0) >= 4 ? 11 : 4"
            :key="n"
            type="button"
            class="pill"
            :aria-pressed="set.rir === n - 1"
            @click="
              emit('update', { rir: set.rir === n - 1 ? undefined : n - 1 })
            "
          >
            {{ n - 1 }}
          </button>
          <button
            v-if="!more && (set.rir ?? 0) < 4"
            type="button"
            class="pill"
            @click="expandScale"
          >
            4–10
          </button>
        </div>
      </fieldset>
      <fieldset class="pain-row">
        <legend>{{ t("Была боль?", "Any pain?") }}</legend>
        <button
          type="button"
          class="pill"
          v-for="answer in [false, true]"
          :key="String(answer)"
          :aria-pressed="set.pain === answer"
          @click="
            emit('update', { pain: set.pain === answer ? undefined : answer })
          "
        >
          {{ answer ? t("Да", "Yes") : t("Нет", "No") }}
        </button>
      </fieldset>
      <small v-if="set.pain" class="pain" role="status">{{
        t(
          "Боль отмечена. Подсказки по нагрузке приостановлены для этого упражнения.",
          "Pain recorded. Load suggestions are paused for this exercise.",
        )
      }}</small>
      <div class="tools">
        <label v-if="!planned"
          ><input
            type="checkbox"
            :checked="!!set.warmup"
            @change="emit('update', { warmup: !set.warmup })"
          />{{ t("Разминка", "Warm-up") }}</label
        >
        <button
          type="button"
          class="plain remove"
          :aria-label="t('Удалить подход ', 'Remove set ') + number"
          @click="emit('remove')"
        >
          {{ t("Удалить", "Remove") }}
        </button>
        <button type="button" class="plain hide" @click="collapse">
          {{ t("Свернуть", "Collapse") }}
        </button>
      </div>
    </div>
  </div>
</template>
<style scoped>
.effort {
  font: var(--type-label);
  scroll-margin-block-start: 80px;
}
.disclosure {
  width: 100%;
  justify-content: space-between;
  text-align: left;
  color: var(--muted);
}
.disclosure svg {
  transform: rotate(90deg);
  flex: none;
}
.disclosure[aria-expanded="true"] svg {
  transform: rotate(-90deg);
}
.panel {
  background: var(--panel);
  padding: 12px 10px 0;
  border-radius: var(--radius);
}
fieldset {
  border: 0;
  min-width: 0;
  margin: 0;
  padding: 0;
}
legend {
  padding: 0;
  margin-bottom: 8px;
}
.ratings {
  display: grid;
  grid-template-columns: repeat(4, minmax(var(--touch), 1fr)) minmax(
      max-content,
      1fr
    );
  gap: 6px;
}
.pill {
  min-width: 44px;
  min-height: 44px;
  padding: 0;
  font-size: 0.875rem;
}
.ratings .pill {
  white-space: nowrap;
}
.pain-row {
  display: flex;
  gap: 6px;
  align-items: center;
  margin: 10px 0;
}
.pain-row legend {
  float: left;
  margin: 0 auto 0 0;
  line-height: 44px;
}
.pain-row button {
  width: 24%;
}
.tools,
label {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 44px;
}
.tools {
  border-top: 1px solid var(--border);
  justify-content: space-between;
  font-size: 13px;
  flex-wrap: wrap;
}
.tools button {
  font-size: inherit;
}
input {
  width: 18px;
  height: 18px;
  margin: 0;
  accent-color: var(--indicator);
}
.remove {
  color: var(--muted);
}
.warning,
.pain {
  color: var(--error);
}
.pain {
  display: block;
  margin-bottom: 8px;
}
</style>
