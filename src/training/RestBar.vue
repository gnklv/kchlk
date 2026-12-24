<script setup lang="ts">
import { computed } from "vue";
import { t } from "../preferences";
import { clock, remaining, type LiveWorkout, type LiveCommand } from "./live";
import { useNow } from "./useNow";
const props = defineProps<{ live: LiveWorkout }>();
const emit = defineEmits<{ control: [command: LiveCommand] }>();
const now = useNow();
const paused = computed(() => props.live.pausedAt !== undefined);
const left = computed(() => remaining(props.live, now.value));
</script>
<template>
  <aside
    class="rest"
    :class="{ paused }"
    :aria-label="t('Таймер отдыха', 'Rest timer')"
  >
    <div class="inner">
      <div class="counter">
        <span role="status">{{
          paused
            ? t("Отдых · пауза", "Rest paused")
            : left
              ? t("Отдых", "Rest")
              : t("Отдых закончен", "Rest complete")
        }}</span>
        <strong role="timer">{{ clock(left) }}</strong>
      </div>
      <template v-if="!paused">
        <button
          v-for="step in [-15, 15] as const"
          :key="step"
          class="round"
          :disabled="!left && step < 0"
          :aria-label="
            step > 0
              ? t('Добавить 15 секунд', 'Add 15 seconds')
              : t('Убрать 15 секунд', 'Subtract 15 seconds')
          "
          @click="emit('control', { kind: 'adjust', seconds: step })"
        >
          {{ step > 0 ? "+15" : "−15" }}
        </button>
        <button
          class="plain skip"
          @click="emit('control', { kind: 'skipRest' })"
        >
          {{ left ? t("Пропустить", "Skip") : t("Готово", "Done") }}
        </button>
      </template>
    </div>
  </aside>
</template>
<style scoped>
.rest {
  container-type: inline-size;
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
  padding: 9px var(--pad);
}
.paused {
  background: var(--panel);
  color: var(--text);
  box-shadow: inset 0 1px var(--border);
}
.paused .counter {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 44px;
}
.inner {
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: 640px;
  flex-wrap: wrap;
  justify-content: space-between;
}
.counter {
  flex: 1 0 min-content;
  font: var(--type-label);
  font-size: 0.75rem;
}
@container (width < 16em) {
  .counter {
    flex-basis: 100%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }
}
strong {
  white-space: nowrap;
  display: block;
  font: var(--type-title);
  font-size: 2.125rem;
}
.round {
  padding-inline: 4px;
  color: inherit;
  background: none;
  border: 1.5px solid currentColor;
}
.round:disabled {
  opacity: 0.4;
}
.skip {
  padding: 0 6px;
}
button:focus-visible {
  outline: 2px solid #111413;
}
@media (max-width: 360px) {
  .inner {
    gap: 4px;
  }
  .skip {
    font-size: 0.75rem;
    padding: 0;
  }
  .counter {
    font-size: 0.6875rem;
  }
  strong {
    font-size: 1.75rem;
  }
}
</style>
