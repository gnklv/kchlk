<script setup lang="ts">
import WorkoutNote from "./WorkoutNote.vue";
import SessionRating from "./SessionRating.vue";
import PersonalRecords from "./PersonalRecords.vue";
import { personalRecords } from "./personalRecords";
import RecoveryMap from "../programs/presentation/RecoveryMap.vue";
import RecoverySummary from "../programs/presentation/RecoverySummary.vue";
import SessionReport from "../programs/presentation/SessionReport.vue";
import { sessionReport } from "../programs/sessionReport";
import { computed, ref, onMounted } from "vue";
import type { Session, Journal } from "./log";
import { sessionFeedback } from "./setFeedback";
import { totals, clock } from "./live";
import { t, locale } from "../preferences";
import { title } from "../catalog/catalog";
import { isExerciseId } from "../exercises/library";
import UiButton from "../ui/UiButton.vue";
import UiIcon from "../ui/UiIcon.vue";
const props = defineProps<{
  woman: boolean;
  session: Session;
  storageError?: string;
  sessions: Session[];
  programs?: Journal["programs"];
}>();
defineEmits<{
  note: [text: string];
  exertion: [value: number | undefined];
  close: [];
  reveal: [id: string];
}>();
const achieved = computed(() => {
  const { improvements } = personalRecords(props.sessions);
  return props.session.entries.flatMap((e) =>
    e.sets.flatMap((s) => improvements.get(s.setId) ?? []),
  );
});
const feedback = computed(() => sessionFeedback(props.session));
const stats = computed(() => totals(props.session));
const report = computed(() => sessionReport(props.session, props.programs));
const sheet = ref<HTMLDialogElement>();
onMounted(() => sheet.value?.showModal());
</script>
<template>
  <dialog
    class="drawer"
    ref="sheet"
    aria-labelledby="recap-title"
    @close="$emit('close')"
  >
    <div class="row">
      <small>{{
        new Date(session.finishedAt).toLocaleDateString(locale, {
          dateStyle: "long",
        })
      }}</small><button
        class="round"
        :aria-label="t('Закрыть', 'Close')"
        @click="sheet?.close()"
      >
        <UiIcon name="close" />
      </button>
    </div>
    <h2 id="recap-title">{{ t("Итоги тренировки", "Workout summary") }}</h2>
    <p v-if="session.program">
      {{ session.program.name }} · {{ t("День", "Day") }}
      {{ session.program.dayNumber }} ·
      {{
        session.program.partial
          ? t("Частично", "Partial")
          : t("Выполнено", "Complete")
      }}
    </p>
    <div class="duration" v-if="session.durationSeconds !== undefined">
      <span>{{ t("Время без пауз", "Time excluding pauses") }}</span><b>{{
        clock(session.durationSeconds)
      }}</b>
    </div>
    <SessionRating
      v-if="session.id"
      kind="exertion"
      :disabled="!!storageError"
      :value="session.exertion"
      @rate="$emit('exertion', $event)"
    />
    <WorkoutNote
      v-if="session.id"
      :value="session.note"
      :disabled="!!storageError"
      @note="$emit('note', $event)"
    />
    <small v-if="storageError" role="alert">{{ storageError }}</small>
    <small v-if="session.readiness"
      >{{ t("Самочувствие до тренировки", "Before training") }} ·
      {{ session.readiness }} / 5</small
    >
    <dl>
      <div>
        <dt>{{ t("Упражнения", "Exercises") }}</dt>
        <dd>{{ stats.exercises }}</dd>
      </div>
      <div>
        <dt>{{ t("Рабочие подходы", "Work sets") }}</dt>
        <dd>{{ stats.sets }}</dd>
      </div>
      <div v-if="stats.rounds">
        <dt>{{ t("Раунды суперсетов", "Superset rounds") }}</dt>
        <dd>{{ stats.rounds }}</dd>
      </div>
      <div v-if="stats.drops">
        <dt>{{ t("Снижения веса", "Drop stages") }}</dt>
        <dd>{{ stats.drops }}</dd>
      </div>
      <div v-if="stats.reps">
        <dt>{{ t("Повторы", "Reps") }}</dt>
        <dd>{{ stats.reps }}</dd>
      </div>
      <div v-if="stats.seconds">
        <dt>{{ t("Удержания", "Holds") }}</dt>
        <dd>{{ clock(stats.seconds) }}</dd>
      </div>
      <div v-if="stats.warmups">
        <dt>{{ t("Разминка, подходы", "Warm-up sets") }}</dt>
        <dd>{{ stats.warmups }}</dd>
      </div>
      <div v-if="feedback.total">
        <dt>{{ t("Подходы с RIR", "Sets with RIR") }}</dt>
        <dd>{{ feedback.rated }} / {{ feedback.total }}</dd>
      </div>
      <div v-if="feedback.pain" class="warning">
        <dt>{{ t("Отметки о боли", "Pain reports") }}</dt>
        <dd>{{ feedback.pain }}</dd>
      </div>
      <div v-if="report">
        <dt>{{ t("Подходы по плану", "Planned sets done") }}</dt>
        <dd>
          {{ report.completed }} /
          {{ report.planned }}
        </dd>
      </div>
    </dl>
    <PersonalRecords
      :items="achieved"
      summary
      @reveal="$emit('reveal', $event)"
    />
    <SessionReport v-if="report" :report />
    <template v-else>
      <div class="result" v-for="entry in session.entries" :key="entry.entryId">
        <strong>{{
          isExerciseId(entry.id) ? title(entry.id) : entry.id
        }}</strong><span><UiIcon name="check" />{{ entry.sets.length }}</span>
      </div>
    </template>
    <RecoverySummary :sessions :programs :at="session.finishedAt" />
    <RecoveryMap :sessions :programs :woman :at="session.finishedAt" />
    <UiButton class="history" @click="sheet?.close()">{{
      t("К истории", "View history")
    }}</UiButton>
  </dialog>
</template>
<style scoped>
dialog {
  padding: 14px var(--gutter) calc(20px + env(safe-area-inset-bottom));
  max-height: 90dvh;
  overflow-wrap: anywhere;
}
.row,
.duration,
.result,
.result span {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
h2 {
  margin: 8px 0;
  font-size: clamp(26px, 8vw, 36px);
}
p,
.duration,
.result {
  font: var(--type-label);
}
.duration {
  margin-top: 18px;
  background: var(--accent);
  color: var(--on-accent);
  padding: 10px 16px;
  box-shadow: var(--outline);
  border-radius: var(--radius);
}
.duration b {
  font: var(--type-title);
  font-size: 36px;
  white-space: nowrap;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 16px;
  margin: 18px 0;
}
dt {
  font: var(--type-label);
  color: var(--muted);
  font-size: 13px;
}
.warning dd {
  color: var(--error);
}
dd {
  font: var(--type-heading);
  margin: 4px 0 0;
}
.result {
  border-top: 1px solid var(--border);
  padding: 12px 0;
}
.result span {
  gap: 3px;
}
.history {
  width: 100%;
  margin-top: 14px;
}
</style>
