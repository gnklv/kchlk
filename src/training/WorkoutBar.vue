<script setup lang="ts">
import { computed, ref } from "vue";
import { clock, elapsed, type LiveCommand, type LiveWorkout } from "./live";
import type { Entry } from "./log";
import { formatPlanDate } from "../programs/presentation/formatPlanDate";
import { t } from "../preferences";
import { title } from "../catalog/catalog";
import UiIcon from "../ui/UiIcon.vue";
import { useNow } from "./useNow";
const props = defineProps<{
  live: LiveWorkout;
  draft: Entry[];
  planned?: string;
}>();
const emit = defineEmits<{ control: [command: LiveCommand]; catalog: [] }>();
const now = useNow();
const queue = ref<HTMLDialogElement>();
const index = computed(() =>
  props.draft.findIndex((e) => e.entryId === props.live.entryId),
);
const counts = computed(() =>
  props.draft.map((e) => e.sets.filter((s) => s.done).length),
);
const paused = computed(() => props.live.pausedAt !== undefined);
function select(entryId: string) {
  queue.value?.close();
  emit("control", { kind: "focus", entryId });
}
</script>
<template>
  <header class="bar">
    <div class="row">
      <button class="plain" @click="queue?.showModal()" aria-haspopup="dialog">
        <UiIcon name="list" />{{ t("Упражнение", "Exercise") }}
        {{ index + 1 }} / {{ draft.length }}
      </button>
      <button
        class="plain time"
        :aria-label="
          paused
            ? t('Продолжить тренировку', 'Resume workout')
            : t('Приостановить тренировку', 'Pause workout')
        "
        @click="emit('control', { kind: paused ? 'resume' : 'pause' })"
      >
        <span>{{ clock(elapsed(live, now)) }}</span><UiIcon
          :name="paused ? 'play' : 'pause'"
        />
      </button>
    </div>
    <small v-if="planned" class="planned"
      >{{ t("По плану", "Scheduled") }} ·
      {{
        formatPlanDate(planned, {
          weekday: "short",
          day: "numeric",
          month: "short",
        })
      }}</small
    >
    <div class="segments" aria-hidden="true">
      <span
        v-for="(e, i) in draft"
        :key="e.entryId"
        :class="{ current: i === index, complete: counts[i] === e.sets.length }"
      ></span>
    </div>
  </header>
  <dialog class="drawer" ref="queue" :aria-label="t('Упражнения', 'Exercises')">
    <div class="row">
      <h2>{{ t("Упражнения", "Exercises") }}</h2>
      <button
        class="round"
        :aria-label="t('Закрыть', 'Close')"
        @click="queue?.close()"
      >
        <UiIcon name="close" />
      </button>
    </div>
    <button
      class="plain item"
      v-for="(e, i) in draft"
      :key="e.entryId"
      :aria-current="i === index ? 'step' : undefined"
      @click="select(e.entryId)"
    >
      <span class="n">{{ String(i + 1).padStart(2, "0") }}</span>
      <span
        >{{ title(e.id)
        }}<small v-if="e.sets.some((s) => s.pair)">
          · {{ t("Суперсет", "Superset") }}</small
        ><small v-if="e.sets.some((s) => s.drop)">
          · {{ t("Дроп-сет", "Drop set") }}</small
        ></span
      >
      <span class="count">{{ counts[i] }} / {{ e.sets.length }}</span>
      <UiIcon :name="counts[i] === e.sets.length ? 'check' : 'right'" />
    </button>
    <button
      class="plain add"
      @click="
        queue?.close();
        emit('catalog');
      "
    >
      <UiIcon name="plus" />{{ t("Добавить упражнение", "Add exercise") }}
    </button>
  </dialog>
</template>
<style scoped>
.bar {
  position: sticky;
  top: -8px;
  background: var(--bg);
  padding: 3px 0 12px;
  z-index: 2;
}
.row {
  justify-content: space-between;
}
.time span,
.n {
  font: var(--type-action);
  font-size: 22px;
  font-variant-numeric: tabular-nums;
}
.planned {
  display: block;
  margin: 0 0 6px;
}
.segments {
  display: flex;
  gap: 4px;
  transform: skewX(-16deg);
}
.segments span {
  flex: 1;
  height: 6px;
  background: var(--control);
}
.segments .complete {
  background: var(--muted);
}
.segments .current {
  background: var(--accent);
  box-shadow: var(--outline);
}
dialog {
  padding: 16px var(--gutter) calc(16px + env(safe-area-inset-bottom));
  max-height: 80dvh;
}
h2 {
  font-size: 26px;
}
.item {
  display: grid;
  grid-template-columns: 24px 1fr auto 22px;
  width: 100%;
  text-align: left;
  gap: 10px;
  min-height: 60px;
  border-bottom: 1px solid var(--border);
  padding: 10px;
}
.item[aria-current] {
  background: var(--selected);
  border-radius: var(--radius);
}
.count {
  color: var(--muted);
}
.add {
  margin-top: 10px;
}
</style>
