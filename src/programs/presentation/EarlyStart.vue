<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from "vue";
import { earlyStartImpact } from "../domain/autoSchedule";
import type { ProgramState } from "../domain/programState";
import type { Session } from "../../training/log";
import { t } from "../../preferences";
import { formatPlanDate } from "./formatPlanDate";
import { muscleLabel, recoveryRule } from "./recoveryText";
import UiButton from "../../ui/UiButton.vue";
const props = defineProps<{
  state: ProgramState;
  sessions: Session[];
  today: string;
  id: string;
  disabled: boolean;
}>();
const emit = defineEmits<{ cancel: []; start: [] }>();
const review = computed(() =>
  earlyStartImpact(props.state, props.sessions, props.today, props.id),
);
const dialog = ref<HTMLDialogElement>();
function date(value: string) {
  return formatPlanDate(value, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: value.slice(0, 4) !== props.today.slice(0, 4) ? "numeric" : undefined,
  });
}
onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => dialog.value?.close());
</script>
<template>
  <dialog
    v-if="review"
    ref="dialog"
    class="drawer"
    aria-labelledby="start-title"
    aria-describedby="start-info"
    @cancel.prevent="emit('cancel')"
  >
    <h2 id="start-title" tabindex="-1" autofocus>
      {{ t("Начать досрочно?", "Start early?") }}
    </h2>
    <div id="start-info">
      <div class="dates">
        <span
          >{{ t("По плану", "Scheduled") }}<b>{{ date(review.date) }}</b></span
        ><span aria-hidden="true">→</span
        ><span
          >{{ t("Сегодня", "Today") }}<b>{{ date(today) }}</b></span
        >
      </div>
      <p>
        {{ t("День", "Day") }} {{ review.day }}
        {{
          t(
            "начнётся сегодня вместо назначенной даты. Остальные тренировки останутся по расписанию.",
            "will start today instead of the scheduled date. Other workouts stay on schedule.",
          )
        }}
      </p>
      <section v-if="review.earliest">
        <b
          >{{
            t(
              "По оценке автоплана, отдых до ",
              "Based on your log, consider waiting until ",
            )
          }}{{ formatPlanDate(review.earliest) }}</b
        >
        <small>{{ review.muscles.map(muscleLabel).join(" · ") }}</small>
      </section>
      <section v-if="review.upcoming.length">
        <b>{{
          t(
            "Мало отдыха до следующей нагрузки",
            "Short gap before the next planned load",
          )
        }}</b>
        <small v-for="next in review.upcoming" :key="next.id"
          >{{ t("День", "Day") }} {{ next.day }} · {{ date(next.date) }} —
          {{ next.muscles.map(muscleLabel).join(", ") }}</small
        >
      </section>
      <details v-if="review.earliest || review.upcoming.length">
        <summary>
          {{ t("Как рассчитан отдых", "How rest is estimated") }}
        </summary>
        <small>{{ recoveryRule() }}</small>
      </details>
    </div>
    <div class="actions">
      <UiButton variant="secondary" @click="emit('cancel')">{{
        t("Оставить по плану", "Keep schedule")
      }}</UiButton>
      <UiButton :disabled icon="play" @click="emit('start')">{{
        t("Начать сегодня", "Start today")
      }}</UiButton>
    </div>
  </dialog>
</template>
<style scoped>
dialog.drawer {
  max-height: 92dvh;
  padding: 20px var(--gutter) 0;
  overflow-wrap: anywhere;
}
h2:focus {
  outline: none;
}
h2 {
  margin: 0 0 16px;
  font-size: clamp(28px, 8vw, 36px);
}
.dates {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  background: var(--panel);
  padding: 12px 14px;
  border-radius: var(--radius);
  font: var(--type-label);
  color: var(--muted);
}
.dates b {
  display: block;
  font: var(--type-action);
  color: var(--text);
  margin-top: 4px;
}
.dates span:last-child b {
  color: var(--indicator);
}
p {
  margin: 14px 0;
  font-size: 15px;
}
section {
  border-left: 3px solid var(--indicator);
  padding-left: 12px;
  margin: 14px 0;
  font: var(--type-label);
}
small {
  display: block;
  margin-top: 5px;
  line-height: 1.4;
}
summary {
  padding: 12px 0;
  cursor: pointer;
  font: var(--type-label);
}
.actions {
  display: grid;
  gap: 10px;
  background: var(--bg);
  padding: 12px 0 calc(18px + env(safe-area-inset-bottom));
}
</style>
